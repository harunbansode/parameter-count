---
title: How attention works, without the hand-waving
date: 2026-12-06
tags: [transformers, llm, fundamentals]
excerpt: Every token asks a question, every token offers a key, and the best matches get to pass information along. A walk through the mechanism in a few lines of code.
---

Attention is the part of a transformer that lets each token look at the other tokens in the sequence and decide which ones matter for its own meaning.

## Queries, keys and values

Each token is turned into three vectors:

- a **query**: what this token is looking for
- a **key**: what this token offers to others
- a **value**: the information it passes on if it is chosen

The score between two tokens is the dot product of one token's query with the other's key. Scores go through a softmax so they sum to 1, and the output for each token is the weighted sum of the values.

## In code

```python
import numpy as np

def attention(Q, K, V):
    d = Q.shape[-1]
    scores = Q @ K.T / np.sqrt(d)
    weights = np.exp(scores - scores.max(-1, keepdims=True))
    weights /= weights.sum(-1, keepdims=True)
    return weights @ V
```

Dividing by the square root of the dimension keeps the scores from growing with vector size. Large scores would push the softmax toward putting almost all its weight on one token, which makes training harder because the gradients become very small.

Subtracting the row maximum before exponentiating does not change the result. It only prevents numeric overflow.

## What a real model adds

A real transformer runs many of these attention computations in parallel, called heads, each with its own learned projections. Language models also apply a mask so a token can only attend to the tokens before it, which is what lets them generate text one token at a time.

## Why it matters for cost

Every token is compared with every other token, so the work grows with the square of the sequence length. That is why long context windows are an engineering problem and not just a setting, and why so much research goes into making attention cheaper.
