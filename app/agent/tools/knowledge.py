"""知识库检索工具：通过向量检索回答 FAQ、政策类问题。

与查订单/查物流这类结构化数据查询工具不同，
search_knowledge 面向非结构化文本（退换货政策、配送说明、FAQ 等），
返回 Top-K 命中片段及其来源，由 LLM 引用回答。

向量后端由 settings.rag_backend 切换：
- numpy ：手写余弦相似度，零依赖，教学透明
- chroma：嵌入式向量数据库，HNSW 索引，工程代表性
- qdrant：生产级向量数据库，原生 BM25+向量 RRF 混合检索，需 Docker

可选增强（通过配置开关）：
- rerank_enabled：Cross-Encoder 精排（bge-reranker-v2-m3）
- hybrid_retrieval_enabled：Qdrant BM25 稀疏向量 + 密集向量融合
- retrieval_confidence_enabled：检索质量自评

为避免每次进程启动都重建索引，单例缓存 Retriever。
"""

from pathlib import Path
from typing import Optional

from app.config.settings import settings
from app.agent.rag.backends import create_backend
from app.agent.rag.embedder import create_embedder
from app.agent.rag.retriever import KnowledgeRetriever

_retriever: Optional[KnowledgeRetriever] = None


def _create_backend_from_settings(embedder):
    """根据 settings.rag_backend 创建对应后端实例。"""
    name = settings.rag_backend.lower()
    if name == "numpy":
        return create_backend("numpy", index_path=Path(settings.kb_index_path))
    if name == "chroma":
        return create_backend(
            "chroma",
            persist_dir=Path(settings.chroma_persist_dir),
            collection_name=settings.chroma_collection,
        )
    if name == "qdrant":
        use_sparse = (
            getattr(settings, "hybrid_retrieval_enabled", False)
            or settings.qdrant_use_sparse
        )
        return create_backend(
            "qdrant",
            url=settings.qdrant_url,
            collection_name=settings.qdrant_collection,
            vector_size=embedder.dim,
            use_sparse=use_sparse,
            meta_dir=str(Path(settings.kb_index_path).parent),
        )
    raise ValueError(
        f"未知的 RAG 后端: {settings.rag_backend}（可选: numpy / chroma / qdrant）"
    )


def _get_retriever() -> KnowledgeRetriever:
    global _retriever
    if _retriever is None:
        embedder = create_embedder(settings)
        backend = _create_backend_from_settings(embedder)
        reranker = None
        if getattr(settings, "rerank_enabled", False):
            from app.agent.rag.reranker import Reranker

            reranker = Reranker(
                model_name=getattr(settings, "rerank_model", "BAAI/bge-reranker-v2-m3"),
                device=getattr(settings, "rerank_device", "cpu"),
            )
        confidence_evaluator = None
        if getattr(settings, "retrieval_confidence_enabled", True):
            from app.agent.rag.confidence import RetrievalConfidence

            confidence_evaluator = RetrievalConfidence()
        _retriever = KnowledgeRetriever(
            embedder=embedder,
            backend=backend,
            reranker=reranker,
            oversampling_factor=getattr(settings, "oversampling_factor", 3),
            confidence_evaluator=confidence_evaluator,
        )
        _retriever.load()
    return _retriever


def reset_retriever() -> None:
    """清空单例缓存（测试或切换后端时使用）。"""
    global _retriever
    _retriever = None


def search_knowledge(query: str, top_k: int = 3) -> dict:
    """检索退换货政策、配送说明、会员权益、FAQ 等知识库内容。

    Returns:
        {
          "success": bool,
          "backend": "numpy" | "chroma",
          "query": str,
          "results": [
            {"doc": "...", "section": "...", "score": 0.83, "text": "..."},
            ...
          ],
          "error": "..."  # 仅失败时存在
        }
    """
    if not query or not query.strip():
        return {"success": False, "error": "query 不能为空", "query": query, "results": []}

    try:
        retriever = _get_retriever()
    except FileNotFoundError as e:
        return {
            "success": False,
            "error": str(e),
            "backend": settings.rag_backend,
            "query": query,
            "results": [],
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"知识库初始化失败: {e}",
            "backend": settings.rag_backend,
            "query": query,
            "results": [],
        }

    top_k = max(1, min(int(top_k or 3), 5))
    hits = retriever.search(query, top_k=top_k)

    return {
        "success": True,
        "backend": settings.rag_backend,
        "query": query,
        "results": [
            {
                "doc": h.chunk.doc,
                "section": h.chunk.section,
                "score": round(h.score, 4),
                "text": h.chunk.text,
                "confidence": getattr(h, "confidence", None),
                "confidence_flags": getattr(h, "confidence_flags", []),
            }
            for h in hits
        ],
    }
