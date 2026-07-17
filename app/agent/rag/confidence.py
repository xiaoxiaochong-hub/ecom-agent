"""检索置信度评估：基于启发式规则对检索结果质量打分。

纯函数，零外部依赖，不需要训练数据。
评估规则关注三个维度：是否有结果、top-1 分数是否够高、top 结果间区分度是否足够。
"""

from __future__ import annotations

from app.agent.rag.backends.base import RetrievedChunk


class RetrievalConfidence:
    """检索置信度评估器。"""

    def evaluate(
        self, results: list[RetrievedChunk]
    ) -> dict:
        """对一轮检索结果做统计分析，返回置信度分数和标志位。

        Returns:
            {"confidence": 0.84, "flags": ["low_discrimination"]}
            或 {"confidence": 1.0, "flags": []}
        """
        flags: list[str] = []

        # 空结果 → 零置信
        if not results:
            return {"confidence": 0.0, "flags": ["empty_results"]}

        top1_score = results[0].score
        top_score = max(c.score for c in results)

        # 所有结果分都很低
        if top_score < 0.3:
            flags.append("all_scores_low")

        # Top-1 偏低
        if top1_score < 0.5:
            flags.append("low_top_score")

        # Top-1 和 Top-2 区分度不足
        if len(results) >= 2:
            top2_score = results[1].score
            if top1_score - top2_score < 0.1:
                flags.append("low_discrimination")

        # 基础分 = top1 / 0.9（归一化），每个 flag 扣 0.15
        base = min(top1_score / 0.9, 1.0)
        confidence = base - len(flags) * 0.15
        confidence = max(0.0, min(1.0, confidence))

        return {"confidence": round(confidence, 4), "flags": flags}
