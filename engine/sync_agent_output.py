#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 Multica 智能体的产出同步回主工作区。

背景（2026-09-07 实测）：
    智能体运行在沙箱用户 codexsandboxonline 下，**OS 级禁止写 E: 盘**（EPERM / WinError 5），
    但它能写自己的 workdir（C: 盘）。所以产出先落在 workdir，由本脚本搬到 E: 盘主工作区。
    这一步是纯搬运，不需要判断，可挂定时任务 —— 这样"智能体生产 → 落盘主工作区"就自动了。

用法：
    python sync_agent_output.py            # 同步（已存在且内容相同的跳过）
    python sync_agent_output.py --dry      # 只看会同步什么，不真动
    python sync_agent_output.py --force    # 强制覆盖已有目录

退出码：
    0 = 正常（含"没有新产出"）；1 = 出错
"""
import filecmp
import os
import shutil
import sys

WORKDIR_ROOT = r"C:\Users\lsb\multica_workspaces_desktop-api.multica.ai\ans-cf898fb70927"
DEST_ROOT = r"E:\WORKBUDDY\Claw\outputs\电商"

# 不属于资料包产出的东西，跳过
SKIP_NAMES = {"__pycache__", ".git", "node_modules"}
SKIP_SUFFIX = (".zip", ".tmp", ".log", ".pyc")


def find_workdirs():
    """返回 [(workdir_path, task_id), ...]"""
    out = []
    if not os.path.isdir(WORKDIR_ROOT):
        return out
    for task in os.listdir(WORKDIR_ROOT):
        if not task.startswith("task-"):
            continue
        wd = os.path.join(WORKDIR_ROOT, task, "workdir")
        if os.path.isdir(wd):
            out.append((wd, task))
    return out


def _same_tree(a, b):
    """粗判两目录是否一致（文件名+大小+一级比对）"""
    try:
        cmp = filecmp.dircmp(a, b)
        if cmp.left_only or cmp.right_only or cmp.funny_files:
            return False
        for f in cmp.common_files:
            if os.path.getsize(os.path.join(a, f)) != os.path.getsize(os.path.join(b, f)):
                return False
        for sub in cmp.common_dirs:
            if not _same_tree(os.path.join(a, sub), os.path.join(b, sub)):
                return False
        return True
    except Exception:
        return False


def main():
    dry = "--dry" in sys.argv
    force = "--force" in sys.argv

    print("=" * 60)
    print("智能体产出同步 | %s  ->  %s" % (WORKDIR_ROOT, DEST_ROOT))
    print("dry=%s force=%s" % (dry, force))
    print("=" * 60)

    wds = find_workdirs()
    if not wds:
        print("未找到任何 workdir，检查路径：%s" % WORKDIR_ROOT)
        return 0

    moved, skipped, failed = [], [], []

    for wd, task in wds:
        for name in sorted(os.listdir(wd)):
            src = os.path.join(wd, name)
            # 坑（实跑才发现）：每个 task 的 workdir 里有 .agent_context 等隐藏内部目录，
            # 同名且数量众多，不跳过会互相覆盖并污染目标目录。
            if name.startswith(".") or name in SKIP_NAMES or name.endswith(SKIP_SUFFIX):
                continue
            if not os.path.isdir(src):
                continue
            # 只同步看起来像资料包的目录（含 md 文件）
            has_md = any(f.endswith(".md") for _, _, fs in os.walk(src) for f in fs)
            if not has_md:
                continue

            dst = os.path.join(DEST_ROOT, name)
            if os.path.isdir(dst):
                if not force and _same_tree(src, dst):
                    skipped.append((name, "内容一致"))
                    continue
                if dry:
                    print("[覆盖] %s（已存在，--force 会覆盖）" % name)
                    continue
                shutil.rmtree(dst)
            if dry:
                total = sum(len(fs) for _, _, fs in os.walk(src))
                print("[新增] %s  <- %s （%d 个文件）" % (name, task, total))
                moved.append(name)
                continue

            try:
                shutil.copytree(src, dst)
                n = sum(len(fs) for _, _, fs in os.walk(dst))
                moved.append(name)
                print("[同步] %s  <- %s （%d 个文件）" % (name, task, n))
            except Exception as e:
                failed.append((name, repr(e)[:160]))
                print("[失败] %s : %s" % (name, repr(e)[:160]))

    print("-" * 60)
    print("新增/覆盖 %d | 跳过 %d | 失败 %d" % (len(moved), len(skipped), len(failed)))
    if moved:
        print("已同步：%s" % ", ".join(moved))
    if skipped:
        print("跳过（已一致）：%s" % ", ".join(n for n, _ in skipped))
    if failed:
        print("失败：%s" % failed)
        return 1
    print("=" * 60)
    return 0


if __name__ == "__main__":
    sys.exit(main())
