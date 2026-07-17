"""重排序模块：用 Cross-Encoder 对初步召回结果精排。

设计要点：
- 模型延迟加载：首次调用 _ensure_model() 时才下载，不开 rerank_enabled 不触发
- FastEmbed 的 TextCrossEncoder：ONNX 运行时，不依赖 PyTorch
- rerank() 返回新排序的列表，分数更新为 Cross-Encoder 的 relevance score
"""

from app.agent.rag.backends.base import RetrievedChunk


class Reranker:
    """Cross-Encoder 重排序器，默认使用 bge-reranker-v2-m3。"""

    def __init__(
        self,
        model_name: str = "BAAI/bge-reranker-v2-m3",
        device: str = "cpu",
    ):
        self._model_name = model_name
        self._device = device
        self._model = None

    @property
    def model_name(self) -> str:
        return self._model_name

    def _ensure_model(self):
        if self._model is not None:
            return
        from fastembed import TextCrossEncoder

        self._model = TextCrossEncoder(
            model_name=self._model_name,
            device=self._device,
        )

    def rerank(
        self,
        query: str,
        candidates: list[RetrievedChunk],
    ) -> list[RetrievedChunk]:
        """对候选列表精排，返回按新分数降序排列的结果。"""
        if not candidates:
            return candidates

        self._ensure_model()

        # 构造 (query, text) 对
        pairs = [(query, c.chunk.text) for c in candidates]
        scores = list(self._model.score(pairs))

        # 更新分数并重排
        for candidate, score in zip(candidates, scores):
            candidate.score = float(score)

        candidates.sort(key=lambda c: c.score, reverse=True)
        return candidates
