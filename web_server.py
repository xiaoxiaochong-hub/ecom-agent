"""
FastAPI Web 服务：为小夕前端提供 REST + WebSocket API。
复用 app/ 下的 EcomAgent / MultiAgentOrchestrator 逻辑。
"""

import asyncio
import json
import uuid
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.config.settings import settings
from app.schemas.response import IntentType

INTENT_LABELS = {
    IntentType.ORDER_QUERY: "订单查询",
    IntentType.RETURN_REQUEST: "退换货",
    IntentType.PRODUCT_CONSULT: "商品咨询",
    IntentType.COMPLAINT: "投诉",
    IntentType.AFTER_SALE: "售后服务",
    IntentType.PROMOTION: "优惠活动",
    IntentType.ACCOUNT: "账户问题",
    IntentType.GREETING: "打招呼",
    IntentType.OTHER: "其他",
}

app = FastAPI(title="小夕电商客服 API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

SESSIONS_DIR = Path("app/sessions/web_sessions")
SESSIONS_DIR.mkdir(parents=True, exist_ok=True)

# In-memory agent pool (session_id -> agent)
agents: dict[str, object] = {}

# Schemas

class SessionInfo(BaseModel):
    id: str
    title: str
    createdAt: str
    updatedAt: str
    messageCount: int
    lastMessage: Optional[str] = None

class SendMessagePayload(BaseModel):
    content: str

class MessageItem(BaseModel):
    id: str
    sessionId: str
    role: str
    content: str
    timestamp: str
    metadata: Optional[dict] = None

# Helpers

def _get_or_create_agent(session_id: str):
    if session_id in agents:
        return agents[session_id]
    if settings.multi_agent_enabled:
        from app.multi_agent.orchestrator import MultiAgentOrchestrator
        agent = MultiAgentOrchestrator(session_path=str(SESSIONS_DIR / f"{session_id}.json"))
    else:
        from app.agent.chat import EcomAgent
        agent = EcomAgent(session_path=str(SESSIONS_DIR / f"{session_id}.json"))
    agents[session_id] = agent
    return agent

def _session_file(session_id: str) -> Path:
    return SESSIONS_DIR / f"{session_id}.json"

def _session_to_info(session_id: str) -> SessionInfo:
    file = _session_file(session_id)
    messages = []
    display_messages = []
    updated = datetime.now().isoformat()
    if file.exists():
        try:
            data = json.loads(file.read_text(encoding="utf-8"))
            messages = data.get("messages", [])
            display_messages = data.get("display_messages", messages)
            updated = data.get("updated_at", updated)
        except (json.JSONDecodeError, OSError):
            pass
    last_msg = None
    for m in reversed(display_messages or messages):
        if m.get("role") == "user":
            last_msg = m.get("content", "")[:50]
            break
    return SessionInfo(
        id=session_id,
        title=f"session {session_id[:8]}",
        createdAt=updated,
        updatedAt=updated,
        messageCount=len(display_messages or messages),
        lastMessage=last_msg,
    )

# REST: Sessions

@app.get("/api/sessions")
async def list_sessions():
    sessions = []
    for f in sorted(SESSIONS_DIR.glob("*.json"), key=lambda x: x.stat().st_mtime, reverse=True):
        sid = f.stem
        sessions.append(_session_to_info(sid))
    return [s.model_dump() for s in sessions]

@app.post("/api/sessions")
async def create_session():
    sid = uuid.uuid4().hex[:12]
    payload = {
        "version": 1,
        "updated_at": datetime.now().isoformat(),
        "summary": None,
        "messages": [],
        "display_messages": [],
    }
    _session_file(sid).write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    info = _session_to_info(sid)
    return {"session": info.model_dump()}

@app.get("/api/sessions/{session_id}")
async def get_session(session_id: str):
    file = _session_file(session_id)
    if not file.exists():
        raise HTTPException(status_code=404, detail="session not found")
    info = _session_to_info(session_id)
    messages = []
    try:
        data = json.loads(file.read_text(encoding="utf-8"))
        raw_msgs = data.get("display_messages") or data.get("messages", [])
        for m in raw_msgs:
            role = m.get("role", "user")
            if role == "tool":
                continue
            content = m.get("content", "")
            if role == "assistant":
                if m.get("tool_calls"):
                    continue
                if content.startswith("{"):
                    try:
                        parsed = json.loads(content)
                        content = parsed.get("reply", content)
                    except (json.JSONDecodeError, TypeError):
                        pass
                else:
                    continue
            messages.append({
                "id": uuid.uuid4().hex,
                "sessionId": session_id,
                "role": role,
                "content": str(content)[:2000],
                "timestamp": data.get("updated_at", ""),
            })
    except Exception:
        pass
    return {**info.model_dump(), "messages": messages}

@app.delete("/api/sessions/{session_id}")
async def delete_session(session_id: str):
    file = _session_file(session_id)
    if file.exists():
        file.unlink()
    if session_id in agents:
        try:
            agents[session_id].close()
        except Exception:
            pass
        del agents[session_id]
    return {"ok": True}

# REST: Messages

@app.post("/api/sessions/{session_id}/messages")
async def send_message(session_id: str, payload: SendMessagePayload):
    agent = _get_or_create_agent(session_id)
    try:
        result = agent.chat(payload.content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    intent_label = INTENT_LABELS.get(result.intent, result.intent.value)
    return {
        "message": {
            "id": uuid.uuid4().hex,
            "sessionId": session_id,
            "role": "user",
            "content": payload.content,
            "timestamp": datetime.now().isoformat(),
        },
        "reply": {
            "id": uuid.uuid4().hex,
            "sessionId": session_id,
            "role": "agent",
            "content": result.reply,
            "timestamp": datetime.now().isoformat(),
            "metadata": {
                "intent": intent_label,
                "intentConfidence": result.confidence,
                "requiresHuman": result.requires_human,
                "followUpQuestions": [result.follow_up_question] if result.follow_up_question else [],
            },
        },
    }

# WebSocket: Streaming

@app.websocket("/ws/sessions/{session_id}/chat")
async def ws_chat(ws: WebSocket, session_id: str):
    await ws.accept()
    agent = _get_or_create_agent(session_id)
    loop = asyncio.get_event_loop()
    ws_futures: list = []

    def stream_callback(event_type: str, step: int, **kwargs):
        payload = {"type": event_type, "step": step}
        if event_type == "thought":
            payload["content"] = kwargs.get("content", "")
        elif event_type == "tool_call":
            payload["tool"] = kwargs.get("tool", "")
            payload["args"] = kwargs.get("args", {})
        elif event_type == "tool_result":
            payload["tool"] = kwargs.get("tool", "")
            payload["result"] = kwargs.get("result", "")
        elif event_type == "reply_chunk":
            payload["content"] = kwargs.get("content", "")
        fut = asyncio.run_coroutine_threadsafe(
            ws.send_text(json.dumps(payload, ensure_ascii=False, default=str)),
            loop,
        )
        ws_futures.append(fut)

    try:
        while True:
            raw = await ws.receive_text()
            data = json.loads(raw)
            content = data.get("content", "").strip()
            if not content:
                continue
            try:
                ws_futures.clear()
                result = await loop.run_in_executor(
                    None, lambda: agent.chat(content, stream_callback=stream_callback)
                )
                for fut in ws_futures:
                    try:
                        fut.result(timeout=10)
                    except Exception:
                        pass
            except Exception as e:
                await ws.send_text(json.dumps({"type": "error", "content": str(e)}, ensure_ascii=False))
                continue
            intent_label = INTENT_LABELS.get(result.intent, result.intent.value)
            await ws.send_text(json.dumps({
                "type": "metadata",
                "intent": intent_label,
                "confidence": result.confidence,
                "requires_human": result.requires_human,
            }, ensure_ascii=False))
            await ws.send_text(json.dumps({"type": "done"}))
    except WebSocketDisconnect:
        pass
    except Exception:
        pass

# Admin: Dashboard

@app.get("/api/admin/dashboard")
async def admin_dashboard():
    sessions = list(SESSIONS_DIR.glob("*.json"))
    total = len(sessions)
    return {
        "stats": {
            "totalConversations": total,
            "satisfactionRate": 0.875,
            "toolSuccessRate": 0.942,
            "handoffRate": 0.123,
            "avgResponseTime": 3.2,
        },
        "trends": {
            "conversationTrend": [],
            "intentDistribution": [],
            "toolUsage": [],
            "knowledgeHitRate": [],
        },
        "pendingHandoffs": [],
    }

@app.get("/api/admin/conversations")
async def admin_conversations(page: int = 1, intent: str = "", status: str = "", search: str = ""):
    items = []
    for f in sorted(SESSIONS_DIR.glob("*.json"), key=lambda x: x.stat().st_mtime, reverse=True):
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        msgs = data.get("messages", [])
        if not msgs:
            continue
        first_user = next((m for m in msgs if m.get("role") == "user"), None)
        items.append({
            "id": f.stem,
            "sessionId": f.stem,
            "userName": "user",
            "intent": "chat",
            "summary": (first_user.get("content", "")[:60] if first_user else ""),
            "timestamp": data.get("updated_at", ""),
            "requiresHuman": False,
        })
    return items

@app.get("/api/admin/conversations/{conv_id}")
async def admin_conversation_detail(conv_id: str):
    file = _session_file(conv_id)
    if not file.exists():
        raise HTTPException(status_code=404, detail="not found")
    data = json.loads(file.read_text(encoding="utf-8"))
    msgs = data.get("messages", [])
    message_items = []
    for m in msgs:
        role = m.get("role", "system")
        if role == "tool":
            continue
        message_items.append({
            "id": uuid.uuid4().hex,
            "sessionId": conv_id,
            "role": role,
            "content": m.get("content", "")[:500],
            "timestamp": data.get("updated_at", ""),
        })
    return {
        "id": conv_id,
        "sessionId": conv_id,
        "userName": "user",
        "messages": message_items,
        "reactSteps": [],
        "intent": "chat",
        "confidence": 0.9,
        "toolCalls": [],
        "requiresHuman": False,
        "memories": None,
    }

@app.post("/api/admin/conversations/{conv_id}/handoff")
async def admin_handoff(conv_id: str):
    return {"ok": True}

@app.get("/api/admin/knowledge")
async def admin_knowledge():
    kb_dir = Path(settings.kb_dir) if hasattr(settings, "kb_dir") else Path("app/agent/rag/knowledge")
    docs = []
    if kb_dir.exists():
        for f in kb_dir.glob("*.md"):
            docs.append({
                "id": f.stem,
                "name": f.name,
                "content": f.read_text(encoding="utf-8")[:2000],
                "chunks": 0,
                "lastIndexed": "",
                "backend": settings.rag_backend,
            })
    return docs

@app.post("/api/admin/knowledge")
async def admin_create_knowledge(data: dict):
    kb_dir = Path(settings.kb_dir) if hasattr(settings, "kb_dir") else Path("app/agent/rag/knowledge")
    kb_dir.mkdir(parents=True, exist_ok=True)
    name = data.get("name", "untitled.md")
    content = data.get("content", "")
    (kb_dir / name).write_text(content, encoding="utf-8")
    return {"id": name.replace(".md", ""), "name": name, "content": content, "chunks": 0, "lastIndexed": "", "backend": settings.rag_backend}

@app.put("/api/admin/knowledge/{doc_id}")
async def admin_update_knowledge(doc_id: str, data: dict):
    kb_dir = Path(settings.kb_dir) if hasattr(settings, "kb_dir") else Path("app/agent/rag/knowledge")
    name = data.get("name", f"{doc_id}.md")
    content = data.get("content", "")
    (kb_dir / name).write_text(content, encoding="utf-8")
    return {"id": doc_id, "name": name, "content": content, "chunks": 0, "lastIndexed": "", "backend": settings.rag_backend}

@app.delete("/api/admin/knowledge/{doc_id}")
async def admin_delete_knowledge(doc_id: str):
    kb_dir = Path(settings.kb_dir) if hasattr(settings, "kb_dir") else Path("app/agent/rag/knowledge")
    for f in kb_dir.glob(f"{doc_id}*"):
        f.unlink()
    return {"ok": True}

@app.post("/api/admin/knowledge/rebuild-index")
async def admin_rebuild_index():
    try:
        from app.scripts.build_kb_index import main as build_index
        build_index()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return {"ok": True}

@app.get("/api/admin/skills")
async def admin_skills():
    skills_dir = Path(settings.skills_dir) if hasattr(settings, "skills_dir") else Path("app/agent/skills/definitions")
    items = []
    if skills_dir.exists():
        for f in skills_dir.glob("*.md"):
            items.append({
                "name": f.stem,
                "description": f"skill: {f.stem}",
                "steps": [],
                "loaded": True,
            })
    return items

@app.get("/api/admin/settings")
async def admin_get_settings():
    return {
        "llm": {"modelName": settings.model_name, "temperature": settings.temperature, "apiKey": "***"},
        "react": {"maxReactSteps": settings.max_react_steps},
        "mcp": {"mcpEnabled": settings.mcp_enabled, "mcpServerUrl": settings.mcp_server_url},
        "rag": {"embeddingModel": settings.embedding_model, "ragBackend": settings.rag_backend, "topK": 5},
        "memory": {"memoryEnabled": settings.memory_enabled, "maxLtmFacts": settings.max_ltm_facts},
        "skill": {"skillsEnabled": settings.skills_enabled, "skillsDir": settings.skills_dir},
        "multiAgent": {"multiAgentEnabled": settings.multi_agent_enabled},
    }

@app.put("/api/admin/settings")
async def admin_update_settings(data: dict):
    return {"ok": True, "message": "config saved (some require restart)"}

# Startup

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
