# -*- coding: utf-8 -*-
"""金鱼 v3：把规范英文枚举+真实参考图+正式提示词 写进保存的画布（新工作流），
再裸提交 /task/create 让服务端跑保存图谱（media 接线经真实连线保留）。
"""
import sys, json
sys.path.insert(0, "E:/WORKBUDDY/Claw/engine")
import h3easy_v2 as v

NEW_WF = "2096975067191275522"
ENGINE = v.ENGINE

ENUM_MAP = {
    "参考生视频": "reference", "文生视频": "image", "数字人": "digital_human",
    "首帧优先": "first", "尾帧优先": "last",
    "按序号": "index", "按文件名": "filename",
    "1.5K 面积（约2.25MP）": "1.5k", "匹配参考": "match",
    "1K 面积（约1MP）": "1k", "2K 面积（约4MP）": "2k", "原始尺寸": "original",
    "OpenAI 兼容": "openai", "仅通用方案": "none",
}


def load_ui():
    d = json.load(open(f"{ENGINE}/_yuzhu_ui.json", encoding="utf-8"))
    return json.loads(d["data"]["workflowContent"])


def wire_and_fill(wf, images, prompt):
    """images: {35: name1, 36: name2, 18: name3}; 给node7加media_1..3连线并填值"""
    nodes = {n["id"]: n for n in wf["nodes"]}
    links = wf["links"]
    last = wf.get("last_link_id", 0)
    n7 = nodes[7]
    n7["inputs"] = [i for i in n7.get("inputs", []) if not str(i.get("name", "")).startswith("media_")]
    for idx, nid in [(1, 35), (2, 36), (3, 18)]:
        lid = last + idx
        for out in nodes[nid].get("outputs", []):
            if out.get("name") == "IMAGE":
                out["links"] = (out.get("links") or []) + [lid]
        n7["inputs"].append({"name": f"media_{idx}", "type": "*", "shape": 7, "link": lid})
        links.append([lid, nid, 0, 7, len(n7["inputs"]) - 1, "IMAGE"])
    wf["last_link_id"] = last + 3
    # LoadImage 填文件名
    for nid, fname in images.items():
        w = nodes[nid]["widgets_values"]
        w[0] = fname
    # node7 枚举规范化 + 提示词
    wv = n7["widgets_values"]
    for i, val in enumerate(wv):
        if isinstance(val, str) and val in ENUM_MAP:
            wv[i] = ENUM_MAP[val]
    wv[1] = prompt  # 位置1=prompt
    return wf


def save_and_submit(wf):
    content = json.dumps(wf, ensure_ascii=False)
    st, resp = v.req_bearer("/api/workflow/setContent", {"workflowId": NEW_WF, "workflowContent": content})
    print("setContent:", st, resp[:160], flush=True)
    if '"code":0' not in resp:
        return None
    st, resp = v.req_bearer("/task/create", {"workflowId": NEW_WF, "instanceType": "ultra",
                                             "clientId": "wb-h3v3-" + str(int(__import__("time").time()))})
    print("create:", st, resp[:400], flush=True)
    try:
        j = json.loads(resp)
    except Exception:
        return None
    return (j.get("data") or {}).get("taskId") or j.get("taskId") or j.get("promptId")


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "s01"
    import h3easy_shots_v2 as sh
    tag, r1, r2, r3, prompt = sh.shots[which]
    n1, n2, n3 = v.upload(r1), v.upload(r2), v.upload(r3)
    print("uploaded:", n1[:24], n2[:24], n3[:24], flush=True)
    wf = wire_and_fill(load_ui(), {35: n1, 36: n2, 18: n3}, prompt)
    task_id = save_and_submit(wf)
    if task_id:
        json.dump({"tag": tag, "taskId": task_id, "mode": "saved_graph_v3"},
                  open(f"{v.BASE}/sample/last_task.json", "w"))
        print(tag, "taskId =", task_id, flush=True)
        v.poll(task_id, tag)
