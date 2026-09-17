# -*- coding: utf-8 -*-
"""抓 RH api-doc 侧栏，定位目标端点文档 id，再抓各文档的请求体 schema"""
import urllib.request, re, sys, time

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"}
TARGETS = ["kling-v3.0-pro/image-to-video", "hailuo-2.3-fast-pro/image-to-video",
           "wan-2.6/image-to-video", "kling-v2.5-turbo-pro/image-to-video"]


def fetch(url, tries=3):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read().decode("utf-8", "ignore")
        except Exception as e:
            print("retry", i, repr(e)[:80], file=sys.stderr)
            time.sleep(2)
    return ""


h = fetch("https://www.runninghub.cn/runninghub-api-doc-en/api-448184358")
pairs = re.findall(r'href="[^"]*api-(\d+)[^"]*"[^>]*>([^<]{3,120})<', h)
print("nav pairs:", len(pairs))
ids = {}
for i, t in pairs:
    t = t.strip()
    for tg in TARGETS:
        if tg in t:
            ids[tg] = "api-" + i
for k, v in ids.items():
    print(v, k)
# 没匹配到就打印所有含 image-to-video 的标题
if len(ids) < len(TARGETS):
    for i, t in pairs:
        if "image-to-video" in t:
            print("  cand:", "api-" + i, t.strip())
