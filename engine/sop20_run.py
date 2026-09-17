#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SOP-20 虚拟资料电商 · 一键建包 runner

用途：给一个新选题，自动生成可直接填充的资料包骨架 + 评分表 + 台账。
这就是「稳定产出」的载体 —— 每来一个选题跑一次，骨架自动出来，不用重新想结构。

用法：
    python sop20_run.py <品类代号> <选题名>
例：
    python sop20_run.py AIZHUANHUI "AI短剧转绘入门包"

产出目录：E:/WORKBUDDY/Claw/outputs/电商/<品类代号>-v1/
"""
import os
import sys
import csv
from datetime import datetime

ROOT = r"E:\WORKBUDDY\Claw\outputs\电商"
DATE = datetime.now().strftime("%Y-%m-%d")
STAMP = datetime.now().strftime("%Y%m%d")

DISCLAIMER = """免责声明（固定模板，不得改措辞）

1. 本资料为经验整理与方法论分享，不构成任何专业建议。
2. 不承诺、不保证任何收益或具体结果，效果因人而异。
3. 本资料版权归作者所有，仅限购买者本人使用，禁止二次分发、转售、公开传播。
4. 虚拟商品一经交付，非资料本身重大缺陷不支持退款；若文件无法打开或内容严重缺失，
   可在收货后 7 日内凭订单号申请补发或退款。
5. 资料中涉及的第三方名称、截图、链接仅作说明用途，不主张任何权利。
"""

UPDATE_PROMISE = """更新承诺

- 更新频率：季度修订（重大政策或平台规则变化时临时加更）
- 反馈渠道：见商品详情页联系方式
- 历史版本：v1（{date} 首发）
- 获取更新：凭原订单号在兑换页重新下载，无需二次付费
""".format(date=DATE)

SCORECARD = """# 选品评分卡 · {topic}

> 品类代号：{code}　｜　评分日期：{date}　｜　评审人：______
> **立项线：加权总分 ≥ 70 分**（60-69 入观察池并标注短板，<60 直接淘汰）
> 计分公式：加权分 = 分值(1-5) × 权重 × 20

| 维度 | 权重 | 分值口径（1-5 分） | 得分 | 加权分 |
|---|---|---|---|---|
| 需求频次 | 30% | 1=年搜<1k；2=1k-5k；3=5k-2w；4=2w-10w；5=>10w | ____ | ____ |
| 自有证据强度 | 25% | 1=纯转述；2=截图<3张；3=截图3-9张+过程记录；4=原创数据/对比实验；5=可验证成果+第三方背书 | ____ | ____ |
| 竞品密度 | 20% | 1=头部垄断且价低；2=同质>20款；3=同质10-20款；4=同质3-9款；5=<3款或明显差异化 | ____ | ____ |
| 合规风险 | 15% | 1=涉资质/医疗/金融；2=版权模糊；3=擦边热词；4=通用知识但需免责声明；5=纯自创/公版 | ____ | ____ |
| 制作耗时 | 10% | 1=>40h；2=20-40h；3=10-20h；4=4-10h；5=<4h（含迭代） | ____ | ____ |
| **合计** | **100%** | | | **____** |

## 判定

- [ ] 总分 ≥ 70 → 立项，进入打包环节
- [ ] 总分 60-69 → 观察池，短板：____________
- [ ] 总分 < 60 → 淘汰，原因：____________

评审人签名 / 时间戳：____________
"""

CHECKLIST = """# 上架前验收检查清单 · {topic}

> 品类代号：{code}　｜　检查日期：{date}

## A. 内容完整性
- [ ] 六件套齐全（封面 / 痛点 / 核心清单 / 赠品 / 更新承诺 / 免责声明）
- [ ] 核心清单 ≥10 页或等效信息密度
- [ ] 图片单张 ≤2MB，PDF 可正常打开

## B. 脱敏与合规（跑 desensitize-check.sh 并贴结果）
- [ ] 手机号 / 身份证 / 银行卡 / 微信号 / 收款信息 全部清零
- [ ] PDF 已提取文本后检索（不能只查 md）
- [ ] 敏感词词库比对通过
- [ ] 类目准入截图已存 compliance/，文件名含日期

## C. 可交付性
- [ ] 卡密批次已建（≥20 张）或已确认降级发货方式
- [ ] 网盘链接有效、权限为「有链接可查看」
- [ ] 兑换页可正常领取（自测一遍）

## D. 存证
- [ ] 本清单已勾选完毕并归档
- [ ] 台账 CSV 已新增首行记录

验收结论：______　｜　验收人：______　｜　日期：______
"""

COVER = """# {topic}

