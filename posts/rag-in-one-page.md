---
title: Retrieval-augmented generation in one page
date: 2026-12-10
tags: [rag, embeddings, llm]
excerpt: RAG gives a model the right documents before it answers. The idea is simple. Most of the work, and most of the failures, are in the retrieval step.
---

A language model only knows what was in its training data and what you put in the prompt. Retrieval-augmented generation, or RAG, closes that gap: before the model answers, you look up relevant text from your own documents and include it in the prompt.

## The pipeline

1. **Split** your documents into chunks.
2. **Embed** each chunk, turning it into a vector of numbers that captures its meaning.
3. **Store** the vectors in an index.
4. At question time, **embed the question**, find the nearest chunks, and **put them in the prompt**.

The retrieval core is a few lines. This sketch assumes you have an `embed` function that returns a vector for a piece of text:

```python
import numpy as np

def top_k(question, chunks, chunk_vectors, embed, k=4):
    q = embed(question)
    # cosine similarity between the question and every chunk
    sims = chunk_vectors @ q / (
        np.linalg.norm(chunk_vectors, axis=1) * np.linalg.norm(q)
    )
    best = np.argsort(-sims)[:k]
    return [chunks[i] for i in best]

def build_prompt(question, passages):
    context = "\n\n".join(passages)
    return (
        "Answer using only the context below. "
        "If the answer is not there, say so.\n\n"
        f"Context:\n{context}\n\nQuestion: {question}"
    )
```

## Where it breaks

Most bad RAG answers are retrieval failures, not model failures.

- **Chunks that are too small** lose the surrounding context. Chunks that are too large bury the useful sentence and waste tokens.
- **Questions that do not look like the documents.** A short question and a long technical passage can sit far apart in embedding space even when one answers the other.
- **Exact terms.** Embeddings capture meaning but can miss product codes, error numbers and names. Many systems combine vector search with keyword search for this reason.
- **The answer is spread across documents.** Taking the top few chunks will not help if the answer needs several pieces that never appear together.

## How to improve it

Start by looking at what was retrieved for a set of real questions. If the right passage is not in the top results, no prompt will fix that. Then adjust chunk size, add keyword search alongside vectors, and consider reranking the top results with a second model before they reach the prompt.

Keep a small set of questions with known correct sources and check retrieval against it every time you change something.
