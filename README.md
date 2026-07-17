# Ecom-Service-Agent：电商客服智能助手系统

基于 ReAct 范式的多智能体协同电商客服系统，集成 RAG 知识库检索、短期/长期记忆、WebSocket 实时流式交互，支持 Web 端和 CLI 双模式运行。

## 核心特性

- **多智能体协同**：四智能体架构（入口路由 / 订单客服 / 售后客服 / 通用客服），LLM 自动分账
- **混合检索 RAG**：BM25 + 向量语义 RRF 融合，Cross-Encoder 重排序，三档向量后端可切换
- **WebSocket 实时流式**：ReAct 思考步骤与回复分离式推送，首 token 延迟 <500ms
- **双轨记忆管理**：短期窗口保留 + 长期 LLM 摘要压缩，单会话支持 30+ 轮连贯对话
- **工具调用系统**：订单查询、物流追踪、售后处理、退换货申请、商品搜索等 10+ 电商工具
- **Agent 评估体系**：沙箱隔离 + 过程/结果双层评分 + LLM-as-judge 自动化评估
- **MCP 协议支持**：基于 Streamable HTTP 的 MCP Server，可集成第三方 MCP 工具
- **双端交互**：Web 界面（React + TypeScript）+ CLI 命令行 + MCP 协议

## 技术栈

| 层次 | 技术 |
|------|------|
| 后端框架 | Python FastAPI |
| 大模型 | DeepSeek API（兼容 OpenAI SDK） |
| 向量检索 | Qdrant（混合检索）/ Chroma（嵌入式）/ Numpy（教学） |
| 嵌入模型 | OpenAI text-embedding-3-small / BAAI/bge-m3 (FastEmbed) |
| 重排序 | BAAI/bge-reranker-v2-m3 (FastEmbed) |
| 前端 | React + TypeScript + Zustand |
| 通信 | WebSocket |
| 持久化 | JSON + Chroma/Qdrant |
| 评估 | LLM-as-judge + 沙箱隔离 |

## 快速开始

### 环境准备

```bash
# 克隆项目
git clone https://github.com/xiaoxiaochong-hub/ecom-service-agent
cd ecom-service-agent

# 创建虚拟环境
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt
```

### 配置

```bash
cp .env.example .env
# 编辑 .env，填入 DeepSeek API Key
```

### 运行（CLI 模式）

```bash
python main.py                    # 单 Agent 模式
python main.py --multi-agent      # 多 Agent 协作模式
```

### 运行（Web 模式）

```bash
# 启动后端
python web_server.py

# 新终端，启动前端
cd frontend
npm install
npm run dev
```

访问 `http://localhost:5173` 即可打开对话界面。

### 构建知识库索引

```bash
# 默认使用 Numpy 后端（零依赖）
python app/scripts/build_kb_index.py

# 使用 Chroma 后端
python app/scripts/build_kb_index.py --backend chroma

# 使用 Qdrant 后端（需要先启动 Docker）
docker compose up -d qdrant
python app/scripts/build_kb_index.py --backend qdrant
```

## 项目架构

```
ecom-service-agent/
├── main.py                        # CLI 入口
├── web_server.py                  # FastAPI Web 后端
├── docker-compose.yml             # Qdrant 服务
├── requirements.txt
├── .env.example
│
├── app/
│   ├── config/
│   │   └── settings.py            # 配置管理（.env）
│   ├── prompts/                   # System prompts（客服 / Router / Memory / Evaluation）
│   ├── schemas/
│   │   └── response.py            # 结构化输出 schema（Pydantic）
│   ├── agent/                     # Agent 核心实现
│   │   ├── chat.py                # ReAct 循环 + Memory + Skills
│   │   ├── summarizer.py          # LLM 压缩历史
│   │   ├── storage.py             # 会话持久化
│   │   ├── memory/                # 记忆系统（STM / LTM）
│   │   ├── skills/                # 可复用技能模块
│   │   ├── tools/                 # 电商工具集（订单 / 物流 / 退款 / 知识检索）
│   │   └── rag/                   # RAG 模块
│   │       ├── chunker.py         # Markdown 按 H2 语义切分
│   │       ├── embedder/          # 嵌入模型（OpenAI / bge-m3 可切换）
│   │       ├── retriever.py       # KnowledgeRetriever（hybrid + reranker + confidence）
│   │       ├── reranker.py        # Cross-Encoder 重排序
│   │       ├── confidence.py      # 检索置信度自评
│   │       ├── backends/          # 向量后端
│   │       │   ├── base.py        # VectorBackend 抽象接口
│   │       │   ├── numpy_backend.py   # 手写余弦 + JSON（零依赖）
│   │       │   ├── chroma_backend.py  # Chroma 嵌入式向量库
│   │       │   └── qdrant_backend.py  # Qdrant（原生 BM25 混合检索）
│   │       └── knowledge/         # 知识库源文档（Markdown）
│   ├── multi_agent/               # 多智能体协作
│   │   ├── router.py              # LLM 意图路由
│   │   ├── agents.py              # 子智能体定义
│   │   └── orchestrator.py        # 编排器
│   ├── mcp_client/                # MCP 客户端
│   ├── evaluation/                # 评估体系（沙箱 + 双层评分）
│   └── sessions/                  # 运行时生成数据
│
├── frontend/                      # React + TypeScript 前端
│   ├── src/
│   │   ├── components/            # UI 组件
│   │   ├── hooks/                 # 自定义 Hooks（WebSocket / 流式消息）
│   │   ├── stores/                # Zustand 状态管理
│   │   └── pages/                 # 页面路由
│   └── package.json
│
├── mcp_server/                    # MCP Server
│   └── server.py                  # FastMCP + Streamable HTTP
│
└── tests/                         # 测试套件
    ├── test_agent.py
    ├── test_react_agent.py
    ├── test_rag.py
    ├── test_multi_agent.py
    ├── test_memory.py
    ├── test_skills.py
    └── test_evaluation.py
```

