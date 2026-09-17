# -*- coding: utf-8 -*-
"""抓三个候选端点的请求体示例"""
import urllib.request, re, time, sys

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"}


def fetch(url, tries=3):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read().decode("utf-8", "ignore")
        except Exception:
            time.sleep(2)
    return ""


for name, aid in [("kling-v3.0-pro", "448184352"), ("hailuo-2.3-fast-pro", "448184364"), ("wan-2.6", "448184393")]:
    h = fetch(f"https://www.runninghub.cn/runninghub-api-doc-en/api-{aid}")
    cs = re.findall(r"--data\s+'(\{.*?\})'", h, re.S)
    if not cs:
        cs = re.findall(r'--data\s+"(\{.*?\})"', h, re.S)
    print("=====", name, "samples:", len(cs))
    if cs:
        print(cs[0][:700])
    else:
        # 找 JSON 代码块
        blocks = re.findall(r"\{[^{}]*firstFrame[^{}]*\}", h, re.S) or re.findall(r"\{[^{}]*prompt[^{}]*\}", h, re.S)
        for b in blocks[:2]:
            print(b[:700])
    sys.stdout.flush()
    time.sleep(1)
