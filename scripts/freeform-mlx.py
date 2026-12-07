"""Generate independent full documents. No layout vocabulary or grammar."""
import json
import sys
from pathlib import Path
import mlx.core as mx
from mlx_lm import load, stream_generate
from mlx_lm.sample_utils import make_sampler, make_logits_processors

model, tokenizer = load(str(Path(sys.argv[1]).resolve(strict=True)))
with open(sys.argv[2], "x") as out:
    for job in json.load(sys.stdin):
        mx.random.seed(job["seed"])
        messages = [dict(role=r, content=job[r]) for r in ("system", "user")]
        prompt = tokenizer.apply_chat_template(messages, tokenize=True,
            add_generation_prompt=True, enable_thinking=False)
        chunks = list(stream_generate(model, tokenizer, prompt,
            logits_processors=make_logits_processors(repetition_penalty=job["repetitionPenalty"],
                repetition_context_size=64) if job["repetitionPenalty"] != 1 else [],
            max_tokens=job["maxTokens"], sampler=make_sampler(temp=job["temperature"])))
        row = dict(**job, raw="".join(c.text for c in chunks),
                   finish=chunks[-1].finish_reason, tokens=chunks[-1].generation_tokens)
        print(json.dumps(row, ensure_ascii=False), file=out, flush=True)
        print(row["task"], row["pass"], row["tokens"], row["finish"], flush=True)
