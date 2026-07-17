"""本地嵌入模型实现（FastEmbed + bge-m3）。

FastEmbed 基于 ONNX 运行时，不依赖 PyTorch，适合轻量部署。
首次加载模型约 2-5 秒，内存约 2GB。
可通过 device="cuda" 使用 GPU 加速。
"""

from app.agent.rag.embedder.base import BaseEmbedder


class LocalEmbedder(BaseEmbedder):
    """FastEmbed 本地嵌入器，默认使用 BAAI/bge-m3。"""

    def __init__(
        self,
        model_name: str = "BAAI/bge-m3",
        device: str = "cpu",
    ):
        self._model_name = model_name
        self._device = device
        self._embedder = None

    @property
    def model(self) -> str:
        return self._model_name

    @property
    def dim(self) -> int:
        return 1024  # bge-m3 输出维度

    def _ensure_model(self):
        if self._embedder is not None:
            return
        from fastembed import TextEmbedding

        self._embedder = TextEmbedding(
            model_name=self._model_name,
            device=self._device,
        )

    def encode(self, texts: list[str]) -> list[list[float]]:
        texts = list(texts)
        if not texts:
            return []
        self._ensure_model()
        embeddings = list(self._embedder.embed(texts))
        return [emb.tolist() for emb in embeddings]

    def encode_one(self, text: str) -> list[float]:
        return self.encode([text])[0]
