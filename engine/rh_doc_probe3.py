# -*- coding: utf-8 -*-
"""抓三个端点文档并解析请求字段（带重试，落盘后再解析）"""
import urllib.request, re, time, json

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"}
DOCS = {"kling": ("448184352", "kling-v3.0-pro"), "hailuo": ("448184364", "hailuo-2.3-fast-pro"), "wan": ("448184393", "wan-2.6")}


def fetch(url, tries=5):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except Exception as e:
            print("retry", i, repr(e)[:60])
            time.sleep(3)
    return b""


for tag, (aid, name) in DOCS.items():
    raw = fetch(f"https://www.runninghub.cn/runninghub-api-doc-en/api-{aid}")
    open(f"_rhdoc_{tag}.html", "wb").write(raw)
    h = raw.decode("utf-8", "ignore")
    # 字段名：JSON 键（转义形式 \"key\":）与表格参数名都试
    keys = set(re.findall(r'\\"(\w+)\\"\s*:', h))
    # 表格参数: <td>prompt</td> 形式不好抓；再抓 'Body Params' 区里 dt/code
    codes = set(re.findall(r'<code[^>]*>(\w+)</code>', h))
    print("=====", tag, name)
    print("json keys:", sorted(keys))
    print("code tags:", sorted(c for c in codes if len(c) > 3)[:30])
    time.sleep(1)
