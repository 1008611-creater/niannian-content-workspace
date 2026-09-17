# -*- coding: utf-8 -*-
"""RunningHub Seedance 2.0 官方 API 图生视频（高档位，替代 lightx2v 工作流）。
用法:
  python seedance_i2v.py <首帧URL或本地路径> <输出.mp4> [--duration 5] [--resolution 1080p]
                         [--ratio 9:16] [--prompt "..."] [--audio 0] [--model global|global-fast|fast|mini]
依赖环境变量 RUNNINGHUB_API_KEY。
提示词写法（Seedance 工程铁律）：主体+场景+动作节拍+情绪+镜头运动+画质风格，动作要拆成具体节拍，禁止一句话糊。
"""
import os, sys, json, time, base64, urllib.request, urllib.parse

RH_BASE = "https://www.runninghub.cn"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"}

ENDPOINTS = {
    "global":      "/openapi/v2/bytedance/seedance-2.0-global/image-to-video",
    "global-fast": "/openapi/v2/bytedance/seedance-2.0-global-fast/image-to-video",
    "fast":        "/openapi/v2/rhart-video/sparkvideo-2.0-fast/image-to-video",
    "mini":        "/openapi/v2/rhart-video/sparkvideo-2.0-mini/image-to-video",
}


def key():
    k = os.environ.get("RUNNINGHUB_API_KEY")
    if not k:
        raise SystemExit("缺少 RUNNINGHUB_API_KEY")
    return k


def to_url(p):
    """本地文件 → base64 data URI；URL 原样返回（bytedance 接口只认 URL/base64）"""
    if p.startswith("http://") or p.startswith("https://"):
        return p
    mime = "image/png" if p.lower().endswith(".png") else "image/jpeg"
    with open(p, "rb") as f:
        return f"data:{mime};base64," + base64.b64encode(f.read()).decode()


def req(path, body, timeout=180):
    r = urllib.request.Request(RH_BASE + path, data=json.dumps(body).encode(), method="POST",
                               headers={"Authorization": "Bearer " + key(), "Content-Type": "application/json", **UA})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return resp.status, resp.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()
    except Exception as e:
        return -1, repr(e)


def find_video_url(node):
    """递归找第一个 mp4/video URL"""
    if isinstance(node, dict):
        for v in node.values():
            f = find_video_url(v)
            if f:
                return f
    elif isinstance(node, list):
        for v in node:
            f = find_video_url(v)
            if f:
                return f
    elif isinstance(node, str):
        if node.startswith("http") and (".mp4" in node or "video" in node):
            return node
    return None


def gen(first_frame, out, prompt, duration=5, resolution="1080p", ratio="9:16", audio=False, model="global"):
    ff = to_url(first_frame)
    body = {
        "prompt": prompt,
        "resolution": resolution,      # 480p/720p/1080p/2k/4k
        "duration": str(duration),     # 4-15
        "firstFrameUrl": ff,
        "generateAudio": bool(audio),
        "ratio": ratio,
        "returnLastFrame": False,
        "seed": -1,
    }
    st, resp = req(ENDPOINTS[model], body)
    print("submit", st, resp[:300])
    if st != 200:
        raise SystemExit(2)
    j = json.loads(resp)
    # 兼容两种返回：直接给视频URL / 异步 taskId
    url = find_video_url(j)
    if url:
        urllib.request.urlretrieve(url, out)
        print("DONE", out, os.path.getsize(out), "B")
        return 0
    task_id = (j.get("data") or {}).get("taskId") or j.get("taskId")
    if not task_id:
        raise SystemExit(f"无 taskId: {resp[:300]}")
    print("taskId =", task_id)
    for i in range(90):
        time.sleep(10)
        st2, b2 = req("/openapi/v2/query", {"taskId": task_id})
        if st2 != 200:
            print("query", st2, b2[:120]); continue
        j2 = json.loads(b2)
        status = j2.get("status") or (j2.get("data") or {}).get("status") or ""
        if status == "FAILED":
            raise SystemExit(f"FAILED: {b2[:300]}")
        url = find_video_url(j2) or find_video_url(j2.get("data") or {})
        if url:
            urllib.request.urlretrieve(url, out)
            print("DONE", out, os.path.getsize(out), "B")
            return 0
        if i % 3 == 0:
            print(f"  ...{i*10}s status={status}")
    raise SystemExit("超时")


if __name__ == "__main__":
    a = sys.argv[1:]
    model, duration, resolution, ratio, prompt, audio = "global", 5, "1080p", "9:16", None, False
    while a:
        if a[0] == "--model": model = a[1]; a = a[2:]
        elif a[0] == "--duration": duration = int(a[1]); a = a[2:]
        elif a[0] == "--resolution": resolution = a[1]; a = a[2:]
        elif a[0] == "--ratio": ratio = a[1]; a = a[2:]
        elif a[0] == "--prompt": prompt = a[1]; a = a[2:]
        elif a[0] == "--audio": audio = a[1] == "1"; a = a[2:]
        else: break
    first_frame, out = a[0], a[1]
    gen(first_frame, out, prompt, duration, resolution, ratio, audio, model)
