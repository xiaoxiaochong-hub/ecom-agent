"""向量后端：抽象接口 + 三套实现。

教学目的：同一份知识库可在三种后端间切换，便于直观对比
- Numpy：手写余弦（教学透明，零依赖，适合 < 1k chunks）
- Chroma：嵌入式向量数据库（HNSW 索引，开箱即用）
- Qdrant：生产级向量数据库（原生 BM25+向量混合检索，需 Docker）

通过 settings.rag_backend 选择，对上层 KnowledgeRetriever / search_knowledge 透明。
"""

from app.agent.rag.backends.base import RetrievedChunk, VectorBackend
from app.agent.rag.backends.numpy_backend import NumpyBackend

__all__ = ["RetrievedChunk", "VectorBackend", "NumpyBackend", "QdrantBackend", "create_backend"]


def create_backend(name: str, **kwargs) -> VectorBackend:
    """工厂方法：根据名称创建对应后端。

    name: "numpy" | "chroma" | "qdrant"
    kwargs: 后端特定参数（index_path / persist_dir / url 等）
    """
    name = (name or "numpy").lower()
    if name == "numpy":
        return NumpyBackend(index_path=kwargs["index_path"])
    if name == "chroma":
        from app.agent.rag.backends.chroma_backend import ChromaBackend
        return ChromaBackend(
            persist_dir=kwargs["persist_dir"],
            collection_name=kwargs.get("collection_name", "ecom_kb"),
        )
    if name == "qdrant":
        from app.agent.rag.backends.qdrant_backend import QdrantBackend
        return QdrantBackend(
            url=kwargs.get("url", "http://localhost:6333"),
            collection_name=kwargs.get("collection_name", "ecom_kb"),
            vector_size=kwargs.get("vector_size", 1536),
            use_sparse=kwargs.get("use_sparse", False),
            meta_dir=kwargs.get("meta_dir", "app/sessions"),
        )
    raise ValueError(f"未知的 RAG 后端: {name}（可选: numpy / chroma / qdrant）")
