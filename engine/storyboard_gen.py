# -*- coding: utf-8 -*-
"""
SOP-22 L3 分镜批量生成
角色锚点固化成常量，各镜只写「场景/动作/情绪/镜头」——保证全片长得是同一只。
用法:
  python storyboard_gen.py <项目目录> [--only S03,S05] [--force]
产出:
  <项目>/ref/S<nn>-<标题>.png     分镜图（原图）
  <项目>/ref/sb/S<nn>.jpg         压缩版（用于上传公网 / 出片参考图）
  <项目>/分镜清单.csv
"""
import os, sys, csv, json, time, subprocess, argparse

# ============ 角色锚点（换题材只需改这一段） ============
CHARACTER = (
    "a baby Shan Hai Jing mythical beast juvenile: squat chubby body, "
    "deep crimson-bronze armored scales plating the back and shoulders, "
    "short coarse dark reddish-brown fur underneath, pale bone-cream belly, "
    "only two short stubby fluffy tails grown with three tiny undeveloped buds, "
    "one small spiraled bronze horn on the forehead, "
    "a faint glowing gold taotie pattern along the spine, "
    "tiny beady deadpan eyes set wide apart with small pupils, "
    "a wide flat mouth with two tiny fangs, wet glossy skin sheen"
)
STYLE = (
    "photorealistic high-end 3D cinematic render, wet glossy skin texture, "
    "cinematic color grading, atmospheric depth, ultra detailed, 8k, "
    "no text, no watermark, no letters"
)
# ========================================================

SHOTS = [
    ("S01", "血月开场", "Vertical 9:16 cinematic 3D still, epic opening shot. Blood-red moon dominates the night sky above a vast desolate ash wasteland with cracked earth and drifting embers. The creature stands small in the lower third, seen from behind then turning its head over its shoulder toward camera, tiny beady deadpan eyes catching the red moonlight, crimson-bronze scales rimmed in blood-red light. Ominous yet comedic tone, monumental scale contrast, volumetric red haze, ultra detailed."),
    ("S02", "立志反派", "Vertical 9:16 cinematic 3D still. The creature stands on a small rock podium like a tiny villain declaring its ambition, chest puffed out, one paw raised in a dramatic clenched fist, mouth open in a mighty roar that comes out adorably squeaky showing two tiny fangs. Wind sweeps dust past it, dramatic low-angle hero framing under a dark stormy sky with a shaft of cold light on it. Its tiny spiraled bronze horn catches a glint. Grandiose villain staging undercut by how small and round it is, cinematic comedy."),
    ("S03", "倒影初见","Vertical 9:16 cinematic 3D still. The creature crouches at the edge of a still dark reflecting pool in a desolate rocky basin, leaning over to look at its own reflection in the water. Its tiny beady eyes widen slightly in confusion and disappointment as it sees its own round chubby face staring back. It holds one small paw half-raised toward the water surface, ripples spreading. Cold blue moonlight from above, wet reflective skin, mist hovering over the water, shallow depth of field, melancholy but funny mood."),
    ("S04", "张牙舞爪", "Vertical 9:16 cinematic 3D still. The creature reared up aggressively on a rock, front paws spread wide, mouth open showing two tiny fangs, trying to look terrifying, tiny bronze horn glowing faintly. Opposite it in the blurred midground, a small trembling forest spirit deer freezes in fear. Backlit by cold moonlight with dramatic rim light on the creature's scales, low angle heroic framing that is undercut by how round and small the creature is, dynamic action pose, drifting ash particles."),
    ("S05", "被夸可爱", "Vertical 9:16 cinematic 3D still. Close-up of the creature's face, its tiny beady deadpan eyes staring in total confusion and wounded pride, mouth slightly agape, one tiny fang showing. Soft warm light from off-frame (the other character's affectionate gaze) lights its face against a cool dark background. A small pink flower has been placed on top of its head by someone off-frame. Expression is comically stricken and insulted, shallow depth of field, emotional comedy close-up, detailed wet skin and scale texture."),
    ("S06", "前世之死", "Vertical 9:16 cinematic 3D still, dark epic flashback. A colossal five-tailed winged beast lies dying on a shattered mountain peak under a blood-red moon, surrounded by broken spears and fallen hunters, dark blood on crimson-bronze scales, fading light. Silhouettes of armored human warriors standing over it with raised weapons. Flashback treatment: desaturated with a strong red tint, heavy grain, volumetric smoke, dramatic backlighting, tragic and grand, the tiny present-day creature is NOT in frame."),
    ("S07", "小兰", "Vertical 9:16 cinematic 3D still, warm tender flashback memory. A young human girl in simple ancient clothes kneels in a misty forest clearing, reaching out a small hand with a gentle smile toward something off-frame, warm golden sunlight filtering through leaves, floating pollen motes, soft bloom. A faint spectral silhouette of the small creature's horn and tails can be sensed at the edge of frame. Warm amber and soft green palette, nostalgic and gentle, shallow depth of field, cinematic."),
    ("S08", "系统开启", "Vertical 9:16 cinematic 3D still. The creature stands in a dark ash wasteland at night, and a huge translucent golden ancient Chinese talisman interface panel of glowing runes and bronze-taotie borders unfolds in the air in front of it, light spilling onto its upturned deadpan face. Golden particles and glowing rings rise around it, the taotie pattern on its spine beginning to glow brighter in response. Awe and mystery, high contrast gold light against deep blue-black night, volumetric god rays, epic reveal moment."),
    ("S09", "魔石换值", "Vertical 9:16 cinematic 3D still. Extreme close-up of the creature's two small paws holding a cluster of rough glowing violet spirit crystals; the crystals crumble into floating golden numerical light particles that stream upward. The creature's tiny eyes follow the rising glowing numbers with wide greedy anticipation, mouth slightly open drooling a little. Magical particle effects, purple and gold complementary lighting, shallow depth of field with bokeh, playful comedic greed expression, high detail on wet nose and paw pads."),
    ("S10", "五万魔力", "Vertical 9:16 cinematic 3D still. The creature stands proudly atop a mound of treasure and glowing spirit stones in a dark cavern, chest puffed out, tiny arms crossed smugly, eyes squinted in smug satisfaction. Golden light from the treasure illuminates it from below creating dramatic uplight on its crimson-bronze scales and tiny bronze horn. Its two stubby tails wag. Comedic triumphant mood, rich warm gold against dark cavern, volumetric dust, detailed scale and fur."),
    ("S11", "吹风机大炮", "Vertical 9:16 cinematic 3D still. Comedic reveal: the creature holds up with both paws an absurdly oversized black hair dryer shaped like a cannon, aiming it forward seriously with intense determined deadpan eyes, but it is obviously just a hair dryer. It stands in a barren wasteland, wind blowing its fur. The taotie spine pattern glows with power but the weapon is ridiculous. Deadpan absurd comedy, high detail contrast between the epic glowing runes and the mundane household appliance, natural overcast light."),
    ("S12", "集尾双钩", "Vertical 9:16 cinematic 3D still. Dusk over a vast silent ash plain. The creature stands small in the foreground on a ridge seen from behind, looking out at the horizon where a distant colossal shadow begins to rise beneath a blood-red moon, storm clouds gathering. One of the creature's three undeveloped tail buds begins to faintly glow gold, and the spine taotie pattern flickers with light. Epic lonely scale, small silhouette against enormous sky, rim light on the tiny horn, ominous and suspenseful, cinematic widescreen mood in vertical frame."),
]

