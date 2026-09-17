# -*- coding: utf-8 -*-
"""解析 RunningHub post 页 __NUXT_DATA__（devalue 格式），抽出工作流详情。
用法: python rh_post_parse.py <post_id> [<post_id> ...]
输出: JSON 列表（name/publishTime/pv/useCount/likeCount/collectCount/downloadCount/desc/tags/owner）
"""
import re, json, sys, urllib.request

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"

KEYS = ("name", "nameEn", "publishTime", "pv", "useCount", "likeCount",
        "collectCount", "downloadCount", "desc", "labels", "workflowState", "webappState")


def fetch(post_id):
    req = urllib.request.Request(f"https://www.runninghub.cn/post/{post_id}",
                                 headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "ignore")


def devalue_parse(arr, idx, depth=0):
    """RH/Nuxt 变体 devalue：数字值 = 引用下标；字符串/None/bool = 字面量；
    列表/字典递归解析；[\"Type\", idx] 为包装类型。"""
    if depth > 40:
        return None
    if not isinstance(idx, int):
        return idx                      # 字面量（字符串等）
    if idx < 0 or idx >= len(arr):
        return None
    v = arr[idx]
    if isinstance(v, str) or v is None or isinstance(v, bool):
        return v
    if isinstance(v, list):
        if len(v) == 2 and isinstance(v[0], str) and v[0] in (
                "ShallowReactive", "ShallowRef", "Ref", "Map", "Set", "Date", "RegExp"):
            return devalue_parse(arr, v[1], depth + 1)
        return [devalue_parse(arr, i, depth + 1) for i in v]
    if isinstance(v, dict):
        return {k: devalue_parse(arr, i, depth + 1) for k, i in v.items()}
    return v


def pick(rec, depth=0, out=None):
    """递归找含目标键的最大子对象"""
    if depth > 25:
        return out
    if isinstance(rec, dict):
        hit = {k: rec[k] for k in KEYS if k in rec and rec[k] not in (None, "")}
        if "likeCount" in hit or "useCount" in hit or "publishTime" in hit:
            if out is None or len(hit) > len(out):
                out = hit
        for v in rec.values():
            out = pick(v, depth + 1, out)
    elif isinstance(rec, list):
        for v in rec:
            out = pick(v, depth + 1, out)
    return out


def main():
    results = []
    for pid in sys.argv[1:]:
        try:
            h = fetch(pid)
            m = re.search(r'<script[^>]*id="__NUXT_DATA__"[^>]*>(.*?)</script>', h, re.S)
            if not m:
                results.append({"id": pid, "error": "no NUXT_DATA"})
                continue
            arr = json.loads(m.group(1))
            root = devalue_parse(arr, 0)
            info = pick(root) or {}
            info["id"] = pid
            results.append(info)
        except Exception as e:
            results.append({"id": pid, "error": repr(e)})
    print(json.dumps(results, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
