# -*- coding: utf-8 -*-
"""
SOP-22 转绘复刻 runner（通用）· 把「分镜图 → 视频片段 → 成片」固化成一条命令

设计原则（与 sop20_run.py 一致）：
  - 项目数据全在 project.json，换题材只改 JSON，不改代码
  - 幂等可重跑：已生成的片段/TTS/成品不会被重复烧钱
  - 每一步都落盘证据（log / 时长 / 字节数），可回溯

用法：
  python sop22_run.py init   <项目名>              # 建骨架 + 模板 project.json
  python sop22_run.py shoot  <项目目录> [镜头名]    # L5 出片（RunningHub H3，付费，约0.5元/条）
  python sop22_run.py compose <项目目录>            # L6 合成（edge-tts + ffmpeg，0 成本）
  python sop22_run.py status <项目目录>             # 看进度

环境变量：
  RUNNINGHUB_API_KEY   L5 出片必需（RunningHub 开放平台密钥）
"""
import asyncio, os, sys, json, time, subprocess, urllib.request, urllib.parse, urllib.error
import shutil

# ---------------- 环境探测 ----------------
def find_ffmpeg():
    for p in (r"C:/Users/lsb/AppData/Local/Programs/ffmpeg/bin/ffmpeg.exe",
              r"C:/Users/lsb/AppData/Local/Programs/ffmpeg/bin/ffmpeg"):
        if os.path.exists(p):
            return p
    w = shutil.which("ffmpeg")
    return w or "ffmpeg"

def find_ffprobe():
    base = find_ffmpeg().replace("ffmpeg.exe", "ffprobe.exe").replace("ffmpeg", "ffprobe")
    if os.path.exists(base):
        return base
    # ffmpeg 在 PATH 时（无后缀），补回 .EXE 变体
    for cand in (base + ".exe", base + ".EXE"):
        if os.path.exists(cand):
            return cand
    return "ffprobe"

FFMPEG, FFPROBE = find_ffmpeg(), find_ffprobe()

DEFAULT_VOICES = {
    "旁白男": "zh-CN-YunyangNeural",
    "青年男": "zh-CN-YunjianNeural",
    "少年男": "zh-CN-YunxiNeural",
    "少女":   "zh-CN-XiaoyiNeural",
}

# ================= L5 · 出片（RunningHub MiniMax H3） =================
RH_BASE = "https://www.runninghub.cn"
RH_WF   = "2085388519102570497"   # MiniMax H3 FL2VA 一图参考生视频（旧基线）

# 工作流预设（2026-09-07 实测选优）：
#   lightx2v  = 2087230947061223426  736×1280 / 0.473元 / 8步加速（默认，清晰度最高）
#   duoneng   = 2087030186406662145  640×1152 / 0.46元  / 4步加速，双参考图（角色+场景分开喂）
#   fl2va     = 2085388519102570497  576×1024 / 0.525元 / 旧基线
WF_PRESETS = {
    "lightx2v": {"id": "2087230947061223426",
                 "image_nodes": [("102", "image"), ("125", "image")],
                 "aspect": ("93", "aspect_ratio"), "aspect_value": "9:16 (Portrait Widescreen)",
                 "duration": ("113", "value"), "prompt": ("121", "text"),
                 "upload_ref": True},
    "duoneng":  {"id": "2087030186406662145",
                 "image_nodes": [("168", "image"), ("179", "image")],
                 "aspect": ("175", "aspect_ratio"), "aspect_value": "9:16 (Portrait Widescreen)",
                 "duration": ("171", "value"), "prompt": ("176", "value"),
                 "upload_ref": True},
    "yz2cai":   {"id": "2087545206135672833",   # YZ金鱼 极简版多合一（首帧i2v+二采1.5x精修，1120×1920，0.83元）
                 # 首帧模式：槽 18 = 视频第 0 帧（喂该镜锁脸分镜图，帧0像素级一致）
                 "image_nodes": [("18", "image")],
                 "aspect": ("7", "aspect_ratio"), "aspect_value": "9:16",
                 "duration": ("7", "seconds"), "prompt": ("7", "prompt"),
                 "upload_ref": True,
                 # 该工作流站点存的默认枚举已过期，必须全量覆盖，否则逐个报 Value not in list
                 "extra_fields": {"nodeId": "7", "fields": {
                     "mode": "image", "ref_image_size": "match",
                     "reference_mention_mode": "index", "prompt_optimizer_scene_guide": "none",
                     "keyframe_role": "first", "prompt_optimizer_api_format": "openai",
                     "resolution": "720P"}},
                 },
    "fl2va":    {"id": RH_WF,
                 "image_nodes": [("4", "image")],
                 "aspect": ("6", "aspect_ratio"), "aspect_value": None,
                 "duration": ("6", "duration_seconds"),
                 "width": ("6", "width"), "height": ("6", "height"),
                 "prompt": ("7", "prompt"),
                 "upload_ref": False},
}


