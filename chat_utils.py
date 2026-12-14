'''
调用deepseek模型
'''

import os

from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

client = AsyncOpenAI(
    api_key=os.getenv('LLM_API_KEY'),
    base_url = os.getenv('LLM_BASE_URL'),
)

async def get_response_list(prompt_list):
    response = await client.chat.completions.create(
        model=os.getenv("LLM_MODEL_ID"),
        messages=prompt_list,
        stream=True,
        reasoning_effort="low",
        extra_body={"thinking":{"type":"enabled"}},
    )
    async with response:
        async for event in response:
            if event.choices and event.choices[0].delta.content:
                yield event.choices[0].delta.content
