"""Independent seeded trials. The model samples every branching field.
Only punctuation, field names and the vocabulary of the host are fixed.
"""
import json
import sys
from pathlib import Path
import mlx.core as mx
from mlx_lm import load, stream_generate
from mlx_lm.sample_utils import make_sampler

folder = Path(sys.argv[1]).resolve(strict=True)
jobs = json.load(sys.stdin)
model, tokenizer = load(str(folder))


class Composition:
    def __init__(self, fields):
        end = {}
        for i, (key, values) in reversed(list(enumerate(fields.items()))):
            start = {}
            prefix = ('{' if i == 0 else ',') + json.dumps(key) + ':'
            for value in values:
                text = prefix + json.dumps(value) + ('}' if i == len(fields)-1 else '')
                ids = tokenizer.encode(text, add_special_tokens=False)
                node = start
                for token in ids[:-1]:
                    node = node.setdefault(token, {})
                node[ids[-1]] = end
            end = start
        self.node = end
        self.started = False

    def __call__(self, history, logits):
        if self.started and self.node:
            self.node = self.node[history[-1].item()]
        self.started = True
        allowed = list(self.node) or [tokenizer.eos_token_id]
        mask = mx.full(logits.shape, -float('inf'), dtype=logits.dtype)
        mask[:, allowed] = logits[:, allowed]
        return mask


used = {}
with open(sys.argv[2], 'x') as out:
    for job in jobs:
        key = job.get('excludePrevious')
        if key:
            history = used.setdefault(job['product'], [])
            job['fields'][key] = [v for v in job['fields'][key] if v not in history]
            if not job['fields'][key]:
                raise ValueError('All directions already used')
            job['user'] += '\n' + json.dumps(job['fields'], separators=(',', ':'))
        mx.random.seed(job['seed'])
        messages = [{'role': role, 'content': job[role]} for role in ('system', 'user')]
        tokens = tokenizer.apply_chat_template(messages, tokenize=True,
            add_generation_prompt=True, enable_thinking=False)
        response = list(stream_generate(model, tokenizer, tokens, max_tokens=200,
            sampler=make_sampler(temp=0.75),
            logits_processors=[Composition(job['fields'])]))
        raw = ''.join(part.text for part in response)
        reply = dict(raw=raw, finish=response[-1].finish_reason)
        if key:
            reply['user'] = job['user']
        print(json.dumps(reply), file=out, flush=True)
        if key:
            history.append(json.loads(raw)[key])
        print(folder.name, job['product'], job['seed'], job['mode'], raw, flush=True)
        if response[-1].finish_reason != 'stop':
            sys.exit('Incomplete output preserved in trial log')
