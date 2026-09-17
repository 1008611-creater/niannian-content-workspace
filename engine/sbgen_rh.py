# -*- coding: utf-8 -*-
"""
用 RunningHub qwen-image-3.0-pro/image-edit 批量重出锁脸分镜图
身份参考 = 最佳分镜图（sb2/S03.jpg 的公网 URL），烧 RH 企业级余额。
用法:
  RUNNINGHUB_API_KEY=... python sbgen_rh.py <项目目录> [--only S02,S05]
产出:
  <项目>/ref/S<nn>-<标题>-v3.png  原图
  <项目>/ref/sb3/S<nn>.jpg        压缩版（出片参考图）
"""
import os, sys, json, time, subprocess, urllib.request, urllib.parse, argparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storyboard_gen import SHOTS   # 复用 12 镜场景表

RH = "https://www.runninghub.cn"
IDENT_REF = "https://hb.cauai.fun/show/eshou/sb2/S03.jpg"   # 身份源：最佳分镜板
FFMPEG = r"C:/Users/lsb/AppData/Local/Programs/ffmpeg/bin/ffmpeg.exe"
PY = r"C:/Users/lsb/.workbuddy/binaries/python/versions/3.13.12/python.exe"

IDENT = ("把参考图里的这只圆胖异兽角色原封不动地保留（红黑裂甲鳞片+背部金色饕餮纹路+青铜螺旋小角+"
         "奶白斑点肚皮和脸+宽扁嘴两颗小獠牙+两条绒球短尾+湿润皮肤质感），完全不要改变它的物种、颜色、"
         "比例和脸。新场景：")

def rh_req(method, path, body=None, timeout=120, tries=4):
    key = os.environ["RUNNINGHUB_API_KEY"]
    data = json.dumps(body).encode() if body is not None else None
    last = None
    for i in range(tries):
        try:
            r = urllib.request.Request(RH + path, data=data, method=method, headers={
                "Authorization": "Bearer " + key, "Content-Type": "application/json"})
            with urllib.request.urlopen(r, timeout=timeout) as resp:
                return json.loads(resp.read().decode())
        except Exception as e:      # SSL EOF / 瞬断：退避重试
            last = e
            time.sleep(5 * (i + 1))
    raise last

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("proj")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    only = [x.strip() for x in a.only.split(",") if x.strip()]

    ref = os.path.join(a.proj, "ref")
    sb = os.path.join(ref, "sb3")
    os.makedirs(sb, exist_ok=True)

    for sid, title, scene in SHOTS:
        if only and sid not in only:
            continue
        out_png = os.path.join(ref, f"{sid}-{title}-v3.png")
        out_jpg = os.path.join(sb, f"{sid}.jpg")
        if os.path.exists(out_png) and os.path.getsize(out_png) > 10000:
            print(f"[skip] {sid}")
        else:
            print(f"[gen ] {sid} {title} ...", flush=True)
            j = rh_req("POST", "/openapi/v2/alibaba/qwen-image-3.0-pro/image-edit", {
                "imageUrls": [IDENT_REF],
                "prompt": IDENT + scene.replace("Vertical 9:16 cinematic 3D still. ", "") +
                          " 写实高端3D电影渲染，湿润光泽皮肤质感，电影级调色，超高细节，无文字无水印。",
                "size": "1080*1920", "imageNum": 1, "promptExtend": False})
            tid = j.get("taskId")
            if not tid:
                print(f"[FAIL] {sid} 提交失败: {str(j)[:200]}")
                continue
            url = None
            for _ in range(40):   # 最多 4 分钟
                time.sleep(6)
                j2 = rh_req("POST", "/openapi/v2/query", {"taskId": tid})
                if (j2.get("status") or "").upper() == "FAILED":
                    print(f"[FAIL] {sid}: {str(j2.get('failedReason'))[:200]}")
                    break
                res = j2.get("results") or []
                if res and res[0].get("url"):
                    url = res[0]["url"]
                    break
            if not url:
                print(f"[FAIL] {sid} 超时 taskId={tid}")
                continue
            req = urllib.request.Request(url, headers={"User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0"})
            with urllib.request.urlopen(req, timeout=120) as resp, open(out_png, "wb") as f:
                f.write(resp.read())
            print(f"       OK {os.path.getsize(out_png)}B", flush=True)
        subprocess.run([FFMPEG, "-y", "-i", out_png, "-vf", "scale=800:-1", "-q:v", "4", out_jpg],
                       capture_output=True)
        print(f"[ ok ] {sid} {os.path.getsize(out_jpg)}B", flush=True)

if __name__ == "__main__":
    main()
