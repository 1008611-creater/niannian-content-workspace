#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SOP-20 发货闭环 runner（可重复执行 / 幂等）
用法：
    python sop20_fulfill.py <goods_id> [建卡密数量] [买家标识]
示例：
    python sop20_fulfill.py info-gap-30 3 test-buyer-001

动作链（对应 SOP-20「上架→成交→自动发货→存证」）：
    1. GET  /health          探活
    2. GET  /goods           校验商品存在
    3. POST /batch           建卡密批次（可重复，批次号带时间戳）
    4. POST /pay/notify      模拟支付回调（占一张卡密 → issued）
    5. POST /redeem          买家兑换（issued → redeemed，返回交付内容）
    6. 写台账 CSV + 存证 JSON

设计约束：
    - 幂等：request_id 固定则 /redeem 只生效一次
    - 不删除任何历史数据，只追加
    - 本地服务（127.0.0.1:8910），不花钱、不碰线上
"""
import csv
import json
import os
import sys
import time
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8910"
LEDGER_DIR = r"E:\WORKBUDDY\Claw\outputs\电商\_台账"
EVIDENCE_DIR = r"E:\WORKBUDDY\Claw\outputs\电商\_存证"

# 本机代理会劫持 127.0.0.1，必须显式绕过
os.environ["no_proxy"] = "*"
for k in ("http_proxy", "HTTP_PROXY", "https_proxy", "HTTPS_PROXY", "all_proxy", "ALL_PROXY"):
    os.environ.pop(k, None)


def _req(method, path, payload=None, timeout=20):
    url = BASE + path
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(
        url, data=data, method=method,
        headers={"User-Agent": "sop20-fulfill/1.0", "content-type": "application/json"},
    )
    try:
        r = urllib.request.urlopen(req, timeout=timeout)
        return r.status, json.loads(r.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as e:
        return e.code, {"_err": e.read().decode("utf-8", "replace")[:400]}
    except Exception as e:
        return 0, {"_err": repr(e)[:400]}


def main():
    goods_id = sys.argv[1] if len(sys.argv) > 1 else "info-gap-30"
    count = int(sys.argv[2]) if len(sys.argv) > 2 else 3
    buyer = sys.argv[3] if len(sys.argv) > 3 else "test-buyer"

    print("=" * 60)
    print("SOP-20 发货闭环 runner | goods=%s count=%d buyer=%s" % (goods_id, count, buyer))
    print("=" * 60)

    # 1. 探活
    st, h = _req("GET", "/health")
    print("[1/6] /health -> %s %s" % (st, h))
    if st != 200 or not h.get("ok"):
        print("!! 服务未就绪，先启动：cd E:/codex/niannianai/goods-delivery && "
              "<python> -m uvicorn app:app --host 127.0.0.1 --port 8910")
        return 1

    # 2. 校验商品（含交付文件真实性 = 上架前硬校验）
    st, goods = _req("GET", "/goods")
    items = (goods or {}).get("items", []) if isinstance(goods, dict) else []
    by_id = {g.get("goods_id"): g for g in items}
    print("[2/6] /goods -> %s 现有商品: %s" % (st, list(by_id.keys())))
    if by_id and goods_id not in by_id:
        print("!! 商品 %s 不存在，可用：%s" % (goods_id, list(by_id.keys())))
        return 1
    g = by_id.get(goods_id)
    if g:
        ok = g.get("files_ok")
        missing = g.get("files_missing") or []
        print("      交付文件校验: files_ok=%s 缺失=%s" % (ok, missing or "无"))
        if ok is False:
            print("!! 交付文件缺失，禁止上架发货：%s" % missing)
            return 1

    # 3. 建卡密批次
    batch_id = "b%s" % int(time.time())
    st, b = _req("POST", "/batch", {"goods_id": goods_id, "count": count, "batch_id": batch_id})
    print("[3/6] /batch -> %s batch=%s 建卡 %s 张" % (st, b.get("batch_id"), b.get("count")))
    if st != 200:
        print("!! 建批次失败：%s" % b)
        return 1

    # 4. 模拟支付回调
    order_no = "LDXP%s" % int(time.time())
    st, p = _req("POST", "/pay/notify", {
        "order_no": order_no, "goods_id": goods_id, "amount": 19.9,
    })
    print("[4/6] /pay/notify -> %s order=%s %s" % (st, order_no, p.get("message") or p.get("_err")))
    if st != 200:
        print("!! 支付回调失败（多半是无库存）：%s" % p)
        return 1
    code = p.get("code")

    # 5. 买家兑换（幂等 request_id）
    request_id = "rdm_%s_%s" % (goods_id, order_no)
    st, r = _req("POST", "/redeem", {"code": code, "buyer": buyer, "request_id": request_id})
    print("[5/6] /redeem -> %s 交付=%s 幂等=%s" % (
        st, str(r.get("delivery"))[:60], r.get("idempotent")))
    if st != 200:
        print("!! 兑换失败：%s" % r)
        return 1

    # 6. 台账 + 存证
    os.makedirs(LEDGER_DIR, exist_ok=True)
    os.makedirs(EVIDENCE_DIR, exist_ok=True)
    ts = time.strftime("%Y-%m-%d %H:%M:%S")

    ledger = os.path.join(LEDGER_DIR, "成交台账.csv")
    new = not os.path.exists(ledger)
    with open(ledger, "a", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        if new:
            w.writerow(["时间", "商品ID", "批次号", "订单号", "卡密前6位",
                        "买家", "金额", "兑换ID", "幂等", "交付内容"])
        w.writerow([ts, goods_id, batch_id, order_no, code[:6], buyer, 19.9,
                    r.get("redemption_id"), r.get("idempotent"),
                    json.dumps(r.get("delivery"), ensure_ascii=False)[:200]])
    print("[6/6] 台账已追加 -> %s" % ledger)

    ev = os.path.join(EVIDENCE_DIR, "%s.json" % order_no)
    with open(ev, "w", encoding="utf-8") as f:
        json.dump({"ts": ts, "batch": b, "pay": {"order_no": order_no, "code": code},
                   "redeem": r, "buyer": buyer}, f, ensure_ascii=False, indent=2)
    print("      存证已写 -> %s" % ev)

    print("-" * 60)
    print("闭环跑通：建卡 %s 张 → 支付 1 笔 → 兑换成功 → 台账+存证归档" % count)
    print("=" * 60)
    return 0


if __name__ == "__main__":
    sys.exit(main())
