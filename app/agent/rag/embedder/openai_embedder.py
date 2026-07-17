"""OpenAI Embeddings 实现。

将原 embedder.py 的 Embedder 类迁移到此，继承 BaseEmbedder。
核心逻辑不变，新增 dim 属性返回向量维度。
"""

from typing import Iterable

from openai import OpenAI

from app.agent.rag.embedder.base import BaseEmbedder


class OpenAIEmbedder(BaseEmbedder):
    """OpenAI Embeddings 同步封装。"""

    def __init__(
        self,
        api_key: str,
        base_url: str,
        model: str = "text-embedding-3-small",
        batch_size: int = 64,
    ):
        self._client = OpenAI(api_key=api_key, base_url=base_url)
        self._model = model
        self._batch_size = batch_size

    @property
    def model(self) -> str:
        return self._model

    @property
    def dim(self) -> int:
        dims = {
            "text-embedding-3-small": 1536,
            "text-embedding-3-large": 3072,
            "text-embedding-ada-002": 1536,
        }
        return dims.get(self._model, 1536)

    def encode(self, texts: Iterable[str]) -> list[list[float]]:
        texts = list(texts)
        if not texts:
            return []
        out: list[list[float]] = []
        for i in range(0, len(texts), self._batch_size):
            batch = texts[i : i + self._batch_size]
            resp = self._client.embeddings.create(model=self._model, input=batch)
            out.extend(item.embedding for item in resp.data)
        return out

    def encode_one(self, text: str) -> list[float]:
        return self.encode([text])[0]
