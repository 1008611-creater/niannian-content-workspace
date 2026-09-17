# -*- coding: utf-8 -*-
"""三模型 A/B/C 测试：kling-v3.0-pro vs hailuo-2.3-fast-pro vs wan-2.6（同一首帧同一提示词）"""
import sys, json, time, os
sys.path.insert(0, "E:/WORKBUDDY/Claw/engine")
import seedance_i2v as s

FF = "https://hb.cauai.fun/show/tuanpet-replica/docs/assets/_web/f-ep1-02.jpg"
OUT = "E:/WORKBUDDY/Claw/outputs/tuanpet-replica/sample/shots"
P = ("清晨的半山药圃，晨雾轻缓流动。身穿深蓝色织金汉服的少女双手举着一面裂纹泛青光的青铜古镜，"
     "缓缓举到面前，像在自拍；她闭着眼睛露出灿烂的微笑，头部缓缓向右侧微微一歪，发丝与薄纱外袍被晨风轻轻拂动，"
     "随后她睁开眼睛看向镜面，眼中映出青光。暖金色晨光从画面左侧低角度穿过薄雾洒在她脸上，光斑随雾气缓慢移动。"
     "镜头缓慢匀速推近至胸上景，画面稳定，电影级质感，青绿色调，光影层次自然，细节丰富。")

TESTS = [
    ("kling3pro", "/openapi/v2/kling-v3.0-pro/image-to-video",
     lambda: {"prompt": P, "firstImageUrl": FF, "duration": "5", "cfgScale": 0.5,
              "sound": False, "multiShot": False, "shotType": "single"}),
    ("hailuo23fp", "/openapi/v2/minimax/hailuo-2.3-fast-pro/image-to-video",
     lambda: {"prompt": P, "enablePromptExpansion": False, "imageUrl": FF, "duration": "5"}),
    ("wan26", "/openapi/v2/alibaba/wan-2.6/image-to-video",
     lambda: {"imageUrl": FF, "prompt": P, "resolution": "1080p", "duration": "5", "shotType": "single"}),
]


def find_video_url(node):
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


def run(tag, path, body_fn):
    print("=====", tag, flush=True)
    st, resp = s.req(path, body_fn())
    print("submit", st, resp[:260], flush=True)
    if st != 200:
        return False
    try:
        j = json.loads(resp)
    except Exception:
        return False
    url = find_video_url(j)
    task_id = (j.get("data") or {}).get("taskId") or j.get("taskId") or ""
    if not task_id:
        print(tag, "无 taskId", flush=True)
        return False
    print(tag, "taskId =", task_id, flush=True)
    for i in range(75):
        time.sleep(10)
        st2, b2 = s.req("/openapi/v2/query", {"taskId": task_id})
        if st2 != 200:
            continue
        j2 = json.loads(b2)
        status = j2.get("status") or (j2.get("data") or {}).get("status") or ""
        if status == "FAILED":
            print(tag, "FAILED:", b2[:260], flush=True)
            return False
        url = find_video_url(j2) or find_video_url(j2.get("data") or {})
        if url:
            dst = f"{OUT}/ab-{tag}.mp4"
            urllib_urlretrieve(url, dst)
            print(tag, "DONE", dst, os.path.getsize(dst), "B", flush=True)
            return True
        if i % 6 == 0:
            print(tag, f"...{i*10}s status={status}", flush=True)
    print(tag, "超时", flush=True)
    return False


def urllib_urlretrieve(url, dst):
    r = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(r, timeout=180) as resp, open(dst, "wb") as f:
        f.write(resp.read())


import urllib.request
ok = []
for t in TESTS:
    try:
        if run(*t):
            ok.append(t[0])
    except SystemExit as e:
        print(t[0], "FAIL", e, flush=True)
print("\n成功:", ok, flush=True)
