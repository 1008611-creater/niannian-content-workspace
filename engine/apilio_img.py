# apilio.ai 生图客户端（gpt-image-2 等）
# 用法:
#   文生图:  python apilio_img.py "prompt" out.png [size] [model]
#   图生图:  python apilio_img.py "prompt" out.png [size] [model] --ref 参考图.jpg
# 坑: 必须带浏览器 UA，否则 WAF 返回 403（Python-urllib 默认 UA 被拦）
import urllib.request, urllib.error, urllib.parse, json, base64, sys, os, time, mimetypes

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


def _req(url, data=None, headers=None, timeout=300):
    h = {"Authorization": "Bearer " + KEY, "User-Agent": UA}
    h.update(headers or {})
    req = urllib.request.Request(url, data=data, method="POST" if data else "GET", headers=h)
    with OPENER.open(req, timeout=timeout) as r:
        return r.read()


def gen(prompt, out, size="1024x1024", model="gpt-image-2", ref=None, quality=None):
    body = {"model": model, "prompt": prompt, "size": size, "n": 1}
    if quality:
        body["quality"] = quality
    if ref:
        # 图生图：本地文件转 data URI（该渠道实测 generations 支持 image 参数）
        mt = mimetypes.guess_type(ref)[0] or "image/jpeg"
        b64 = base64.b64encode(open(ref, "rb").read()).decode()
        body["image"] = f"data:{mt};base64,{b64}"
    t0 = time.time()
    raw = _req(BASE + "/images/generations", json.dumps(body).encode(),
               {"Content-Type": "application/json"})
    dt = time.time() - t0
    d = json.loads(raw)
    it = (d.get("data") or [{}])[0]
    if it.get("b64_json"):
        data = base64.b64decode(it["b64_json"])
    elif it.get("url"):
        data = _req(it["url"], timeout=180)
    else:
        raise SystemExit("无图片返回: " + raw.decode()[:400])
    open(out, "wb").write(data)
    print(f"OK saved={out} bytes={len(data)} {dt:.1f}s model={model} ref={'yes' if ref else 'no'}")
    return out


if __name__ == "__main__":
    a = [x for x in sys.argv[1:]]
    ref = None
    if "--ref" in a:
        i = a.index("--ref")
        ref = a[i + 1]
        a = a[:i] + a[i + 2:]
    prompt, out = a[0], a[1]
    size = a[2] if len(a) > 2 else "1024x1024"
    model = a[3] if len(a) > 3 else "gpt-image-2"
    gen(prompt, out, size, model, ref)
