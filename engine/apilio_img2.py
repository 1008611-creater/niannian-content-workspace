# apilio 4K 多参考图生图（v2 漫剧资产管线）
# 用法: python apilio_img2.py "prompt" out.png --size 2304x4096 --ref 风格图.jpg --ref2 颜值图.jpg [--model gpt-image-2] [--quality high]
import urllib.request, json, base64, sys, os, time, mimetypes

KEY = os.environ.get("APILIO_API_KEY", "").strip()
if not KEY:
    raise SystemExit(
        "Missing APILIO_API_KEY environment variable. "
        "Set it before running, e.g. PowerShell: $env:APILIO_API_KEY=your-key. "
        "Red line: never commit keys into source or the workspace."
    )
BASE = "https://api.apilio.ai/v1"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def _req(url, data=None, headers=None, timeout=600):
    h = {"Authorization": "Bearer " + KEY, "User-Agent": UA}
    h.update(headers or {})
    req = urllib.request.Request(url, data=data, method="POST" if data else "GET", headers=h)
    with OPENER.open(req, timeout=timeout) as r:
        return r.read()


def _duri(p):
    mt = mimetypes.guess_type(p)[0] or "image/jpeg"
    b64 = base64.b64encode(open(p, "rb").read()).decode()
    return f"data:{mt};base64,{b64}"


def gen(prompt, out, size="1024x1536", model="gpt-image-2", refs=(), quality=None):
    body = {"model": model, "prompt": prompt, "size": size, "n": 1}
    if quality:
        body["quality"] = quality
    if refs:
        imgs = [_duri(r) for r in refs]
        # 单参考传字符串（兼容性最好），多参考传数组
        body["image"] = imgs[0] if len(imgs) == 1 else imgs
    t0 = time.time()
    raw = _req(BASE + "/images/generations", json.dumps(body).encode(), {"Content-Type": "application/json"})
    dt = time.time() - t0
    d = json.loads(raw)
    it = (d.get("data") or [{}])[0]
    if it.get("b64_json"):
        data = base64.b64decode(it["b64_json"])
    elif it.get("url"):
        data = _req(it["url"], timeout=300)
    else:
        raise SystemExit("无图片返回: " + raw.decode()[:500])
    open(out, "wb").write(data)
    print(f"OK saved={out} bytes={len(data)} {dt:.1f}s model={model} size={size} refs={len(refs)}")
    return out


if __name__ == "__main__":
    a = sys.argv[1:]
    pos, refs, quality, size, model = [], [], None, "1024x1536", "gpt-image-2"
    while a:
        if a[0] == "--ref":
            refs.insert(0, a[1]); a = a[2:]
        elif a[0] == "--ref2":
            refs.append(a[1]); a = a[2:]
        elif a[0] == "--size":
            size = a[1]; a = a[2:]
        elif a[0] == "--model":
            model = a[1]; a = a[2:]
        elif a[0] == "--quality":
            quality = a[1]; a = a[2:]
        else:
            pos.append(a[0]); a = a[1:]
    prompt, out = pos[0], pos[1]
    gen(prompt, out, size, model, refs, quality)
