# -*- coding: utf-8 -*-
"""
用 OpenLux gpt-image-2-c（edits 身份保持通道）批量重出锁脸分镜图。
身份参考 = 最佳分镜板 sb2/S03.jpg。铁律：生图只允许 image2 系列。
用法:
  python sbgen_openlux.py <项目目录> [--only S02,S05] [--force]
产出:
  <项目>/ref/S<nn>-<标题>-v3.png  原图
  <项目>/ref/sb3/S<nn>.jpg        压缩版（出片参考图）
"""
import os, sys, time, subprocess, argparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storyboard_gen import SHOTS   # 复用 12 镜场景表

GEN = r"C:/Users/lsb/.workbuddy/skills/openlux-image-gen/scripts/generate_image.py"
PY = r"C:/Users/lsb/.workbuddy/binaries/python/versions/3.13.12/python.exe"
FFMPEG = r"C:/Users/lsb/AppData/Local/Programs/ffmpeg/bin/ffmpeg.exe"

IDENT_REF_NAME = "S03"   # 身份源板
IDENT = ("Same exact creature as the one in the reference image, completely unchanged: "
         "identical red-black crackled scale armor plating with glowing gold taotie rune pattern "
         "along the spine, cream speckled belly and face, dark bronze spiral horn on the head, "
         "tiny wide-set beady eyes, wide flat mouth with two tiny fangs, two fluffy puff tails, "
         "wet glossy skin. Do not change its species, colors, proportions or face. New scene: ")
STYLE = ("photorealistic high-end 3D cinematic render, wet glossy skin texture, "
         "cinematic color grading, ultra detailed, no text, no watermark.")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("proj")
    ap.add_argument("--only", default="")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    only = [x.strip() for x in a.only.split(",") if x.strip()]

    ref = os.path.join(a.proj, "ref")
    sb = os.path.join(ref, "sb3")
    os.makedirs(sb, exist_ok=True)
    ident_ref = os.path.join(ref, "sb2", f"{IDENT_REF_NAME}.jpg")

    for sid, title, scene in SHOTS:
        if only and sid not in only:
            continue
        out_png = os.path.join(ref, f"{sid}-{title}-v3.png")
        out_jpg = os.path.join(sb, f"{sid}.jpg")
        if os.path.exists(out_png) and os.path.getsize(out_png) > 10000 and not a.force:
            print(f"[skip] {sid}", flush=True)
        else:
            prompt = IDENT + scene.replace("Vertical 9:16 cinematic 3D still. ", "") + " " + STYLE
            ok = False
            for attempt in range(3):   # 偶发 5xx 重试
                r = subprocess.run([PY, GEN, "--edit", "--ref", ident_ref, "--size", "1024x1536",
                                    "--out", out_png, "--prompt", prompt],
                                   capture_output=True, text=True, encoding="utf-8", errors="replace")
                if os.path.exists(out_png) and os.path.getsize(out_png) > 10000:
                    ok = True
                    break
                print(f"       retry{attempt+1}: {(r.stdout or r.stderr).strip()[-150:]}", flush=True)
                time.sleep(30 * (attempt + 1))
            if not ok:
                print(f"[FAIL] {sid}", flush=True)
                continue
            print("       " + (r.stdout or "").strip()[:120], flush=True)
            time.sleep(2)
        subprocess.run([FFMPEG, "-y", "-i", out_png, "-vf", "scale=800:-1", "-q:v", "4", out_jpg],
                       capture_output=True)
        print(f"[ ok ] {sid} {os.path.getsize(out_jpg)}B", flush=True)

if __name__ == "__main__":
    main()
