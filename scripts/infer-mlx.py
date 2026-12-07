"""Optional, offline-only MLX text runner. Reads a JSON request on stdin."""
import json
import sys
from pathlib import Path

import mlx.core as mx
from mlx_lm import load, stream_generate
from mlx_lm.sample_utils import make_sampler, make_logits_processors

folder = Path(sys.argv[1]).resolve(strict=True)
request = json.load(sys.stdin)
model, tokenizer = load(str(folder))
messages = [{"role": role, "content": request[role]} for role in ("system", "user")]
tokens = tokenizer.apply_chat_template(
    messages, tokenize=True, add_generation_prompt=True, enable_thinking=False
)
mx.random.seed(42)
# Optional recovery for a draft that exhausted its budget repeating CSS.
processors = make_logits_processors(
    repetition_penalty=1.15, repetition_context_size=64
) if "--recover" in sys.argv else []

class AllowedLayouts:
    """Follow the model's greedy choice at every branch of the allowed JSON."""
    def __init__(self, layouts):
        self.node = {}
        self.started = False
        for layout in layouts:
            node = self.node
            for token in tokenizer.encode(layout, add_special_tokens=False):
                node = node.setdefault(token, {})

    def __call__(self, history, logits):
        if self.started and self.node:
            self.node = self.node[history[-1].item()]
        self.started = True
        allowed = list(self.node) or [tokenizer.eos_token_id]
        mask = mx.full(logits.shape, -float("inf"), dtype=logits.dtype)
        mask[:, allowed] = logits[:, allowed]
        return mask


if request.get("layouts"):
    processors.append(AllowedLayouts(request["layouts"]))
for chunk in stream_generate(
    model, tokenizer, tokens, max_tokens=4000, sampler=make_sampler(temp=0),
    logits_processors=processors,
):
    sys.stdout.write(chunk.text)
if chunk.finish_reason != "stop":
    sys.exit("Generation did not finish. Keep the partial response out of the demo.")
