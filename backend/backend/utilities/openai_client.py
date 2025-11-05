import os, time
from openai import OpenAI

API_KEY = os.getenv("OPENAI_API_KEY")

client = OpenAI(api_key=API_KEY)

def generate_output(prompt_text:str, model:str):
    start = time.time()
    resp = client.responses.create(
        model=model,
        input=prompt_text
    )
    text = resp.output_text
    latency_ms = int((time.time()-start)*1000)
    return text, latency_ms
