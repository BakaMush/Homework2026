# 实时流式 AI 聊天

这是一个本地运行的文字对话应用。BiBi 会先打招呼，回答过程中也能接收新消息。用户插话时，服务器保留已经发出的文字，标记打断位置，再结合新问题继续回答。

## 运行演示

先请 BiBi 写一段海边日出的散文，写到一半改成一句短诗。随后新建会话、切换明暗主题，再回到原对话。

![BiBi 实际运行：从散文打断到短诗，再切换会话](docs/demo.gif)

## 本地运行

测试环境：Windows、Python 3.14.6。运行前请准备可用的 DeepSeek API 密钥。
在项目根目录打开 PowerShell。首次运行时创建虚拟环境、安装依赖并复制配置模板：

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
~~~

打开 `.env`，在 `LLM_API_KEY=` 后填写自己的密钥。`LLM_BASE_URL` 是接口地址，`LLM_MODEL_ID` 是模型名。请勿将真实密钥写入公开模板 `.env.example`，也不要提交 `.env`。

保存配置后，运行以下命令启动服务器：

~~~powershell
.\.venv\Scripts\python.exe server.py
~~~

服务监听 ws://localhost:8765，默认浏览器自动打开 frontend/index.html。若未打开可手动打开该文件。Enter 发送，Shift + Enter 换行。按 Ctrl+C 停止服务，重启后刷新网页。

## 实测记录

在独立的本机临时端口运行相同的 WebSocket 处理函数，使用 Edge 和真实模型测试。GIF 录到切回原会话为止。

| 操作               | 观察结果                  |
| ---------------- | --------------------- |
| 新建会话             | 未输入消息即收到 BiBi 的问候     |
| 散文输出超过 30 个字符后插话 | 原气泡停止追加，新气泡显示短诗       |
| 新建第二个标签，再切回第一个   | 第二个标签只有问候，原标签保留 5 条消息 |


## AI 交流截图

以下是项目实现后，围绕三个设计选择与 AI 复盘的交流记录。

### 1. 从 Streamlit 转向原生网页，使用 WebSocket 通信

![讨论是否需要 FastAPI 及如何复用原有模型调用代码](docs/ai-1.png)

### 2. 按会话 ID 分开保存聊天历史

![讨论如何使用字典和列表隔离多个标签的历史与任务](docs/ai-2.png)

### 3. 控制输入提示和输出速度，给用户留出插话时间

![讨论首字符到达时隐藏输入提示，以及使用异步延迟控制输出速度](docs/ai-3.png)
