"""Generate a batch of independent documents with the same sampling settings."""
import json
import sys
from pathlib import Path
import mlx.core as mx
from mlx_lm import load
from mlx_lm.generate import batch_generate
from mlx_lm.sample_utils import make_logits_processors, make_sampler

jobs = json.load(sys.stdin)
folder = Path(sys.argv[1]).resolve(strict=True)
files = json.loads(sys.argv[3]) if len(sys.argv) > 3 else [[] for _ in jobs]


def messages_for(job):
    messages = [dict(role=r, content=job[r]) for r in ("system", "user")]
    if job.get("focusedRevision"):
        messages[1]["content"] += "\n\nExisting HTML document:\n" + job["previousDraft"] + "\n\n" + job["feedback"]
    elif job.get("feedback"):
        messages.extend([dict(role="assistant", content=job["previousDraft"]),
                         dict(role="user", content=job["feedback"])])
    return messages


def generate_with_images():
    from PIL import Image
    from mlx_vlm import generate as generate_vision, load as load_vision

    model, processor = load_vision(str(folder))
    media_dir = Path(__file__).resolve().parents[1] / "references" / "pilot"
    for job, names in zip(jobs, files, strict=True):
        mx.random.seed(job["seed"])
        messages = messages_for(job)
        images = [Image.open(media_dir / name).convert("RGB") for name in names]
        content = [{"type": "text", "text": messages[1]["content"]}]
        for name in names:
            content.extend([{"type": "text", "text": "Composition reference" if name.endswith("-study.webp") else "Supplied product image"},
                            {"type": "image"}])
        messages[1]["content"] = content
        prompt = processor.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
        result = generate_vision(model, processor, prompt=prompt, image=images or None,
                                 max_tokens=job["maxTokens"], temperature=job["temperature"],
                                 repetition_penalty=job["repetitionPenalty"])
        job.update(raw=result.text, tokens=result.generation_tokens, imageFiles=names,
                   finish="length" if result.generation_tokens >= job["maxTokens"] else "stop")
    with open(sys.argv[2], "x") as out:
        json.dump(jobs, out, ensure_ascii=False)


if json.loads((folder / "config.json").read_text()).get("vision_config") and jobs[0].get("recipe", 1) >= 4:
    generate_with_images()
    sys.exit(0)

model, tokenizer = load(str(folder))
settings = jobs[0]
mx.random.seed(settings["seed"])
prompts = []
for job in jobs:
    tokens = tokenizer.apply_chat_template(messages_for(job), tokenize=True,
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
