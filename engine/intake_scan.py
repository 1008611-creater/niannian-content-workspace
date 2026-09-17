#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
收件箱处理器 —— 把老大丢进来的乱资料变成结构化、可筛选的条目。

设计原则：**不让老大整理**。压缩包不拆、格式不管、重复不管、有没有用不管，
全丢进来，这里自动处理。

用法：
    python intake_scan.py             # 扫描 + 拆包 + 转文本 + 打分 + 出清单
    python intake_scan.py --keep      # 处理完把原文件挪进 _已处理
    python intake_scan.py --min 60    # 只保留 60 分以上的（默认 60）

产出：
    - 收件箱/_已处理/<原名>.md     提取出的纯文本
    - outputs/收件箱清单.csv        全量清单（含得分与判定）
"""
import os
import re
import csv
import sys
import hashlib
import zipfile
import datetime

INBOX = r"E:\WORKBUDDY\Claw\收件箱"
DONE = os.path.join(INBOX, "_已处理")
TRASH = os.path.join(INBOX, "_没价值")
OUT_CSV = r"E:\WORKBUDDY\Claw\outputs\收件箱清单.csv"

SKIP_DIRS = {"_已处理", "_没价值"}
SKIP_FILES = {"怎么用.md"}

# 垃圾/广告信号（闲鱼买来的资料里这类特别多）
JUNK_KW = ["加微信", "扫码", "免费领取", "代理", "招商", "日入", "躺赚", "兼职",
           "刷单", "领取资料", "备注", "私域", "引流", "加盟", "名额有限",
           "限时", "速来", "月入", "副业刚需", "加v", "加V"]
# 有干货的信号
INFO_KW = ["工具", "价格", "渠道", "步骤", "方法", "实测", "坑", "对比", "额度",
           "版本", "政策", "流程", "案例", "数据", "规则", "技巧", "方案",
           "模板", "参数", "接口", "费用", "限制", "条件"]

TEXT_EXT = {".md", ".txt", ".json", ".csv", ".log", ".html", ".htm", ".xml", ".yaml", ".yml"}


def norm(text: str) -> str:
    return re.sub(r"\s+", "", text)


def to_text(path: str) -> str:
    """任意格式 -> 纯文本。优先原生读，其他交给 markitdown。"""
    ext = os.path.splitext(path)[1].lower()
    if ext in TEXT_EXT:
        for enc in ("utf-8", "gbk", "utf-16", "latin-1"):
            try:
                with open(path, encoding=enc) as f:
                    return f.read()
            except (UnicodeDecodeError, UnicodeError):
                continue
        with open(path, "rb") as f:
            return f.read().decode("utf-8", "ignore")
    try:
        from markitdown import MarkItDown
        md = MarkItDown()
        r = md.convert(path)
        return r.text_content or ""
    except Exception as e:
        return "[解析失败: %s] %s" % (type(e).__name__, e)


def score(text: str):
    """价值打分 0-100。返回 (分数, 理由)。"""
    n = len(text)
    if n < 50:
        return 5, "内容太短，多半没料"
    s = 50
    reasons = []
    junk = sum(1 for k in JUNK_KW if k in text)
    info = sum(1 for k in INFO_KW if k in text)
    if junk:
        s -= junk * 12
        reasons.append("广告/引流词 %d 处" % junk)
    if info:
        s += min(info, 10) * 3
        reasons.append("干货信号 %d 处" % info)
    if n > 500:
        s += 10
    if n > 2000:
        s += 10
        reasons.append("内容较长")
    digits = len(re.findall(r"\d", text))
    if n and digits > n * 0.02:
        s += 8
        reasons.append("含具体数字/参数")
    if text.count("\n") > 20:
        s += 5
    s = max(0, min(100, s))
    return s, ("; ".join(reasons) or "无明显信号")


def collect():
    """扫收件箱，顺手把 zip 拆开，返回待处理文件列表。"""
    files = []
    for dirpath, dirnames, filenames in os.walk(INBOX):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fn in filenames:
            if fn in SKIP_FILES or fn.startswith("."):
                continue
            files.append(os.path.join(dirpath, fn))

    expanded = []
    for f in files:
        if f.lower().endswith(".zip"):
            try:
                with zipfile.ZipFile(f) as z:
                    tmp = os.path.join(DONE, "_unzip_" + os.path.basename(f)[:-4])
                    os.makedirs(tmp, exist_ok=True)
                    z.extractall(tmp)
                    for dp, _, fns in os.walk(tmp):
                        for n in fns:
                            expanded.append((os.path.join(dp, n), "来自压缩包 " + os.path.basename(f)))
                continue
            except Exception as e:
                expanded.append((f, "拆包失败: %s" % e))
                continue
        expanded.append((f, ""))
    return expanded


def main():
    keep = "--keep" in sys.argv
    minscore = 60
    if "--min" in sys.argv:
        minscore = int(sys.argv[sys.argv.index("--min") + 1])

    os.makedirs(DONE, exist_ok=True)
    os.makedirs(TRASH, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_CSV), exist_ok=True)

    items = collect()
    print("扫到 %d 个文件，开始提取文本...\n" % len(items))

    seen = {}
    rows = []
    for path, note in items:
        rel = os.path.relpath(path, INBOX)
        text = to_text(path)
        if text.startswith("[解析失败"):
            rows.append([rel, "解析失败", "", 0, "待定", note or text[:60], ""])
            continue
        n = len(text)
        h = hashlib.md5(norm(text).encode("utf-8")).hexdigest()[:12]
        dup = ""
        if h in seen:
            dup = seen[h]
            sc, why = 0, "与 %s 重复" % dup
        else:
            seen[h] = rel
            sc, why = score(text)

        verdict = "要" if sc >= minscore else ("待定" if sc >= 40 else "丢")
        rows.append([rel, "ok", n, sc, verdict, why, dup])

        if verdict != "丢" and not dup:
            safe = re.sub(r'[\\/:*?"<>|]', "_", os.path.basename(path))
            stem = os.path.splitext(safe)[0] or "未命名"
            out = os.path.join(DONE, stem + ".md")
            i = 1
            while os.path.exists(out):
                out = os.path.join(DONE, "%s-%d.md" % (stem, i))
                i += 1
            with open(out, "w", encoding="utf-8") as f:
                f.write("# %s\n\n> 来源：%s  \n> 得分：%d（%s）  \n> 提取时间：%s\n\n---\n\n%s"
                        % (stem, rel, sc, why,
                           datetime.datetime.now().strftime("%Y-%m-%d %H:%M"), text))

        if keep:
            try:
                dst_dir = TRASH if verdict == "丢" else DONE
                dst = os.path.join(dst_dir, os.path.basename(path))
                i = 1
                while os.path.exists(dst):
                    dst = os.path.join(dst_dir, "%s-%d%s" % (
                        os.path.splitext(os.path.basename(path))[0], i,
                        os.path.splitext(path)[1]))
                    i += 1
                os.rename(path, dst)
            except Exception as e:
                print("  [挪动失败] %s: %s" % (rel, e))

    with open(OUT_CSV, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["文件", "状态", "字符数", "得分", "判定", "理由", "重复于"])
        w.writerows(rows)

    want = sum(1 for r in rows if r[4] == "要")
    maybe = sum(1 for r in rows if r[4] == "待定")
    drop = sum(1 for r in rows if r[4] == "丢")
    dupn = sum(1 for r in rows if r[6])
    print("处理完 %d 个：" % len(rows))
    print("  要（>=%d 分） %d" % (minscore, want))
    print("  待定（40-%d） %d" % (minscore - 1, maybe))
    print("  丢（<40）     %d" % drop)
    print("  重复被合并    %d" % dupn)
    print("\n文本已存：%s" % DONE)
    print("清单：%s" % OUT_CSV)


if __name__ == "__main__":
    main()