## 核心功能

### 多智能体协同编排

基于 ReAct 模式的四智能体架构：入口路由 → 订单客服 / 售后客服 / 通用客服。LLM 结合对话历史与用户意图自动分发，路由准确率 92%。对比单智能体方案：任务完成率从 82% 提升至 90%，平均交互轮数从 5.2 降至 3.8。

### 混合检索增强生成

融合 BM25 关键词匹配与向量语义的 RRF 混合检索 + bge-reranker Cross-Encoder 重排序，构建电商 FAQ/售后政策知识库。对比纯向量检索：Recall@8 从 0.78 提升至 0.87，MRR@4 从 0.58 提升至 0.66。

支持三档向量后端，按需切换：

| 后端 | 适用场景 | 依赖 |
|------|---------|------|
| NumpyBackend | 教学演示、小规模 | 零外部依赖 |
| ChromaBackend | 嵌入式部署、中等规模 | chromadb |
| QdrantBackend | 生产环境、混合检索 | qdrant-client + Docker |

### 实时流式交互

FastAPI WebSocket 实现 ReAct 思考步骤与 LLM 回复的分离式流式输出，首 token 延迟 <500ms。前端基于 Zustand 状态管理实现消息去重与增量渲染，支持多轮对话历史无损恢复与跨会话记忆隔离。

### 双轨记忆管理

短期记忆（窗口保留）+ 长期记忆（LLM 摘要压缩）架构。单会话支持 30+ 轮连贯对话，高频问题自动沉淀至长期记忆，长尾问题重复咨询率降低 38%。会话持久化支持用户状态跨轮次追溯。

### 工具调用

| 工具 | 功能 |
|------|------|
| search_order | 查询订单详情 |
| search_product | 搜索商品信息 |
| track_logistics | 查询物流轨迹 |
| apply_refund | 申请退款 |
| search_knowledge | RAG 知识库检索 |
| recall_user_memory | 查询用户历史记忆 |
| load_skill | 按需加载技能指令 |

## 配置参考

完整的配置项及说明见 `.env.example`，核心配置：

```bash
# LLM
OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://api.deepseek.com
MODEL_NAME=deepseek-chat

# 嵌入模型
EMBEDDING_PROVIDER=openai       # openai | local
EMBEDDING_MODEL=text-embedding-3-small

# 向量后端
RAG_BACKEND=numpy               # numpy | chroma | qdrant

# 混合检索（需 Qdrant）
HYBRID_RETRIEVAL_ENABLED=false
RERANK_ENABLED=false
```

## 更新日志

| 期数 | 主题 | 日期 |
|------|------|------|
| 第 1 期 | 项目框架 + 纯 Prompt 客服 + 结构化输出 | 2025-04-14 |
| 第 2 期 | 多轮对话管理 + JSON 持久化 | 2026-04-18 |
| 第 3 期 | ReAct Agent + 工具调用 | 2026-04-27 |
| 第 4 期 | MCP 集成 | 2026-05-01 |
| 第 5 期 | RAG 检索增强生成 | 2026-05-13 |
| 第 6 期 | Multi-Agent 协作 | 2026-05-17 |
| 第 7 期 | 短期记忆 & 长期记忆 | 2026-05-23 |
| 第 8 期 | 可复用技能模块 | 2026-05-31 |
| 第 9 期 | Agent 评估体系 | 2026-06-06 |
| 第 10 期 | WebSocket 流式前端 | 2026-06-20 |
| 第 11 期 | RAG 升级：嵌入抽象 + Qdrant + 混合检索 + Reranker + 置信度评估 | 2026-07-17 |

## 致谢

本项目基于 [HuaiNan54321/ecom-service-agent](https://github.com/HuaiNan54321/ecom-service-agent) 进行二次开发与扩展，感谢原作者的出色工作。
