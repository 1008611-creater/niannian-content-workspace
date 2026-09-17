# -*- coding: utf-8 -*-
"""
SOP-22 L0/L1 辅助：爆款视频拆解（下载 / 抽帧 / 镜头分割 / 台词转写）

用法：
  python video_intake.py transcribe <视频文件> [模型名]   # 台词转写（带时间轴）
  python video_intake.py scenes     <视频文件>            # 镜头分割清单
  python video_intake.py frames     <视频文件> [每N秒一帧] # 抽关键帧

依赖（全部 GitHub 开源）：
  yt-dlp          https://github.com/yt-dlp/yt-dlp
  faster-whisper  https://github.com/SYSTRAN/faster-whisper
  scenedetect     https://github.com/Breakthrough/PySceneDetect
  ffmpeg
"""
import os, sys, subprocess, shutil

PY = sys.executable


def find_ffmpeg(name="ffmpeg"):
    for p in (r"C:/Users/lsb/AppData/Local/Programs/ffmpeg/bin/" + name + ".exe",
              r"C:/Users/lsb/AppData/Local/Programs/ffmpeg/bin/" + name):
        if os.path.exists(p):
            return p
    return shutil.which(name) or name

FFMPEG = find_ffmpeg()
FFPROBE = find_ffmpeg("ffprobe")


def transcribe(video, model_size="small"):
    """台词转写：faster-whisper，输出带时间轴的 SRT + 纯文本"""
    from faster_whisper import WhisperModel
    wav = os.path.splitext(video)[0] + "_16k.wav"
    if not os.path.exists(wav):
        subprocess.run([FFMPEG, "-y", "-i", video, "-ar", "16000", "-ac", "1", wav],
                       capture_output=True, text=True)
        print(f"已提取音频: {wav}")
    print(f"加载模型 {model_size}（首次会自动下载，稍等）…")
    m = WhisperModel(model_size, device="cpu", compute_type="int8")
    segs, info = m.transcribe(wav, language="zh", vad_filter=True)
    print(f"语言={info.language} 时长={info.duration:.1f}s")

    lines, srt = [], []
    for i, s in enumerate(segs, 1):
        txt = s.text.strip()
        if not txt:
            continue
        lines.append(f"[{s.start:6.1f}-{s.end:6.1f}] {txt}")
        def tc(x):
            h = int(x // 3600); mm = int(x % 3600 // 60); ss = x % 60
            return f"{h:02d}:{mm:02d}:{ss:06.3f}".replace(".", ",")
        srt += [str(i), f"{tc(s.start)} --> {tc(s.end)}", txt, ""]
    base = os.path.splitext(video)[0]
    open(base + "_台词.txt", "w", encoding="utf-8").write("\n".join(lines))
    open(base + "_台词.srt", "w", encoding="utf-8").write("\n".join(srt))
    print(f"\n共 {len(lines)} 句 → {base}_台词.txt / .srt\n")
    print("\n".join(lines[:40]))
    return 0


def scenes(video):
    """镜头分割：PySceneDetect adaptive"""
    r = subprocess.run([PY, "-m", "scenedetect", "-i", video,
                        "detect-adaptive", "list-scenes"], capture_output=True, text=True)
    out = r.stdout + r.stderr
    cs = [l.strip() for l in out.splitlines() if l.strip().startswith("|")]
    print(f"镜头数约 {len(cs)}，明细见控制台输出")
    print("\n".join(cs[-5:]))
    # 抽出时间轴列表
    for l in out.splitlines():
        if l.startswith("  00:"):
            open(os.path.splitext(video)[0] + "_镜头切点.txt", "w",
                 encoding="utf-8").write(l.strip())
            cuts = [x.strip() for x in l.strip().split(",") if x.strip()]
            print(f"\n切点 {len(cuts)} 个 → 已存 _镜头切点.txt")
            break
    return 0


def frames(video, every=12):
    """抽关键帧"""
    d = os.path.join(os.path.dirname(os.path.abspath(video)), "关键帧")
    os.makedirs(d, exist_ok=True)
    subprocess.run([FFMPEG, "-y", "-i", video, "-vf", f"fps=1/{every},scale=640:-1",
                    "-q:v", "3", os.path.join(d, "f_%02d.jpg")], capture_output=True, text=True)
    n = len([f for f in os.listdir(d) if f.endswith(".jpg")])
    print(f"已抽 {n} 帧 → {d}")
    return 0


def main():
    if len(sys.argv) < 3:
        print(__doc__); return 1
    cmd, target = sys.argv[1], sys.argv[2]
    if cmd == "transcribe":
        return transcribe(target, sys.argv[3] if len(sys.argv) > 3 else "small")
    if cmd == "scenes":
        return scenes(target)
    if cmd == "frames":
        return frames(target, int(sys.argv[3]) if len(sys.argv) > 3 else 12)
    print(__doc__); return 1


if __name__ == "__main__":
    sys.exit(main())
