"""Qdrant 向量数据库后端：生产级检索，原生支持 BM25+向量混合检索。

为什么选 Qdrant：
- 原生支持 dense + sparse 双向量，RRF 融合检索无需外挂 BM25
- Rust 实现，内存效率高，适合 8GB 开发机
- 与 Numpy/Chroma 后端并存，通过配置切换

关键设计决策：
- vector_size 从 embedder.dim 获取，不硬编码（支持不同嵌入模型）
- embedding_model 存本地 JSON 侧车文件（Qdrant API 不暴露 collection 自定义 metadata）
- 稀疏向量模型 SparseTextEmbedding("Qdrant/bm25") 延迟加载
"""

from __future__ import annotations

import json
from pathlib import Path

from app.agent.rag.backends.base import RetrievedChunk, VectorBackend
from app.agent.rag.chunker import Chunk

_DENSE_VECTOR_NAME = "dense"
_SPARSE_VECTOR_NAME = "sparse"
_META_FILENAME = "qdrant_meta.json"


class QdrantBackend(VectorBackend):
    """Qdrant 向量数据库后端，支持可选 BM25 稀疏向量混合检索。"""

    def __init__(
        self,
        url: str = "http://localhost:6333",
        collection_name: str = "ecom_kb",
        vector_size: int = 1536,
        use_sparse: bool = False,
        meta_dir: str = "app/sessions",
    ):
        self._url = url
        self._collection_name = collection_name
        self._vector_size = vector_size
        self._use_sparse = use_sparse
        self._meta_path = Path(meta_dir) / _META_FILENAME
        self._client = None
        self._embedding_model: str = ""
        self._size_cache: int | None = None
        self._sparse_model = None

    def _ensure_client(self):
        if self._client is not None:
            return
        try:
            from qdrant_client import QdrantClient
        except ImportError as e:
            raise ImportError(
                "qdrant-client 未安装。请运行 `pip install qdrant-client`。"
            ) from e
        self._client = QdrantClient(url=self._url)

    def _get_sparse_model(self):
        if self._sparse_model is not None:
            return self._sparse_model
        from fastembed import SparseTextEmbedding

        self._sparse_model = SparseTextEmbedding("Qdrant/bm25")
        return self._sparse_model

    def _build_sparse_vector(self, text: str) -> dict:
        """将文本转成 Qdrant 稀疏向量格式 {indices: [...], values: [...]}。"""
        model = self._get_sparse_model()
        embeddings = list(model.embed([text]))
        if not embeddings:
            return {"indices": [], "values": []}
        emb = embeddings[0]
        return {
            "indices": emb.indices.tolist(),
            "values": emb.values.tolist(),
        }

    def _save_meta(self) -> None:
        self._meta_path.parent.mkdir(parents=True, exist_ok=True)
        self._meta_path.write_text(
            json.dumps(
                {"embedding_model": self._embedding_model,
                 "collection_name": self._collection_name},
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )

    def _load_meta(self) -> None:
        if self._meta_path.exists():
            data = json.loads(self._meta_path.read_text(encoding="utf-8"))
            self._embedding_model = data.get("embedding_model", "")

    def upsert(
        self,
        chunks: list[Chunk],
        vectors: list[list[float]],
        embedding_model: str,
    ) -> None:
        if len(chunks) != len(vectors):
            raise ValueError(
                f"chunks 与 vectors 长度不一致: {len(chunks)} vs {len(vectors)}"
            )

        self._ensure_client()

        from qdrant_client.models import (
            Distance,
            PointStruct,
            VectorParams,
        )

        # 全量重建：先删后建
        try:
            self._client.delete_collection(self._collection_name)
        except Exception:
            pass

        vectors_config = {
            _DENSE_VECTOR_NAME: VectorParams(
                size=self._vector_size,
                distance=Distance.COSINE,
            ),
        }
        if self._use_sparse:
            vectors_config[_SPARSE_VECTOR_NAME] = VectorParams(
                size=self._vector_size,
                distance=Distance.COSINE,
            )

        self._client.create_collection(
            collection_name=self._collection_name,
            vectors_config=vectors_config,
        )

        points = []
        for i, (chunk, vec) in enumerate(zip(chunks, vectors)):
            payload = {
                "chunk_id": chunk.chunk_id,
                "doc": chunk.doc,
                "section": chunk.section,
                "text": chunk.text,
            }
            vector_data = {_DENSE_VECTOR_NAME: vec}
            if self._use_sparse:
                vector_data[_SPARSE_VECTOR_NAME] = self._build_sparse_vector(
                    chunk.text
                )
            points.append(
                PointStruct(
                    id=i,
                    vector=vector_data,
                    payload=payload,
                )
            )

        self._client.upsert(
            collection_name=self._collection_name,
            points=points,
        )

        self._embedding_model = embedding_model
        self._size_cache = len(chunks)
        self._save_meta()

    def search(
        self,
        query_vector: list[float],
        top_k: int,
        query_text: str | None = None,
    ) -> list[RetrievedChunk]:
        self._ensure_client()

        from qdrant_client.models import FusionAlgorithm, FusionQuery, Prefetch

        # 有稀疏向量且有 query_text 时用 RRF 融合检索
        if self._use_sparse and query_text:
            sparse_vec = self._build_sparse_vector(query_text)
            prefetch_dense = Prefetch(
                query=query_vector,
                using=_DENSE_VECTOR_NAME,
                limit=top_k,
            )
            prefetch_sparse = Prefetch(
                query=sparse_vec,
                using=_SPARSE_VECTOR_NAME,
                limit=top_k,
            )
            results = self._client.query_points(
                collection_name=self._collection_name,
                prefetch=[prefetch_dense, prefetch_sparse],
                query=FusionQuery(fusion=FusionAlgorithm.RRF),
                limit=top_k,
            )
        else:
            results = self._client.query_points(
                collection_name=self._collection_name,
                query=query_vector,
                using=_DENSE_VECTOR_NAME,
                limit=top_k,
            )

        out: list[RetrievedChunk] = []
        for point in results.points:
            payload = point.payload or {}
            chunk = Chunk(
                chunk_id=payload.get("chunk_id", str(point.id)),
                doc=payload.get("doc", ""),
                section=payload.get("section", ""),
                text=payload.get("text", ""),
            )
            out.append(RetrievedChunk(chunk=chunk, score=point.score))
        return out

    def size(self) -> int:
        if self._size_cache is not None:
            return self._size_cache
        self._ensure_client()
        try:
            info = self._client.get_collection(self._collection_name)
            self._size_cache = info.points_count or 0
        except Exception:
            return 0
        return self._size_cache

    def load(self) -> None:
        self._ensure_client()
        try:
            self._client.get_collection(self._collection_name)
        except Exception as e:
            raise FileNotFoundError(
                f"Qdrant collection '{self._collection_name}' 不存在于 "
                f"{self._url}。请先运行 "
                f"`python -m app.scripts.build_kb_index --backend qdrant` 构建索引。"
            ) from e
        self._load_meta()
        self._size_cache = None

    def expected_embedding_model(self) -> str:
        if not self._embedding_model:
            self._load_meta()
        return self._embedding_model