FFMPEG = r"C:/Users/lsb/AppData/Local/Programs/ffmpeg/bin/ffmpeg.exe"
APILIO = r"E:/WORKBUDDY/Claw/engine/apilio_img.py"
PY = r"C:/Users/lsb/.workbuddy/binaries/python/versions/3.13.12/python.exe"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("proj")
    ap.add_argument("--only", default="")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--ref", default="", help="主角定稿图路径（传了就走图生图锁脸）")
    ap.add_argument("--model", default="nano-banana-pro", help="生图引擎（默认 nano-banana-pro，一致性最好）")
    ap.add_argument("--sbdir", default="sb", help="压缩图输出子目录名（默认 sb）")
    ap.add_argument("--suffix", default="", help="原图文件名后缀（如 -v2），避免覆盖旧版")
    a = ap.parse_args()

    ref = os.path.join(a.proj, "ref")
    sb = os.path.join(ref, a.sbdir)
    os.makedirs(sb, exist_ok=True)

    # 参考图转公网不需要——apilio 吃本地文件 data URI
    ref_path = a.ref if not a.ref or os.path.isabs(a.ref) else os.path.join(a.proj, a.ref)

    only = [x.strip() for x in a.only.split(",") if x.strip()]
    rows = []
    for sid, title, scene in SHOTS:
        if only and sid not in only:
            continue
        out_png = os.path.join(ref, f"{sid}-{title}{a.suffix}.png")
        out_jpg = os.path.join(sb, f"{sid}.jpg")
        if os.path.exists(out_png) and os.path.getsize(out_png) > 10000 and not a.force:
            print(f"[skip] {sid} 已存在")
        else:
            if ref_path:
                # nano-banana-pro 实测配方：完整特征清单 + 禁止改动物种/配色/比例（缺清单会丢红甲配色）
                prompt = (
                    "Same exact creature as the one in the reference image, completely unchanged: "
                    f"{CHARACTER} Do not change its species, colors, proportions or face. "
                    f"New scene: {scene} {STYLE}. Character identity must match the reference image exactly.")
            else:
                prompt = f"Vertical shot of {CHARACTER}. {scene} {STYLE}."
            print(f"[gen ] {sid} {title} ...", flush=True)
            cmd = [PY, APILIO, prompt, out_png, "1024x1536", a.model]
            if ref_path:
                cmd += ["--ref", ref_path]
            ok_png = False
            for attempt in range(4):   # 503/429 重试，指数退避
                r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
                if os.path.exists(out_png) and os.path.getsize(out_png) > 10000:
                    ok_png = True
                    break
                print(f"       retry{attempt+1}: {(r.stderr or r.stdout).strip()[-120:]}", flush=True)
                time.sleep(20 * (attempt + 1))
            if not ok_png:
                print(f"[FAIL] {sid} 生图失败")
                rows.append((sid, title, "", "FAIL"))
                continue
            print("       " + (r.stdout or r.stderr).strip().replace("\n", " ")[:200], flush=True)
            time.sleep(3)
        subprocess.run([FFMPEG, "-y", "-i", out_png, "-vf", "scale=800:-1", "-q:v", "4", out_jpg],
                       capture_output=True)
        size = os.path.getsize(out_jpg) if os.path.exists(out_jpg) else 0
        rows.append((sid, title, out_jpg, size))
        print(f"[ ok ] {sid} {size}B", flush=True)

    csv_path = os.path.join(a.proj, "分镜清单.csv")
    with open(csv_path, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["镜号", "标题", "压缩图路径", "字节"])
        w.writerows(rows)
    print(f"\n清单: {csv_path}  共 {len(rows)} 镜")


if __name__ == "__main__":
    main()
