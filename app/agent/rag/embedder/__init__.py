"""嵌入模型抽象层：OpenAI API / 本地模型可切换。

通过 create_embedder(settings) 工厂函数按配置返回对应实现。
"""

from app.agent.rag.embedder.base import BaseEmbedder
from app.agent.rag.embedder.local_embedder import LocalEmbedder
from app.agent.rag.embedder.openai_embedder import OpenAIEmbedder

__all__ = ["BaseEmbedder", "OpenAIEmbedder", "LocalEmbedder", "create_embedder"]


def create_embedder(settings):
    """工厂函数：根据 settings.embedding_provider 创建对应嵌入器。

    provider 为 "local" 时使用 FastEmbed 本地模型，
    否则（默认 "openai"）使用 OpenAI API。
    """
    provider = getattr(settings, "embedding_provider", "openai") or "openai"
    if provider == "local":
        model_name = getattr(settings, "local_embedding_model", "BAAI/bge-m3")
        device = getattr(settings, "local_embedding_device", "cpu")
        return LocalEmbedder(model_name=model_name, device=device)
    # 默认 openai
    return OpenAIEmbedder(
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
        model=settings.embedding_model,
    )
