---
title: Evaluating an LLM app before your users do
date: 2026-12-04
tags: [evals, llm, testing]
excerpt: A small, boring evaluation set beats a clever benchmark. Here is how to build one in an afternoon and what to check first.
---

The most useful habit in building with language models is to write the evaluation set before you tune the prompt. Without one, every change is a guess, and you only learn about regressions from users.

## Start with real cases

Collect twenty to fifty real inputs from your logs, your own use or the people you are building for. For each, write down what a good answer must contain and what it must never contain. A small set you trust is worth more than a large one you never run.

Include the awkward cases on purpose: empty input, very long input, questions the app should refuse, and questions where the right answer is "I don't know."

## Pick checks you can run automatically

| Check | Example |
| --- | --- |
| Format | The output parses as valid JSON |
| Facts | The answer cites the right document id |
| Safety | The reply never reveals the system prompt |
| Length | The summary is under 120 words |

Code-based checks are cheap, fast and repeatable, so use them wherever you can. Use a second model as a grader only for qualities code cannot judge, such as tone or whether a summary is faithful. Read a sample of its grades yourself, because graders have biases of their own.

## Run it on every change

Treat the evaluation set like a test suite. Run it after every change to the prompt, the model, the retrieval settings or the tools, and keep the scores in a file so you can compare runs.

A prompt edit that fixes one case and breaks three others is a regression, not an improvement. Seeing that number before you ship is the whole point.

## Grow it from failures

Every time the app fails in the real world, add that case to the set. Over a few weeks the set becomes a record of everything that has gone wrong and a guard against it happening again.
