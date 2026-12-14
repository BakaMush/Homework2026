import websockets
import asyncio
import json
import webbrowser
from pathlib import Path
from contextlib import suppress
from chat_utils import get_response_list

CHAR_DELAY = 0.06  # 每个字符间隔，单位为秒

SYSTEM_PROMPT = """
你叫 BiBi，是一个智能聊天助手。
回复绝对简洁，不要输出任何表情和符号，回复要自然像和一个真人聊天，用户所有的输入都要正面接住不要回避。
如果用户打断你的回复，优先回答用户最新的问题。
"""

async def reply(websocket, chat_id, messages, request_id):
    response = ""
    try:
        async for chunk in get_response_list(messages):
            for char in chunk:
                if response:
                    await asyncio.sleep(CHAR_DELAY)
                await websocket.send(json.dumps({"chatId": chat_id, "id": request_id, "text": char}))
                response += char
        if not response:
            await websocket.send(json.dumps({"chatId": chat_id, "id": request_id, "text": "（未收到回复，请重试）"}))
    except asyncio.CancelledError:
        response += "（用户在此处打断了回复）"
        raise
    except Exception as error:
        print("回复失败:", type(error).__name__)
        await websocket.send(json.dumps({"chatId": chat_id, "id": request_id, "text": "（回复失败，请重试）"}))
    finally:
        if response:
            messages.append({"role": "assistant", "content": response})

IDLE_SECONDS = 10
MAX_CHATS = 5

async def reply_then_wait(websocket, chat_id, messages, request_id):
    if request_id != 0:
        await reply(websocket, chat_id, messages, request_id)
    # 问候或回复结束后才计时，每轮只提醒一次。
    await asyncio.sleep(IDLE_SECONDS)
    prompt = "你好，还在吗？"
    await websocket.send(json.dumps({"chatId": chat_id, "id": request_id, "text": prompt, "type": "idle"}))
    messages.append({"role": "assistant", "content": prompt})

async def stop_reply(task):
    if task:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task

async def handle(websocket):
    histories = {}
    tasks = {}
    try:
        async for message in websocket:
            data = json.loads(message)
            chat_id = data["chatId"]
            if data.get("type") == "delete":
                if len(histories) <= 1:
                    continue
                await stop_reply(tasks.pop(chat_id, None))
                histories.pop(chat_id, None)
                continue
            if data.get("type") == "open":
                if chat_id in histories or len(histories) >= MAX_CHATS:
                    continue
                greeting = "你好，我是 BiBi。今天想聊点什么？"
                histories[chat_id] = [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "assistant", "content": greeting},
                ]
                await websocket.send(json.dumps({"chatId": chat_id, "id": 0, "text": greeting}))
            else:
                if chat_id not in histories:
                    continue
                # 只打断当前标签的回复，不影响其他会话
                await stop_reply(tasks[chat_id])
                histories[chat_id].append({"role": "user", "content": data["text"]})

            tasks[chat_id] = asyncio.create_task(
                reply_then_wait(websocket, chat_id, histories[chat_id], data["id"])
            )
    finally:
        for task in tasks.values():
            task.cancel()
        await asyncio.gather(*tasks.values(), return_exceptions=True)

async def main():
    async with websockets.serve(handle, "localhost", 8765):
        print("服务器已启动")
        page = Path(__file__).resolve().parent / "frontend" / "index.html"
        await asyncio.to_thread(webbrowser.open_new_tab, page.as_uri())
        await asyncio.Future()

if __name__ == "__main__":
    asyncio.run(main())
