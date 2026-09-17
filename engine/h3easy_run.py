# -*- coding: utf-8 -*-
"""YZ金鱼-MinimaxH3 极简版多合一工作流 提交器（镜2验证）
图1=分镜首帧（主画面/首帧） 图2=人物身份锚 图3=场景锚

⚠️⚠️ 2026-09-07 重大缺陷（已实证）：此模板的 API 版图谱里三张 LoadImage(35/36/18)
是孤儿节点（无任何下游连线），node 7 MiniMaxH3Easy 的 Media 端口(media_1..15)在
API 图谱中不存在（提交 media_type_1 报 803 field_not_found_in_node_inputs）。
→ 经此脚本提交的任何任务都是**纯文生视频，参考图全部无效**！
带参考图请改用 minimaxh3skill 的 multi-image 通道（workflow 2084117309760823297，
节点 4/19/20=参考图、7=prompt），或等金鱼模板在画布重新接线后发布新 API。
"""
import sys, json, time, os, urllib.request, urllib.parse
sys.path.insert(0, "E:/WORKBUDDY/Claw/engine")
import seedance_i2v as s

WF = "/openapi/v2/run/workflow/2087545206135672833"
BASE = "E:/WORKBUDDY/Claw/outputs/tuanpet-replica"
OUTDIR = f"{BASE}/sample/shots"


def upload(p):
    """上传本地文件 → RH fileName"""
    boundary = "----h3" + str(int(time.time() * 1000))
    fname = os.path.basename(p)
    with open(p, "rb") as f:
        data = f.read()
    body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; "
            f"filename=\"{fname}\"\r\nContent-Type: image/jpeg\r\n\r\n").encode() + \
           data + f"\r\n--{boundary}--\r\n".encode()
    r = urllib.request.Request("https://www.runninghub.cn/openapi/v2/media/upload/binary",
                               data=body, method="POST",
                               headers={"Authorization": "Bearer " + s.key(),
                                        "Content-Type": f"multipart/form-data; boundary={boundary}"})
    with urllib.request.urlopen(r, timeout=120) as resp:
        j = json.loads(resp.read().decode())
    if j.get("code") != 0:
        raise SystemExit(f"上传失败 {p}: {str(j)[:200]}")
    return j["data"]["fileName"]


def run_shot(tag, ref1, ref2, ref3, prompt, seconds="5"):
    n1, n2, n3 = upload(ref1), upload(ref2), upload(ref3)
    print("uploaded:", n1[:20], n2[:20], n3[:20], flush=True)
    nodes = [
        {"nodeId": "35", "fieldName": "image", "fieldValue": n1},
        {"nodeId": "36", "fieldName": "image", "fieldValue": n2},
        {"nodeId": "18", "fieldName": "image", "fieldValue": n3},
        {"nodeId": "7", "fieldName": "prompt", "fieldValue": prompt},
        {"nodeId": "7", "fieldName": "aspect_ratio", "fieldValue": "9:16"},
        {"nodeId": "7", "fieldName": "width", "fieldValue": "768"},
        {"nodeId": "7", "fieldName": "height", "fieldValue": "1344"},
        {"nodeId": "7", "fieldName": "seconds", "fieldValue": seconds},
        {"nodeId": "7", "fieldName": "keyframe_role", "fieldValue": "first"},
        {"nodeId": "7", "fieldName": "ref_image_size", "fieldValue": "1.5k"},
        {"nodeId": "7", "fieldName": "reference_mention_mode", "fieldValue": "index"},
        {"nodeId": "7", "fieldName": "mode", "fieldValue": "reference"},
        {"nodeId": "7", "fieldName": "prompt_optimizer_scene_guide", "fieldValue": "none"},
        {"nodeId": "7", "fieldName": "prompt_optimizer_api_format", "fieldValue": "openai"},
    ]
    st, resp = s.req(WF, {"nodeInfoList": nodes, "instanceType": "ultra"})
    print(tag, "submit", st, resp[:300], flush=True)
    if st != 200:
        return None
    j = json.loads(resp)
    task_id = j.get("taskId") or (j.get("data") or {}).get("taskId")
    if not task_id:
        return None
    json.dump({"tag": tag, "taskId": task_id}, open(f"{BASE}/sample/last_task.json", "w"))
    print(tag, "taskId =", task_id, flush=True)
    for i in range(120):
        time.sleep(10)
        st2, b2 = s.req("/openapi/v2/query", {"taskId": task_id})
        if st2 != 200:
            continue
        j2 = json.loads(b2)
        json.dump(j2, open(f"{BASE}/sample/last_result.json", "w"), ensure_ascii=False)
        status = j2.get("status") or ""
        if status == "FAILED":
            print(tag, "FAILED:", b2[:500], flush=True)
            return None
        res = j2.get("results") or []
        url = None
        for it in res:
            u = it.get("url") or ""
            if u.endswith(".mp4") or "video" in u:
                url = u
        if url:
            dst = f"{OUTDIR}/{tag}.mp4"
            parts = urllib.parse.urlsplit(url)
            safe = urllib.parse.urlunsplit((parts.scheme, parts.netloc,
                                            urllib.parse.quote(parts.path), parts.query, ""))
            rq = urllib.request.Request(safe, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(rq, timeout=300) as r2, open(dst, "wb") as f:
                f.write(r2.read())
            print(tag, "DONE", dst, os.path.getsize(dst), "B  usage:", json.dumps(j2.get("usage")), flush=True)
            return task_id
        if i % 6 == 0:
            print(tag, f"...{i*10}s {status}", flush=True)
    print(tag, "超时 taskId=", task_id, flush=True)
    return task_id


if __name__ == "__main__":
    P2 = ("subject_definitions:\n"
          "<图片1> 是首帧画面：清晨药圃中，身穿深蓝色织金汉服的少女双手举着一面裂纹泛青光的青铜古镜，闭眼微笑。\n"
          "<图片2> 是这位少女的脸部身份参考：她的脸型、五官、年龄感、黑色发髻与金饰必须与<图片2>完全一致。\n"
          "<图片3> 是药圃场景的环境参考：木质药架、竹篱、晨雾与青绿色调。\n"
          "motion:\n"
          "少女双手把铜镜缓缓举到面前，闭着眼睛露出灿烂的微笑，头部缓缓向右侧微微一歪，发丝与薄纱外袍被晨风轻轻拂动，随后她睁开眼睛看向镜面，眼中映出淡淡青光。晨雾轻缓流动，暖金色晨光的光斑缓慢移动。\n"
          "camera:\n"
          "镜头缓慢匀速推近至胸上景，画面稳定。\n"
          "画面为 9:16 竖屏，电影级三维动画质感，写实皮肤与织物纹理，青绿色调，光影层次自然。")
    if len(sys.argv) > 1 and sys.argv[1] == "shot2":
        run_shot("ep1h3-s02", f"{BASE}/docs/assets/_web/f-ep1-02.jpg",
                 f"{BASE}/moodboard/v3-face.jpg", f"{BASE}/docs/assets/_web/s01-scene.jpg", P2)
