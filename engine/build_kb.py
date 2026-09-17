#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
知识库构建器 —— 把散落各处的存量 md 归集成一个可搜索的静态站。

用法：
    python build_kb.py            # 同步 + 构建
    python build_kb.py --sync     # 只同步，不构建
    python build_kb.py --serve    # 构建后本地起服务预览

幂等：可反复重跑。每次全量重建 docs/，不残留旧文件。
"""
import os
import re
import sys
import shutil
import datetime
import subprocess

KB = r"E:\WORKBUDDY\Claw\knowledge-base"
DOCS = os.path.join(KB, "docs")
PY = r"C:\Users\lsb\.workbuddy\binaries\python\envs\default\Scripts\python.exe"

# (源目录, 目标子目录, 显示名, 是否只取根目录 md)
SOURCES = [
    (r"E:\WORKBUDDY\Claw\SOP", "sop", "SOP 方法论", False),
    (r"E:\WORKBUDDY\Claw\outputs", "outputs", "产出资产", False),
    (r"C:\Users\lsb\.workbuddy\skills", "skills", "技能库", False),
    (r"E:\WORKBUDDY\2026-09-01-17-32-55\.workbuddy\memory", "memory", "决策记忆", False),
    (r"E:\WORKBUDDY\Claw", "overview", "总览", True),
]

SKIP_DIRS = {".git", "node_modules", ".workbuddy", "冷冻区", "recovery-20260831-modified-backup",
             "multica-workspaces", "__pycache__", ".venv", "venv", "assets", "scripts"}
SKIP_PREFIX = (".", "_")


def safe_name(rel_path: str) -> str:
    """把相对路径压平成唯一文件名，避免不同目录同名文件互相覆盖。"""
    parts = [p for p in rel_path.replace("\\", "/").split("/") if p]
    stem = os.path.splitext(parts[-1])[0]
    if len(parts) == 1:
        return stem + ".md"
    prefix = "--".join(parts[:-1])
    return "%s--%s.md" % (prefix, stem)


def clean_text(raw: str) -> str:
    """去掉 markdown 里的 YAML frontmatter（skill 文件有，MkDocs 会误判）。"""
    if raw.startswith("---"):
        m = re.match(r"^---\r?\n.*?\r?\n---\r?\n", raw, re.S)
        if m:
            raw = raw[m.end():]
    return raw


def sync():
    if os.path.isdir(DOCS):
        shutil.rmtree(DOCS)
    os.makedirs(DOCS, exist_ok=True)

    stats = []
    for src, dst, label, root_only in SOURCES:
        if not os.path.isdir(src):
            print("  [跳过] 源目录不存在: %s" % src)
            continue
        outdir = os.path.join(DOCS, dst)
        os.makedirs(outdir, exist_ok=True)
        count = 0

        # 技能库特殊处理：每个子目录里的 SKILL.md -> 子目录名.md
        if dst == "skills":
            for name in sorted(os.listdir(src)):
                p = os.path.join(src, name, "SKILL.md")
                if os.path.isfile(p):
                    with open(p, encoding="utf-8", errors="ignore") as f:
                        body = clean_text(f.read())
                    with open(os.path.join(outdir, name + ".md"), "w", encoding="utf-8") as f:
                        f.write("# 技能：%s\n\n> 源：%s\n\n%s" % (name, p.replace("\\", "/"), body))
                    count += 1
            stats.append((label, dst, count))
            print("  %-10s %4d 份" % (label, count))
            continue

        for dirpath, dirnames, filenames in os.walk(src):
            dirnames[:] = [d for d in dirnames
                           if d not in SKIP_DIRS and not d.startswith(SKIP_PREFIX)]
            if root_only and os.path.abspath(dirpath) != os.path.abspath(src):
                dirnames[:] = []
                continue
            for fn in filenames:
                if not fn.lower().endswith(".md"):
                    continue
                if fn.lower() == "readme.md":
                    continue
                full = os.path.join(dirpath, fn)
                rel = os.path.relpath(full, src)
                target = os.path.join(outdir, safe_name(rel))
                try:
                    with open(full, encoding="utf-8", errors="ignore") as f:
                        body = clean_text(f.read())
                    if not body.strip():
                        continue
                    with open(target, "w", encoding="utf-8") as f:
                        f.write(body)
                    count += 1
                except Exception as e:
                    print("  [失败] %s: %s" % (full, e))
        stats.append((label, dst, count))
        print("  %-10s %4d 份" % (label, count))

    write_section_indexes()
    write_index(stats)
    return stats


SECTION_TITLE = {
    "sop": "SOP 方法论",
    "outputs": "产出资产",
    "skills": "技能库",
    "memory": "决策记忆",
    "overview": "总览",
}


def write_section_indexes():
    """每个分区目录补一个 index.md，否则 /kb/sop/ 会 403（目录无索引页）。"""
    for d in sorted(os.listdir(DOCS)):
        p = os.path.join(DOCS, d)
        if not os.path.isdir(p):
            continue
        files = sorted([f for f in os.listdir(p) if f.endswith(".md") and f != "index.md"])
        if not files:
            continue
        title = SECTION_TITLE.get(d, d)
        lines = ["# %s" % title, "", "共 **%d** 份文档。" % len(files), "", "## 全部文档", ""]
        for f in files:
            stem = f[:-3]
            show = stem.replace("--", " / ")
            lines.append("- [%s](%s/)" % (show, stem))
        with open(os.path.join(p, "index.md"), "w", encoding="utf-8") as fp:
            fp.write("\n".join(lines))


def write_index(stats):
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    total = sum(n for _, _, n in stats)
    lines = [
        "# 老大知识库",
        "",
        "> 自动归集，共 **%d** 份文档 · 更新于 %s" % (total, now),
        "",
        "## 这里面有什么",
        "",
        "| 分区 | 内容 | 份数 |",
        "| --- | --- | --- |",
    ]
    desc = {
        "sop": "18+ 条业务线的标准作业流程、决策卡、落地计划",
        "outputs": "已产出的资料包、方案、报告、交付文档",
        "skills": "97 个可复用技能的完整定义",
        "memory": "长期项目记忆与每日决策日志",
        "overview": "上手包、想法收集箱、总纲类文档",
    }
    for label, dst, n in stats:
        lines.append("| [%s](%s/) | %s | %d |" % (label, dst, desc.get(dst, ""), n))
    lines += [
        "",
        "## 怎么用",
        "",
        "- **搜**：左上角搜索框，支持中文，输入关键词直接跳到原文",
        "- **看**：左侧目录按分区浏览，手机上点左上角菜单",
        "- **找 SOP**：`SOP 方法论` 分区按编号排，00 是总控",
        "",
        "## 它怎么来的",
        "",
        "由 `engine/build_kb.py` 自动从四个源目录归集构建，**可反复重跑**。",
        "新增/修改 md 后重跑一次即可，不需要手工整理。",
        "",
        "> 收集是资产，检索是变现。资产先建起来——自己能查到、用上、看到。",
    ]
    with open(os.path.join(DOCS, "index.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def build():
    r = subprocess.run([PY, "-m", "mkdocs", "build", "-d", os.path.join(KB, "site")],
                       cwd=KB, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    tail = (r.stdout or "") + (r.stderr or "")
    if r.returncode != 0:
        print("[构建失败]")
        print(tail[-2500:])
        return False
    warns = [l for l in tail.splitlines() if "WARNING" in l]
    print("[构建成功] 警告 %d 条" % len(warns))
    for w in warns[:8]:
        print("  " + w[:160])
    return True


if __name__ == "__main__":
    args = sys.argv[1:]
    print("== 同步存量 ==")
    stats = sync()
    total = sum(n for _, _, n in stats)
    print("合计 %d 份\n" % total)
    if "--sync" in args:
        sys.exit(0)
    print("== 构建站点 ==")
    ok = build()
    if ok and "--serve" in args:
        subprocess.run([PY, "-m", "mkdocs", "serve", "-a", "127.0.0.1:8911"], cwd=KB)
    sys.exit(0 if ok else 1)
