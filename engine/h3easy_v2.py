# -*- coding: utf-8 -*-
"""金鱼工作流 v2：绕过发布转换，直接经 /task/create 提交带 media 接线的完整 API 图谱。
media_1<-35(首帧) media_2<-36(人物锚) media_3<-18(场景锚)
认证：网页 Bearer token（engine/_rh_token.txt）+ openapi apiKey（seedance_i2v.key()）
"""
import sys, json, time, os, urllib.request, urllib.parse
sys.path.insert(0, "E:/WORKBUDDY/Claw/engine")
import seedance_i2v as s

ENGINE = "E:/WORKBUDDY/Claw/engine"
BASE = "E:/WORKBUDDY/Claw/outputs/tuanpet-replica"
OUTDIR = f"{BASE}/sample/shots"
WF_ID = "2087545206135672833"  # 提交仍挂在原工作流名下（计费/查询沿用）


def token():
    return open(f"{ENGINE}/_rh_token.txt", encoding="utf-8").read().strip()


def req_bearer(path, payload):
    import subprocess, tempfile
    body = json.dumps(payload, ensure_ascii=False)
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
        f.write(body); pf = f.name
    p = subprocess.run(["curl", "-s", "--max-time", "90", "-X", "POST",
                        "https://www.runninghub.cn" + path,
                        "-H", "Content-Type: application/json",
                        "-H", "Authorization: Bearer " + token(),
                        "--data-binary", "@" + pf], capture_output=True, text=True, encoding="utf-8")
    os.unlink(pf)
    if p.returncode != 0:
        return 599, "curl err: " + p.stderr[:200]
    return 200, p.stdout


upload = __import__("h3easy_run").upload  # 复用上传


def upload_curl(p):
    """curl 版上传（urllib 对该主机 SSL 不稳）"""
    import subprocess
    p = subprocess.run(["curl", "-s", "--max-time", "180", "-X", "POST",
                        "https://www.runninghub.cn/openapi/v2/media/upload/binary",
                        "-H", "Authorization: Bearer " + s.key(),
                        "-F", f"file=@{p};type=image/jpeg"],
                       capture_output=True, text=True, encoding="utf-8")
    if p.returncode != 0:
        raise SystemExit(f"上传curl失败 {p}: {p.stderr[:200]}")
    j = json.loads(p.stdout)
    if j.get("code") != 0:
        raise SystemExit(f"上传失败 {p}: {p.stdout[:200]}")
    return j["data"]["fileName"]


upload = upload_curl


def build_graph(ref1_name, ref2_name, ref3_name, prompt, seconds="5"):
    g = json.load(open(f"{ENGINE}/_yuzhu_wf.json", encoding="utf-8"))
    # LoadImage 填充
    g["35"]["inputs"]["image"] = ref1_name
    g["36"]["inputs"]["image"] = ref2_name
    g["18"]["inputs"]["image"] = ref3_name
    n7 = g["7"]["inputs"]
    # 枚举规范化（服务端校验按英文原值）
    n7.update({
        "mode": "reference",
        "keyframe_role": "first",
        "ref_image_size": "1.5k",
        "reference_mention_mode": "index",
        "prompt_optimizer_scene_guide": "none",
        "prompt_optimizer_api_format": "openai",
        "aspect_ratio": "9:16",
        "width": 768,
        "height": 1344,
        "seconds": float(seconds),
        "prompt": prompt,
    })
    # ★ 物化 media 接线（后端 INPUT_TYPES 有隐藏 media_1..15）
    for i, src in [(1, "35"), (2, "36"), (3, "18")]:
        n7[f"media_{i}"] = [src, 0]
        n7[f"media_type_{i}"] = "image"
    return g


def submit(graph_obj):
    payload = {"workflowId": WF_ID, "prompt": graph_obj,
               "instanceType": "ultra", "clientId": "wb-h3v2-" + str(int(time.time()))}
    return req_bearer("/task/create", payload)


def poll(task_id, tag, timeout_s=1500):
    t0 = time.time()
    while time.time() - t0 < timeout_s:
        time.sleep(10)
        st, b = s.req("/openapi/v2/query", {"taskId": task_id})
        if st != 200:
            print(tag, "query http", st, b[:120], flush=True)
            continue
        j = json.loads(b)
        json.dump(j, open(f"{BASE}/sample/last_result.json", "w"), ensure_ascii=False)
        status = j.get("status") or ""
        if status == "FAILED":
            print(tag, "FAILED:", b[:600], flush=True)
            return None
        for it in j.get("results") or []:
            u = it.get("url") or ""
            if u.endswith(".mp4") or "video" in u:
                dst = f"{OUTDIR}/{tag}.mp4"
                parts = urllib.parse.urlsplit(u)
                safe = urllib.parse.urlunsplit((parts.scheme, parts.netloc,
                                                urllib.parse.quote(parts.path), parts.query, ""))
                rq = urllib.request.Request(safe, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(rq, timeout=300) as r2, open(dst, "wb") as f:
                    f.write(r2.read())
                print(tag, "DONE", dst, os.path.getsize(dst), "B usage:", json.dumps(j.get("usage")), flush=True)
                return dst
        print(tag, f"...{int(time.time()-t0)}s {status}", flush=True)
    print(tag, "TIMEOUT", task_id, flush=True)
    return None


def run_shot(tag, ref1, ref2, ref3, prompt, seconds="5"):
    n1, n2, n3 = upload(ref1), upload(ref2), upload(ref3)
    print("uploaded:", n1[:24], n2[:24], n3[:24], flush=True)
    g = build_graph(n1, n2, n3, prompt, seconds)
    st, resp = submit(g)
    print(tag, "submit", st, resp[:400], flush=True)
    try:
        j = json.loads(resp)
    except Exception:
        return None
    task_id = j.get("data", {}).get("taskId") or j.get("taskId") or j.get("promptId")
    if not task_id:
        return None
    json.dump({"tag": tag, "taskId": task_id, "mode": "task_create_media_v2"},
              open(f"{BASE}/sample/last_task.json", "w"))
    print(tag, "taskId =", task_id, flush=True)
    return poll(task_id, tag)
