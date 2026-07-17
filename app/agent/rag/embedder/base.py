"""嵌入模型抽象基类。"""

from abc import ABC, abstractmethod


class BaseEmbedder(ABC):
    """所有嵌入器必须实现的接口。"""

    @abstractmethod
    def encode(self, texts: list[str]) -> list[list[float]]:
        """批量编码文本为向量。"""

    @abstractmethod
    def encode_one(self, text: str) -> list[float]:
        """单条编码。"""

    @property
    @abstractmethod
    def model(self) -> str:
        """模型名称，供后端索引校验。"""

    @property
    @abstractmethod
    def dim(self) -> int:
        """向量维度。"""
