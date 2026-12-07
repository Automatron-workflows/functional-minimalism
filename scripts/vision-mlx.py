"""Local, offline screenshot reviewer. Keep each anonymous order in a fresh context."""
import base64
import io
import json
import sys
from pathlib import Path

from PIL import Image
from mlx_vlm import generate, load

folder, request_path, response_path = map(Path, sys.argv[1:])
request = json.loads(request_path.read_text())
model, processor = load(str(folder.resolve(strict=True)))
messages = request["messages"]
images = []
content = []
for part in messages[1]["content"]:
    if part["type"] == "text":
        content.append(part)
        continue
    header, encoded = part["image_url"]["url"].split(",", 1)
    if header not in ("data:image/png;base64", "data:image/jpeg;base64", "data:image/webp;base64"):
        raise ValueError("Only embedded screenshots are supported")
    image = Image.open(io.BytesIO(base64.b64decode(encoded, validate=True))).convert("RGB")
    images.append(image)
    content.append({"type": "image"})
messages[1]["content"] = content
prompt = processor.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
answer = generate(model, processor, prompt=prompt, image=images, max_tokens=700,
                  temperature=0.0, verbose=False)
response_path.write_text(answer.text)
