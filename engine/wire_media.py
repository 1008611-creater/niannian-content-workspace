# -*- coding: utf-8 -*-
"""物化金鱼工作流的 virtual_media_links：给 node7 加真实 media_1..3 输入槽并连线 LoadImage。
映射：media_1<-35(首帧) media_2<-36(人物锚) media_3<-18(场景锚)
"""
import json, sys

SRC = "_yuzhu_ui.json"
DST = "_yuzhu_ui_wired.json"

d = json.load(open(SRC, encoding="utf-8"))
wf = json.loads(d["data"]["workflowContent"])

nodes = {n["id"]: n for n in wf["nodes"]}
node7 = nodes[7]
links = wf["links"]
last_link_id = wf.get("last_link_id", 0)

# 清掉旧的 media 类输入槽（如果有）
node7["inputs"] = [i for i in node7.get("inputs", []) if not str(i.get("name","")).startswith("media")]

# media 映射
mapping = [(1, 35), (2, 36), (3, 18)]
for idx, src_id in mapping:
    link_id = last_link_id + idx
    src = nodes[src_id]
    # LoadImage output slot0 当前无连线，直接占用
    for out in src.get("outputs", []):
        if out.get("name") == "IMAGE":
            out["links"] = (out.get("links") or []) + [link_id]
    node7["inputs"].append({
        "name": f"media_{idx}",
        "type": "*",
        "shape": 7,
        "link": link_id,
    })
    links.append([link_id, src_id, 0, 7, len(node7["inputs"]) - 1, "IMAGE"])
wf["last_link_id"] = last_link_id + len(mapping)

# 保留 virtual_media_links 属性（与 37/38 一致，不再依赖）
new_content = json.dumps(wf, ensure_ascii=False)
out = {"workflowId": d["data"]["id"], "workflowContent": new_content}
json.dump(out, open(DST, "w", encoding="utf-8"), ensure_ascii=False)

# 校验
wf2 = json.loads(new_content)
n7 = {n["id"]: n for n in wf2["nodes"]}[7]
print("node7 inputs:", [i["name"] for i in n7["inputs"]])
print("links tail:", wf2["links"][-3:])
print("saved:", DST, len(new_content), "chars")
