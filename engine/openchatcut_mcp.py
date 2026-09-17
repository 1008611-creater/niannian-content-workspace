"""OpenChatCut（念念智剪 edit.cauai.fun）外部 MCP 客户端。

用途：把剪辑/合成/导出这一段从"手工点 UI"变成脚本可调，供 22 号转绘 SOP、
19 号自媒体视频 SOP 直接调用。

只读/免费工具随便调（status / list_projects / read_* / list_* / search_*）。
**付费/写工具必须先过确认门**：submit_video、submit_image、submit_voice、
submit_music、submit_sound、submit_motion_graphic、submit_export、
submit_render_job、begin_edit_session（manual 模式）等。

用法：
    python openchatcut_mcp.py status
    python openchatcut_mcp.py tools [关键字]
    python openchatcut_mcp.py call openchatcut_status '{}'
    python openchatcut_mcp.py call list_projects '{}'

协议要点（服务端 instructions 原文要点，2026-09-05 实测）：
1. 先 POST initialize 拿 Mcp-Session-Id，后续每个请求都要带这个头。
2. 编辑前必须 target_project 绑定（会话内项目/编辑器/基线版本不可变）。
3. begin_edit_session(approvalMode=manual|auto) 拿 editSessionId，
   每个 draft-safe 工具都要带它；auto 会在 review_edit_session 时直接应用。
4. review_edit_session 之后 status 变成 applied 才算成功，不许提前宣告成功。
5. session 变 stale / cancelled / failed → 开新会话，不要复用。
6. 编辑器实例必须"连着"（浏览器打开该项目页），否则 connected=false，编辑类工具不可用。
"""

import json
import sys
import urllib.request
import urllib.error

BASE = "https://edit.cauai.fun"
MCP_PATH = "/api/external-mcp/mcp"
UA = "openchatcut-mcp-client/0.1 (+workbuddy)"

# 这几类调用会花钱或改数据，脚本层做一道拦截
PAID_OR_WRITE_PREFIXES = (
    "submit_", "rerun_generation", "begin_edit_session", "review_edit_session",
    "discard_edit_session", "delete_", "create_project", "duplicate_project",
    "restore_project", "edit_", "remove_", "add_", "clear_timeline", "set_",
    "move_", "split_", "duplicate_item", "apply_script", "convert_",
    "register_", "finalize_", "import_media", "push_asset", "download_media",
    "manage_", "update_", "normalize_", "isolate_", "detect_scenes",
    "auto_reframe", "find_highlights", "track_", "target_project",
    "ask_followup_questions",
)


class OpenChatCut:
    def __init__(self, base=BASE, timeout=60):
        self.url = base.rstrip("/") + MCP_PATH
        self.timeout = timeout
        self.session_id = None
        self._id = 0
        # 绕开本机死代理
        self._opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    # ---------- 传输层 ----------
    def _post(self, payload, expect_session=True):
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "User-Agent": UA,
        }
        if self.session_id:
            headers["Mcp-Session-Id"] = self.session_id
        req = urllib.request.Request(
            self.url,
            data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        with self._opener.open(req, timeout=self.timeout) as resp:
            if expect_session and not self.session_id:
                self.session_id = (
                    resp.headers.get("Mcp-Session-Id")
                    or resp.headers.get("mcp-session-id")
                )
            return resp.read().decode("utf-8", "replace")

    @staticmethod
    def _parse(raw):
        """MCP 可能回 SSE（event:/data:）也可能回纯 JSON。"""
        text = raw.strip()
        if text.startswith("{"):
            return json.loads(text)
        for ln in text.splitlines():
            if ln.startswith("data:"):
                try:
                    return json.loads(ln[5:].strip())
                except Exception:
                    continue
        return {"_raw": text[:4000]}

    def _rpc(self, method, params=None, notify=False):
        if self.session_id is None and method != "initialize":
            self.initialize()
        self._id += 1
        payload = {"jsonrpc": "2.0", "method": method}
        if not notify:
            payload["id"] = self._id
        if params is not None:
            payload["params"] = params
        raw = self._post(payload)
        if notify:
            return {"ok": True}
        res = self._parse(raw)
        if "error" in res:
            raise RuntimeError(f"MCP error: {res['error']}")
        return res.get("result", res)

    # ---------- 会话 ----------
    def initialize(self):
        res = self._rpc_raw_init()
        return res

    def _rpc_raw_init(self):
        self._id += 1
        payload = {
            "jsonrpc": "2.0", "id": self._id, "method": "initialize",
            "params": {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "openchatcut-mcp-client", "version": "0.1"},
            },
        }
        raw = self._post(payload)
        res = self._parse(raw)
        # 标准握手后补一发通知，有些服务端要求
        try:
            self._rpc("notifications/initialized", notify=True)
        except Exception:
            pass
        return res.get("result", res)

    def call(self, name, arguments=None, allow_paid=False):
        """调一个 MCP 工具。付费/写工具默认拦截，需显式 allow_paid=True。"""
        if not allow_paid and name.startswith(PAID_OR_WRITE_PREFIXES):
            raise PermissionError(
                f"'{name}' 是付费或写操作，脚本默认拦截。"
                f"确认门已过再传 allow_paid=True。"
            )
        res = self._rpc("tools/call", {"name": name, "arguments": arguments or {}})
        return unwrap(res)

    def tools(self, keyword=None):
        res = self._rpc("tools/list", {})
        tools = res.get("tools", [])
        if keyword:
            k = keyword.lower()
            tools = [
                t for t in tools
                if k in t["name"].lower() or k in (t.get("description") or "").lower()
            ]
        return tools


def unwrap(res):
    """把 MCP 工具返回规整成 python 对象：优先 structuredContent，其次文本 JSON。"""
    if not isinstance(res, dict):
        return res
    if "structuredContent" in res:
        return res["structuredContent"]
    content = res.get("content")
    if isinstance(content, list):
        parts = []
        for c in content:
            if c.get("type") == "text":
                txt = c.get("text", "")
                try:
                    parts.append(json.loads(txt))
                except Exception:
                    parts.append(txt)
        return parts[0] if len(parts) == 1 else parts
    return res


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return
    cmd = sys.argv[1]
    oc = OpenChatCut()
    oc.initialize()
    if cmd == "status":
        print(json.dumps(oc.call("openchatcut_status"), ensure_ascii=False, indent=2))
    elif cmd == "tools":
        kw = sys.argv[2] if len(sys.argv) > 2 else None
        for t in oc.tools(kw):
            print(f"{t['name']}  -  {(t.get('description') or '')[:100]}")
    elif cmd == "call":
        name = sys.argv[2]
        args = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}
        allow = "--paid-ok" in sys.argv
        print(json.dumps(oc.call(name, args, allow_paid=allow),
                         ensure_ascii=False, indent=2))
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
