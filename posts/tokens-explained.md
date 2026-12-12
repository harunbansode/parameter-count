---
title: Tokens, explained: why your prompt costs what it costs
date: 2026-12-12
tags: [llm, tokens, fundamentals]
excerpt: Language models do not read words or letters. They read tokens, and almost every limit and price you meet is counted in them.
---

Every language model API bills you in tokens, limits you in tokens and slows down in proportion to tokens. If you build with these models, tokens are the unit you will be doing arithmetic in.

## What a token is

A tokenizer splits text into pieces from a fixed vocabulary, usually a few tens of thousands to a couple of hundred thousand entries. Common words are often a single token. Rarer words are split into several pieces, and unusual strings such as ids, hashes or minified code can break down almost character by character.

The exact split depends on the model family, so the same sentence can have a different token count on two different models.

## A rough rule for English

For ordinary English prose, a token is roughly four characters, or about three quarters of a word. That makes 1,000 tokens about 750 words. Treat it as an estimate for budgeting, not a measurement:

```python
def rough_tokens(text: str) -> int:
    return max(1, round(len(text) / 4))

print(rough_tokens("Tokens are the unit you will be doing arithmetic in."))
```

Text in other languages, source code and structured data like JSON often use more tokens per character than English prose. If you need an exact number, use the tokenizer or token-counting endpoint that belongs to the model you are calling.

## Where tokens show up

- **Price.** Providers typically charge separately for input tokens and output tokens, and output tokens usually cost more.
- **Context window.** The window is the maximum number of tokens the model can handle in one request, and it usually has to hold your prompt, any retrieved documents, the conversation so far and the reply.
- **Latency.** Reading the prompt is fast compared with generating the reply, which happens one token at a time. Long outputs are slow outputs.

## What to do with this

1. Measure your real prompts with the model's own tokenizer before you estimate a bill.
2. Cut what the model does not need. A long system prompt repeated on every request is a cost you pay every time.
3. Ask for the format you need. A reply constrained to a short answer is cheaper and faster than a free-form essay.
4. Watch the total, not only the prompt. A conversation that resends its full history grows with every turn.

Counting tokens is the first step in making an AI feature predictable, in both cost and speed.