def rh_upload(img_path):
    """上传本地图片到 RH 存储，返回 fileName（幂等：结果缓存在项目 .rh_files.json 由调用方管理）"""
    key = os.environ.get("RUNNINGHUB_API_KEY")
    boundary = "----sop22run" + str(int(time.time() * 1000))
    fname = os.path.basename(img_path)
    mime = "image/png" if fname.lower().endswith(".png") else "image/jpeg"
    with open(img_path, "rb") as f:
        data = f.read()
    body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; "
            f"filename=\"{fname}\"\r\nContent-Type: {mime}\r\n\r\n").encode() + \
           data + f"\r\n--{boundary}--\r\n".encode()
    r = urllib.request.Request(
        RH_BASE + "/openapi/v2/media/upload/binary", data=body, method="POST",
        headers={"Authorization": "Bearer " + key,
                 "Content-Type": f"multipart/form-data; boundary={boundary}"})
    last_err = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(r, timeout=120) as resp:
                j = json.loads(resp.read().decode())
            break
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last_err = e
            time.sleep(5 * (attempt + 1))
    else:
        raise RuntimeError(f"上传重试3次仍失败: {last_err}")
    if j.get("code") != 0:
        raise RuntimeError(f"上传失败: {str(j)[:200]}")
    return j["data"]["fileName"]


def build_nodes(preset, ref, s, cfg):
    """按预设组装 nodeInfoList；upload_ref=True 时先上传参考图换 fileName。
    char_ref（cfg）+ char_nodes（preset）= 主角身份锚点图，喂进每镜的其余图槽锁脸。"""
    nodes = []
    cache_file = os.path.join(os.path.dirname(os.path.abspath(cfg.get("_proj_dir", "."))),
                              ".rh_files.json")
    cache = {}
    if os.path.exists(cache_file):
        try:
            cache = json.load(open(cache_file, encoding="utf-8"))
        except Exception:
            cache = {}

    def up(val, key=None):
        """URL → 带 UA 下载后上传；本地路径直接上传；按 key 幂等缓存"""
        key = key or val
        if key in cache:
            return cache[key]
        if val.startswith("http"):
            tmp = os.path.join(os.path.dirname(cache_file), "_rh_upload_tmp.img")
            req = urllib.request.Request(val, headers={"User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"})
            with urllib.request.urlopen(req, timeout=60) as resp, open(tmp, "wb") as f:
                f.write(resp.read())
            fn = rh_upload(tmp)
            os.remove(tmp)
        else:
            fn = rh_upload(val)
        cache[key] = fn
        json.dump(cache, open(cache_file, "w", encoding="utf-8"), ensure_ascii=False)
        return fn

    if preset.get("upload_ref"):
        # key 必须用完整 URL（裸文件名不带目录会撞旧缓存，如 sb/ 与 sb2/ 的 S03.jpg）
        ref_val = up(ref)
    else:
        ref_val = ref
    for nid, fld in preset["image_nodes"]:
        nodes.append({"nodeId": nid, "fieldName": fld, "fieldValue": ref_val})
    char_ref = cfg.get("char_ref")
    for nid, fld in preset.get("char_nodes", []):
        if char_ref:
            nodes.append({"nodeId": nid, "fieldName": fld,
                          "fieldValue": up(char_ref if os.path.isabs(char_ref)
                                           else os.path.join(cfg["_proj_dir"], char_ref))})
    an, af = preset["aspect"]
    nodes.append({"nodeId": an, "fieldName": af,
                  "fieldValue": preset.get("aspect_value") or cfg.get("ratio", "9:16")})
    dn, df = preset["duration"]
    nodes.append({"nodeId": dn, "fieldName": df, "fieldValue": str(s.get("duration", 5))})
    if preset.get("width"):
        wn, wf_ = preset["width"]
        nodes.append({"nodeId": wn, "fieldName": wf_, "fieldValue": str(cfg.get("width", 576))})
        hn, hf = preset["height"]
        nodes.append({"nodeId": hn, "fieldName": hf, "fieldValue": str(cfg.get("height", 1024))})
    pn, pf = preset["prompt"]
    nodes.append({"nodeId": pn, "fieldName": pf, "fieldValue": s["prompt"]})
    if preset.get("extra_fields"):
        ef = preset["extra_fields"]
        for fld, val in ef["fields"].items():
            nodes.append({"nodeId": ef["nodeId"], "fieldName": fld, "fieldValue": val})
    return nodes


