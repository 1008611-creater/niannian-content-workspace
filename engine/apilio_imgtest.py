import urllib.request, json, base64, sys, os, time

KEY = os.environ.get("APILIO_API_KEY", "").strip()
if not KEY:
    raise SystemExit(
        "Missing APILIO_API_KEY environment variable. "
        "Set it before running, e.g. PowerShell: $env:APILIO_API_KEY=your-key. "
        "Red line: never commit keys into source or the workspace."
    )
BASE = "https://api.apilio.ai/v1"
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))  # 本机代理会劫持，强制不走代理


def gen(model, prompt, size="1024x1024", out=None):
    body = {"model": model, "prompt": prompt, "size": size, "n": 1}
    req = urllib.request.Request(
        BASE + "/images/generations",
        data=json.dumps(body).encode(),
        method="POST",
        headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"},
    )
    t0 = time.time()
    try:
        with OPENER.open(req, timeout=240) as r:
            raw = r.read().decode()
    except urllib.error.HTTPError as e:
        return False, f"HTTP {e.code}: {e.read().decode()[:300]}"
    except Exception as e:
        return False, repr(e)[:300]
    dt = time.time() - t0
    try:
        d = json.loads(raw)
    except Exception:
        return False, "非 JSON: " + raw[:300]
    items = d.get("data") or []
    if not items:
        return False, "无 data 字段: " + raw[:300]
    it = items[0]
    if it.get("b64_json"):
        data = base64.b64decode(it["b64_json"])
    elif it.get("url"):
        data = OPENER.open(it["url"], timeout=120).read()
    else:
        return False, "无图片字段: " + json.dumps(it)[:300]
    if out:
        open(out, "wb").write(data)
    return True, f"{len(data)}B  {dt:.1f}s  -> {out}"


if __name__ == "__main__":
    model = sys.argv[1] if len(sys.argv) > 1 else "gpt-image-2"
    out = sys.argv[2] if len(sys.argv) > 2 else "test_out.png"
    ok, msg = gen(model, "a single red apple on a white table, studio lighting, product photo", "1024x1024", out)
    print(("OK  " if ok else "FAIL") + f" [{model}] {msg}")
