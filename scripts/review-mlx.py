"""Generate a batch of independent documents with the same sampling settings."""
import json
import sys
from pathlib import Path
import mlx.core as mx
from mlx_lm import load
from mlx_lm.generate import batch_generate
from mlx_lm.sample_utils import make_logits_processors, make_sampler

jobs = json.load(sys.stdin)
model, tokenizer = load(str(Path(sys.argv[1]).resolve(strict=True)))
settings = jobs[0]
mx.random.seed(settings["seed"])
prompts = []
for job in jobs:
    messages = [dict(role=r, content=job[r]) for r in ("system", "user")]
    if job.get("feedback"):
        messages.extend([dict(role="assistant", content=job["previousDraft"]),
                         dict(role="user", content=job["feedback"])])
    tokens = tokenizer.apply_chat_template(messages, tokenize=True,
        add_generation_prompt=True, enable_thinking=False)
    prompts.append(tokens.input_ids if hasattr(tokens, "input_ids") else tokens)
result = batch_generate(model, tokenizer, prompts, return_token_ids=True,
    max_tokens=settings["maxTokens"], sampler=make_sampler(temp=settings["temperature"]),
    logits_processors=make_logits_processors(repetition_penalty=settings["repetitionPenalty"],
        repetition_context_size=64))
for job, raw, ids in zip(jobs, result.texts, result.token_ids, strict=True):
    job.update(raw=raw, tokens=len(ids),
               finish="length" if len(ids) >= job["maxTokens"] else "stop")
    print(job["task"], job["pass"], job["tokens"], job["finish"], flush=True)
with open(sys.argv[2], "x") as out:
    json.dump(jobs, out, ensure_ascii=False)
