# BiBi · 实时流式 AI 聊天

A1 · Alchemyst AI。一个本地运行的文字对话应用。BiBi 会先打招呼，回答过程中也能接收新消息。用户插话时，服务器保留已经发出的文字，标记打断位置，再结合新问题继续回答。

## 运行演示

先请 BiBi 写一段海边日出的散文，写到一半改成一句短诗。随后新建会话、切换明暗主题，再回到原对话。

![BiBi 实际运行：从散文打断到短诗，再切换会话](docs/demo.gif)

## 本地运行

测试环境：Windows、Python 3.14.6、Microsoft Edge。需要可用的 DeepSeek API 密钥，模型调用可能产生费用。

在项目根目录打开 PowerShell。首次运行时创建虚拟环境、安装依赖并复制配置模板：

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
~~~

已有 .env 时跳过复制。用编辑器打开 .env，在 LLM_API_KEY 等号后填写自己的密钥。LLM_BASE_URL 是接口地址，LLM_MODEL_ID 是模型名。不要提交 .env。

~~~powershell
.\.venv\Scripts\python.exe server.py
~~~

服务监听 ws://localhost:8765，默认浏览器自动打开 frontend/index.html。若未打开可手动打开该文件。Enter 发送，Shift + Enter 换行。按 Ctrl+C 停止服务，重启后刷新网页。

## 架构图

~~~mermaid
flowchart LR
    UI["浏览器 · 会话标签与消息气泡"] <-->|WebSocket JSON| H["server.py · handle"]
    H -->|按 chatId 读写| M["histories · 消息列表"]
    H -->|创建或取消| T["tasks · 每个会话一个任务"]
    T --> R["reply_then_wait"]
    R -->|调用 reply| C["chat_utils.py · 异步生成器"]
    C <-->|流式 API| L["DeepSeek"]
    C -->|yield 文本片段| S["reply · 逐字发送"]
    S -->|已发内容及打断位置| M
    S -->|chatId 和请求 id| UI
    R -->|空闲提醒| UI
~~~

- **新建会话**：浏览器发送 open。服务端写入系统提示词和固定问候语，主动发送问候。每个连接支持 1～5 个会话。
- **流式回复**：接收消息和生成回复分开执行。首字符到达后替换输入提示，后续字符间隔约 0.06 秒。向上滚动时暂停自动跟随。
- **插话**：取消同一会话的旧任务，等待它保存已发送的部分，再追加新消息。浏览器按会话 ID 和请求 ID 过滤迟到的旧片段。
- **空闲提醒**：问候或回复结束后，若 10 秒没有发送新消息，询问一次。仅在输入框打字不会重置计时。可在 server.py 修改 IDLE_SECONDS 和 CHAR_DELAY。
- **上下文**：按会话发送全部内存记录，受模型上下文长度限制。删除标签、刷新或断开连接会丢失相应记录。本项目仅供本地使用，不要直接暴露到公网。

## 实测记录

在独立的本机临时端口运行相同的 WebSocket 处理函数，使用 Edge 和真实模型测试。GIF 录到切回原会话为止。

| 操作 | 观察结果 |
| --- | --- |
| 新建会话 | 未输入消息即收到 BiBi 的问候 |
| 散文输出超过 30 个字符后插话 | 原气泡停止追加，新气泡显示短诗 |
| 新建第二个标签，再切回第一个 | 第二个标签只有问候，原标签保留 5 条消息 |
| 删除第二个标签，等待空闲 | 剩余 1 个标签，原会话出现第 6 条消息 |

## AI 交流截图

以下是项目实现后，围绕三个设计选择与 AI 复盘的交流记录。

### 1. 从 Streamlit 转向原生网页，使用 WebSocket 通信

![讨论是否需要 FastAPI 及如何复用原有模型调用代码](docs/ai-1.png)

### 2. 按会话 ID 分开保存聊天历史

![讨论如何使用字典和列表隔离多个标签的历史与任务](docs/ai-2.png)

### 3. 控制输入提示和输出速度，给用户留出插话时间

![讨论首字符到达时隐藏输入提示，以及使用异步延迟控制输出速度](docs/ai-3.png)
