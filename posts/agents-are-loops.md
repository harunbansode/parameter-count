---
title: An AI agent is a loop with tools
date: 2026-12-08
tags: [agents, tool-use, llm]
excerpt: Strip away the frameworks and an agent is a model, a list of tools and a loop. Here is the whole idea in about thirty lines.
---

The word agent covers a lot of ground, but the core pattern is small. A model is given a task and a set of tools. It decides whether to answer or to call a tool. If it calls one, your code runs it and feeds the result back. This repeats until the model produces a final answer.

## The loop

This sketch uses a placeholder `call_model` function. The details of the request and response differ between providers, but the shape is the same:

```python
def run_agent(task, tools, call_model, max_steps=8):
    messages = [{"role": "user", "content": task}]

    for step in range(max_steps):
        reply = call_model(messages, tools)

        if not reply.tool_calls:
            return reply.text  # the model gave a final answer

        messages.append(reply.as_message())
        for call in reply.tool_calls:
            try:
                result = tools[call.name](**call.arguments)
            except Exception as err:
                result = f"Tool failed: {err}"
            messages.append({
                "role": "tool",
                "id": call.id,
                "content": str(result),
            })

    return "Stopped: step limit reached."
```

## What the tools are

A tool is an ordinary function plus a description the model can read: its name, what it does and what arguments it takes. Search, a calculator, a database query and a file reader are all just functions. The model never runs anything itself. It asks, and your code decides whether and how to run it.

## What makes agents fail

- **No step limit.** A model can get stuck repeating the same call. Always cap the number of steps.
- **Vague tool descriptions.** If two tools sound alike, the model will pick the wrong one. Write descriptions the way you would for a new colleague.
- **Hidden errors.** If a tool fails and the model never hears about it, it will guess. Return the error text as the result, as the sketch does.
- **Too much power.** A tool that can delete data or spend money should ask for confirmation or run in a restricted mode. Decide what the agent must not do before you decide what it can do.
- **Long histories.** Every step adds to the conversation, which costs tokens and can crowd out the original task.

## A good first agent

Pick a task with a clear finish line and two or three safe tools, for example answering a question by searching a folder of notes and reading the matching files. Log every tool call. Reading those logs is the fastest way to learn how your agent actually behaves.