def rh_req(method, path, body=None, timeout=180):
    key = os.environ.get("RUNNINGHUB_API_KEY")
    if not key:
        raise SystemExit("缺少 RUNNINGHUB_API_KEY 环境变量（L5 出片必需）")
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(RH_BASE + path, data=data, method=method, headers={
        "Authorization": "Bearer " + key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return resp.status, resp.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()
    except Exception as e:
        return -1, repr(e)


def shoot(proj_dir, only=None):
    cfg = load_cfg(proj_dir)
    cfg["_proj_dir"] = proj_dir
    preset = WF_PRESETS[cfg.get("workflow", "lightx2v")]
    wf_id = preset["id"]
    shots = cfg.get("shots", [])
    if not shots:
        print("project.json 里没有 shots（分镜表），先填再跑")
        return 1
    ref_base = cfg.get("ref_base_url", "").rstrip("/")
    out_dir = os.path.join(proj_dir, "shots")
    os.makedirs(out_dir, exist_ok=True)
    ok = fail = skip = 0
    for s in shots:
        name = s["name"]
        if only and name != only:
            continue
        dst = os.path.join(out_dir, f"{cfg.get('shot_prefix','h3')}-{name}.mp4")
        if os.path.exists(dst) and os.path.getsize(dst) > 50_000:
            print(f"[{name}] 已存在，跳过（不重复烧钱）")
            skip += 1
            continue
        ref = s.get("ref_url") or (f"{ref_base}/{urllib.parse.quote(s['ref_file'])}" if ref_base else "")
        if not ref:
            print(f"[{name}] 缺参考图：填 ref_url 或配 ref_base_url + ref_file")
            fail += 1
            continue
        try:
            node = build_nodes(preset, ref, s, cfg)
            st, body = rh_req("POST", f"/openapi/v2/run/workflow/{wf_id}",
                              {"nodeInfoList": node, "instanceType": "ultra"})
            if st != 200:
                print(f"[{name}] 提交失败 {st}: {body[:200]}")
                fail += 1
                continue
            task_id = json.loads(body).get("taskId")
            print(f"[{name}] 已提交 taskId={task_id}，等待生成…")
            url = None
            for _ in range(90):   # 最多 15 分钟
                time.sleep(10)
                # 正确接口：POST /openapi/v2/query {"taskId"}（实测成功版；GET /outputs 会 PARAMS_INVALID）
                st2, b2 = rh_req("POST", "/openapi/v2/query", {"taskId": task_id})
                if st2 != 200:
                    continue
                j2 = json.loads(b2)
                status = j2.get("status") or (j2.get("data") or {}).get("status")
                if status == "FAILED":
                    print(f"[{name}] FAILED: {b2[:200]}")
                    break
                res = j2.get("results") or (j2.get("data") or {}).get("results") or []
                for it in res:
                    u = it.get("url") or it.get("videoUrl") or it.get("fileUrl")
                    if u and (u.endswith(".mp4") or "video" in u):
                        url = u
                if url:
                    break
            if not url:
                print(f"[{name}] 超时未产出，taskId={task_id}（不重试，避免重复扣费）")
                fail += 1
                continue
            # 结果 URL 可能含中文（如"二采"目录名），必须 quote 否则 ascii 编码崩
            urllib.request.urlretrieve(urllib.parse.quote(url, safe=":/?&=%#._-"), dst)
            print(f"[{name}] DONE {dst} {os.path.getsize(dst)}B")
            ok += 1
        except Exception as e:
            print(f"[{name}] 异常跳过（单镜容错，不影响其余镜头）: {e}")
            fail += 1
            continue
    print(f"\n===== shoot 汇总 =====  成功 {ok} / 失败 {fail} / 跳过 {skip}")
    return 0 if fail == 0 else 2


# ================= L6 · 合成（edge-tts + ffmpeg） =================
import edge_tts


def dur(p):
    out = subprocess.run([FFPROBE, "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=noprint_wrappers=1:nokey=1", p],
                         capture_output=True, text=True).stdout.strip()
    try:
        return float(out)
    except ValueError:
        return 0.0


def vdur(proj_dir, clip):
    return dur(os.path.join(proj_dir, "shots", clip))


async def synth(path, voice, rate, text):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return path                      # 断点续跑
    last = None
    for w in (1, 3, 6, 10, 15, 20, 30, 45):
        try:
            await edge_tts.Communicate(text, voice, rate=rate).save(path)
            if os.path.getsize(path) > 1000:
                return path
        except Exception as e:
            last = e
        await asyncio.sleep(w)
    raise SystemExit(f"TTS 失败: {last}")


def trim(p):
    dst = p.replace(".mp3", "_t.mp3")
    subprocess.run([FFMPEG, "-y", "-i", p, "-af",
                    "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-50dB,"
                    "areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-50dB,areverse",
                    dst], capture_output=True, text=True)
    return dst


def fmt(sec):
    h = int(sec // 3600); m = int(sec % 3600 // 60); s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def has_audio(p):
    out = subprocess.run([FFPROBE, "-v", "error", "-select_streams", "a:0",
                          "-show_entries", "stream=codec_type", "-of", "csv=p=0", p],
                         capture_output=True, text=True).stdout.strip()
    return bool(out)


async def compose_async(proj_dir):
    cfg = load_cfg(proj_dir)
    voices = dict(DEFAULT_VOICES); voices.update(cfg.get("voices", {}))
    W, H, FPS = cfg.get("width", 576), cfg.get("height", 1024), cfg.get("fps", 30)
    segs = cfg.get("segments", [])
    if not segs:
        print("project.json 里没有 segments（段落台词表），先填再跑")
        return 1
    tts_dir = os.path.join(proj_dir, "tts"); os.makedirs(tts_dir, exist_ok=True)

    # 0) 素材齐全性硬校验（缺一个就停，不产出残片）
    missing = [c for s in segs for c in s["clips"]
               if not os.path.exists(os.path.join(proj_dir, "shots", c))]
    if missing:
        print("以下片段缺失，先跑 shoot：\n  " + "\n  ".join(sorted(set(missing))))
        return 2

    # 1) TTS
    idx = 0
    for seg in segs:
        seg["tts"] = []
        for ln in seg["lines"]:
            v = voices.get(ln["voice"], ln.get("voice_id") or DEFAULT_VOICES["青年男"])
            p = trim(await synth(os.path.join(tts_dir, f"tts_{idx:02d}.mp3"),
                                 v, ln.get("rate", "+0%"), ln["text"]))
            seg["tts"].append(dict(path=p, dur=dur(p), text=ln["text"]))
            idx += 1
        need = sum(t["dur"] for t in seg["tts"]) + 0.35 + 0.25 * len(seg["tts"]) + 0.6
        seg["len"] = max(seg.get("minlen", 10.0), need)
        clip_total = sum(vdur(proj_dir, c) for c in seg["clips"])
        seg["speed"] = clip_total / seg["len"]
        print(f"[{seg['name']}] 台词 {sum(t['dur'] for t in seg['tts']):.1f}s -> 段长 {seg['len']:.1f}s "
              f"(素材 {clip_total:.1f}s, 速度 {seg['speed']:.2f})")

    # 2) 全局字幕
    ass = ("[Script Info]\nScriptType: v4.00+\n"
           f"PlayResX: {W}\nPlayResY: {H}\nWrapStyle: 2\n\n[V4+ Styles]\n"
           "Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, "
           "Bold, Italic, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
           f"Style: Default,Microsoft YaHei,{cfg.get('sub_size',30)},&H00FFFFFF,&H00000000,"
           "&H80000000,1,0,1,3,1,2,40,40,150,1\n\n[Events]\n"
           "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
    t_global = 0.0
    for seg in segs:
        t = 0.35
        for tts in seg["tts"]:
            ass += (f"Dialogue: 0,{fmt(t_global+t)},{fmt(t_global+t+tts['dur']+0.15)},"
                    f"Default,,0,0,0,,{tts['text']}\n")
            tts["start"] = t
            t += tts["dur"] + 0.25
        t_global += seg["len"]
    ass_path = os.path.join(proj_dir, "subs.ass")
    open(ass_path, "w", encoding="utf-8").write(ass)
    print(f"字幕已生成，全片 {t_global:.1f}s")

    # 3) 逐段合成
    seg_files = []
    for seg in segs:
        n = len(seg["clips"]); sp = seg["speed"]
        cmd = [FFMPEG, "-y"]
        for c in seg["clips"]:
            cmd += ["-i", os.path.join(proj_dir, "shots", c)]
        for t_ in seg["tts"]:
            cmd += ["-i", t_["path"]]
        f = []
        for i in range(n):
            f.append(f"[{i}:v]setpts=PTS/{sp:.6f},fps={FPS},scale={W}:{H},setsar=1,"
                     f"trim=duration={vdur(proj_dir, seg['clips'][i])/sp:.3f},setpts=PTS-STARTPTS[v{i}]")
        f.append("".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[vc]")
        f.append(f"[vc]tpad=stop_mode=clone:stop_duration={seg['len']+2:.2f},"
                 f"trim=duration={seg['len']:.3f},setpts=PTS-STARTPTS[vbase]")
        for i, tts in enumerate(seg["tts"]):
            ms = int(tts["start"] * 1000)
            f.append(f"[{n+i}:a]adelay={ms}|{ms},volume=1.5[a{i}]")
        f.append("".join(f"[a{i}]" for i in range(len(seg["tts"]))) +
                 f"amix=inputs={len(seg['tts'])}:duration=longest:normalize=0[narr]")
        f.append("[narr]apad[narrp]")
        if all(has_audio(os.path.join(proj_dir, "shots", c)) for c in seg["clips"]):
            f.append(f"[0:a]volume=0.15,atrim=duration={seg['len']+2:.2f}[bga]")
            f.append("[narrp][bga]amix=inputs=2:duration=first:normalize=0[amix]")
        else:
            f.append(f"[narrp]atrim=duration={seg['len']:.3f}[amix]")
        # 坑：Windows 绝对路径含盘符冒号，在 ffmpeg filter 里会被当分隔符 → 必须用相对名 + cwd
        f.append("[vbase]subtitles=subs.ass[vout]")
        seg_out = os.path.join(proj_dir, f"seg_{seg['name']}.mp4")
        cmd += ["-filter_complex", ";".join(f), "-map", "[vout]", "-map", "[amix]",
                "-c:v", "libx264", "-preset", "medium", "-crf", "21",
                "-c:a", "aac", "-b:a", "192k", "-r", str(FPS), seg_out]
        r = subprocess.run(cmd, capture_output=True, text=True, cwd=proj_dir)
        size = os.path.getsize(seg_out) if os.path.exists(seg_out) else 0
        print(f"[{seg['name']}] rc={r.returncode} size={size}")
        if r.returncode != 0 or size == 0:
            print(r.stderr[-1500:])
            raise SystemExit(f"段 {seg['name']} 合成失败")
        seg_files.append(seg_out)

    # 4) 整片 concat
    out_dir = os.path.join(proj_dir, "成品"); os.makedirs(out_dir, exist_ok=True)
    final = os.path.join(out_dir, f"{cfg['name']}-成片.mp4")
    lst = os.path.join(proj_dir, "concat_list.txt")
    open(lst, "w", encoding="utf-8").write("".join(f"file '{p}'\n" for p in seg_files))
    r = subprocess.run([FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", lst,
                        "-c:v", "libx264", "-preset", "medium", "-crf", "21",
                        "-c:a", "aac", "-b:a", "192k", "-r", str(FPS), final],
                       capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(final):
        print(r.stderr[-1500:]); return 2
    print(f"\n===== 成片 =====\n{final}\n{os.path.getsize(final)/1048576:.1f} MB / {dur(final):.1f}s")
    return 0


def compose(proj_dir):
    return asyncio.run(compose_async(proj_dir))


# ================= 骨架 / 状态 =================
def load_cfg(proj_dir):
    p = os.path.join(proj_dir, "project.json")
    if not os.path.exists(p):
        raise SystemExit(f"缺 project.json：{p}（先跑 init）")
    return json.load(open(p, encoding="utf-8"))


def init(name):
    base = os.path.join(r"E:\WORKBUDDY\Claw\outputs\转绘", name)
    for d in ("shots", "ref", "tts", "成品"):
        os.makedirs(os.path.join(base, d), exist_ok=True)
    cfg = {
        "name": name, "ratio": "9:16", "width": 576, "height": 1024, "fps": 30,
        "shot_prefix": "h3", "ref_base_url": "", "voices": DEFAULT_VOICES,
        "shots": [{"name": "S1a", "ref_file": "", "prompt": "", "duration": 5}],
        "segments": [{"name": "S1", "minlen": 10.0,
                      "clips": ["h3-S1a.mp4"],
                      "lines": [{"voice": "旁白男", "rate": "-5%", "text": ""}]}],
    }
    open(os.path.join(base, "project.json"), "w", encoding="utf-8").write(
        json.dumps(cfg, ensure_ascii=False, indent=2))
    print(f"已建项目骨架：{base}\n下一步：填 project.json 的 shots / segments，再跑 shoot + compose")
    return 0


def status(proj_dir):
    cfg = load_cfg(proj_dir)
    have = miss = 0
    for s in cfg.get("segments", []):
        for c in s["clips"]:
            p = os.path.join(proj_dir, "shots", c)
            if os.path.exists(p) and os.path.getsize(p) > 50_000:
                have += 1
            else:
                miss += 1; print(f"  缺: {c}")
    print(f"\n素材: 齐 {have} / 缺 {miss}")
    fin = os.path.join(proj_dir, "成品", f"{cfg['name']}-成片.mp4")
    print(f"成片: {fin} {'已产出 %.1f MB' % (os.path.getsize(fin)/1048576) if os.path.exists(fin) else '未产出'}")
    return 0


def main():
    if len(sys.argv) < 3:
        print(__doc__); return 1
    cmd, arg = sys.argv[1], sys.argv[2]
    if cmd == "init":
        return init(arg)
    proj = arg if os.path.isdir(arg) else os.path.join(r"E:\WORKBUDDY\Claw\outputs\转绘", arg)
    if cmd == "shoot":
        return shoot(proj, sys.argv[3] if len(sys.argv) > 3 else None)
    if cmd == "compose":
        return compose(proj)
    if cmd == "status":
        return status(proj)
    print(__doc__); return 1


if __name__ == "__main__":
    sys.exit(main())
