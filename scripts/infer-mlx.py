"""Optional, offline-only MLX text runner. Reads a JSON request on stdin."""
import json
import sys
from pathlib import Path

import mlx.core as mx
from mlx_lm import load, stream_generate
from mlx_lm.sample_utils import make_sampler

folder = Path(sys.argv[1]).resolve(strict=True)
request = json.load(sys.stdin)
model, tokenizer = load(str(folder))
messages = [{"role": role, "content": request[role]} for role in ("system", "user")]
tokens = tokenizer.apply_chat_template(
    messages, tokenize=True, add_generation_prompt=True, enable_thinking=False
)
mx.random.seed(42)
for chunk in stream_generate(
    model, tokenizer, tokens, max_tokens=4000, sampler=make_sampler(temp=0)
):
    sys.stdout.write(chunk.text)
if chunk.finish_reason != "stop":
    sys.exit("Generation did not finish. Keep the partial response out of the demo.")
