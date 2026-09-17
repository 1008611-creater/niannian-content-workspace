# -*- coding: utf-8 -*-
"""抓 api-detail 页（带重试）并提取节点信息"""
import urllib.request, re, html, sys, time

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"}
URL = "https://www.runninghub.cn/call-api/api-detail/2087545206135672833?apiType=5"


def fetch(url, tries=6):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read().decode("utf-8", "ignore")
        except Exception as e:
            print("retry", i, repr(e)[:90], file=sys.stderr)
            time.sleep(3)
    return ""


h = fetch(URL)
print("len", len(h))
open("_yuzhu_api.html", "w", encoding="utf-8").write(h)
t = html.unescape(re.sub("<[^>]+>", "", h))
# 找关键字段
for kw in ["nodeInfoList", "fieldName", "LoadImage", "aspect_ratio", "prompt", "apiType", "apiKey", "displayKbName"]:
    idx = t.find(kw)
    print(kw, "@", idx)
    if idx > 0:
        print("   ", t[idx:idx + 500].replace("\n", " ")[:500])
