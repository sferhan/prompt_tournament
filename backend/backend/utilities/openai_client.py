import os, time, hashlib
from functools import lru_cache
from pydantic import BaseModel
from openai import OpenAI

API_KEY = os.getenv("OPENAI_API_KEY")

client = OpenAI(api_key=API_KEY)

class GenConfig(BaseModel):
    temperature: float = 0.2
    seed: int = 42
    max_output_tokens: int = 512


def generate_output(prompt_text:str, model:str):
    start = time.time()
    resp = client.responses.create(
        model=model,
        input=prompt_text
    )
    text = resp.output_text
    latency_ms = int((time.time()-start)*1000)
    return text, latency_ms