> 版本：v1　｜　发布日期：{date}　｜　品类代号：{code}

## 这份资料解决什么

（一句话价值主张，20 字内，写给具体的人看）

## 适合谁

- （人群 A 的具体处境）
- （人群 B 的具体处境）

## 不适合谁

- （明确写出，降低退款率）

## 你会拿到什么

1. （交付物 1 + 具体页数/条数）
2. （交付物 2）
3. （赠品）

（封面页 1 页，导出 PDF 后替换本文件）
"""

PAIN = """# 痛点共鸣 · {topic}

> 篇幅基准：300-500 字，3 个真实场景 + 情绪钩子，**禁止夸大承诺**

## 场景一

（什么时候会遇到？当时你在做什么？）

## 场景二

## 场景三

## 为什么会卡在这

（一句点破根因，不卖关子）
"""

MAIN = """# 核心清单 · {topic}

> 篇幅基准：≥10 页或等效信息密度；结构化编号；每条可独立执行

## 00 · 开始之前

- 需要准备：______
- 预计耗时：______
- 前置条件：______

## 01 · 第一步

（做什么 + 为什么 + 做完什么样）

## 02 · 第二步

## 03 · 第三步

## 附 · 速查卡

（关键步骤可视化，单图 ≤2MB）
"""

GIFT = """# 赠品 · {topic}

> 要求：与主题强相关、独立可用、注明「仅限本包用户」

- 赠品名称：______
- 为什么配它：______
"""

DESENSITIZE_SH = """#!/bin/bash
# 脱敏自检 · {code}
# 用法：在本资料包根目录执行 bash desensitize-check.sh
# 无匹配 = 通过；有匹配 = 逐条处理后再跑一次
PATTERN="(手机号|身份证|银行卡|微信号?|支付宝|收款|转账|私信|加我|VX|WX)"
echo "=== 文本类检索 ==="
grep -rniE "$PATTERN" --include="*.md" --include="*.txt" --exclude="上架前验收检查清单.md" . && echo "!! 发现命中，请处理" || echo "OK 文本类未发现敏感信息"
echo ""
echo "=== PDF 提醒 ==="
PDFS=$(find . -name "*.pdf" 2>/dev/null)
if [ -n "$PDFS" ]; then
  echo "检测到 PDF，必须先提取文本再检索（不能只查 md）："
  echo "$PDFS"
  echo "提取命令：pdftotext <file>.pdf <file>.txt  然后重跑本脚本"
else
  echo "无 PDF"
fi
"""

LEDGER_HEADER = ["日期", "品类代号", "品名", "渠道", "UV", "成交数", "退款数", "退款原因", "备注"]


def build(code, topic):
    base = os.path.join(ROOT, f"{code}-v1")
    dirs = [
        base,
        os.path.join(base, "02-核心清单"),
        os.path.join(base, "03-赠品"),
    ]
    for d in dirs:
        os.makedirs(d, exist_ok=True)

    files = {
        os.path.join(base, "00-封面.md"): COVER.format(topic=topic, date=DATE, code=code),
        os.path.join(base, "01-痛点共鸣.md"): PAIN.format(topic=topic),
        os.path.join(base, "02-核心清单", "主文档.md"): MAIN.format(topic=topic),
        os.path.join(base, "03-赠品", "README.md"): GIFT.format(topic=topic),
        os.path.join(base, "04-更新承诺.txt"): UPDATE_PROMISE,
        os.path.join(base, "05-免责声明.txt"): DISCLAIMER,
        os.path.join(base, "选品评分卡.md"): SCORECARD.format(topic=topic, code=code, date=DATE),
        os.path.join(base, "上架前验收检查清单.md"): CHECKLIST.format(topic=topic, code=code, date=DATE),
        os.path.join(base, "desensitize-check.sh"): DESENSITIZE_SH.format(code=code),
    }
    for path, content in files.items():
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)

    ledger = os.path.join(base, "台账.csv")
    if not os.path.exists(ledger):
        with open(ledger, "w", encoding="utf-8-sig", newline="") as f:
            csv.writer(f).writerow(LEDGER_HEADER)
            csv.writer(f).writerow([DATE, code, topic, "", "", "", "", "", "建包初始化"])

    return base, sorted(files.keys()) + [ledger]


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("用法: python sop20_run.py <品类代号> <选题名>")
        sys.exit(1)
    code = sys.argv[1]
    topic = sys.argv[2]
    base, made = build(code, topic)
    print("BUILD OK")
    print("目录:", base)
    for p in made:
        print("  -", os.path.relpath(p, base))
