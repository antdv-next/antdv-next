---
title: Introducing Vane - A Workbench Where Coding Agents Work as a Team
datetime: 2026-12-19
author: aibayanyu20
---

Today we would like to introduce a new project from the Antdv Next team: **[Vane](https://vane.antdv-next.com)**, an open-source, local-first workbench for multiple coding agents.

If you use Claude Code, Codex or other coding agents side by side, this may sound familiar: three or four terminal windows are open, one agent is changing the backend, another is writing tests, and a third has been waiting ten minutes for you to approve a permission. When you want Codex to look at what Claude Code just wrote, you copy the context over yourself.

At that point, the one passing messages, splitting up work and tracking progress is you. That is the part Vane wants to take over.

<img src="https://vane.antdv-next.com/assets/hero-real.webp" alt="The Vane workbench: conversations grouped by working directory on the left; the plan, operation chain and change summary on the right" width="2720" height="1700" style="width: 100%; height: auto; border-radius: 12px" />

## Bring the Agents You Already Have {#agents}

Vane is not another agent. It connects to the agents already on your computer through the [Agent Client Protocol (ACP)](https://agentclientprotocol.com). Claude Code, Codex, Qoder, Antigravity, OpenCode, Grok Build, Command Code, Pi, Oh My Pi and CodeBuddy are supported out of the box, and you can add custom agents too.

<VaneAgents></VaneAgents>

You keep signing in the way you always have and using the models you already use. There is no extra account to create.

## Spaces: Turn Agents Into a Team {#spaces}

Collaboration spaces are where Vane is at its most "multi-agent". A space looks like a group chat, and its members are Bots you create.

Each Bot has its own role and long-term memory, and can use a different underlying agent and model. For example, Claude Code can handle the implementation, Codex can review it, and another member can focus on tests.

### A Lead Splits the Work {#leader}

Every space has a lead, the agent tagged "Lead" in the animation above. You describe the goal in the chat; the lead breaks it down, assigns the pieces to suitable members, and sums up once the results are in. You can also `@` a member directly and skip the lead.

The lead assigns work mainly by each member's specialty. Since every member has its own agent and model, you can put a stronger model on the hard parts and a faster one on the simple parts, as long as you spell out who does what in the member descriptions or the space charter.

Say you post this in a space:

> Add an export feature to the order list. It must not freeze the page with large data sets, and it needs tests.

A typical run looks like this:

1. The lead notices that "large data sets" is vague, so it first asks you about the volume and whether the export belongs on the frontend or the backend
2. Once you decide, it assigns the API, the page and the tests to three members
3. The members work on their own parts, and can hand over directly when someone else needs to step in
4. The lead collects the results and tells you what is done and what still needs your decision

We gave the lead one firm rule: when a key requirement is missing, ask first instead of inventing a default and carrying on. If you want tighter control, turn on confirmation before dispatch. Every dispatch then pauses until you pick the tasks to run, or reject it with notes.

### Keeping Agents Out of Each Other's Way {#isolation}

The biggest risk of several agents editing one repository is that they overwrite each other. Vane does two things about it:

- **Isolated directories**: when tasks are dispatched in parallel in a Git repository, each member gets its own Git worktree and branch
- **Claims**: a member can declare the file or task it is working on, and anyone else who tries to claim the same one is refused

The number of consecutive handovers between agents is also capped, so they cannot go back and forth forever.

### Remembering How the Team Works {#memory}

Each space has a charter (`SOUL.md`) and a shared memory (`MEMORY.md`). Both are plain Markdown files you can open and edit at any time, and a good place for API conventions, technical choices and conclusions from past investigations. A space can hold several topics, and starting a new one does not mean explaining the background all over again.

## See Every Step {#transparent}

The more agents you have, the more you need to know what they actually did.

In Vane, thoughts, plans, tool calls and terminal output unfold step by step, and code changes appear as line-level diffs. When a turn ends, you also get a summary of the files it changed.

<img src="https://vane.antdv-next.com/assets/trace-diff-real.webp" alt="A line-level code diff expanded inside the operation chain" width="2720" height="1700" style="width: 100%; height: auto; border-radius: 12px" />

Operations that need permission appear above the input box for you to allow or deny. There are three levels, which you can switch at any time: ask every time, approve automatically, and full access.

## Useful With a Single Agent Too {#single}

Not everything needs a team. Vane also helps in everyday one-to-one conversations:

- **Switch agents midway**: move from Claude Code to Codex in the same conversation, and the earlier context is handed over
- **Built-in code area**: the file tree, search, editor and terminal sit right next to the chat
- **Import past sessions**: scan and import history from local agents such as Claude Code and Codex
- **Approve from your phone**: scan a code to pair, then follow progress and handle permission requests away from your desk, over an end-to-end encrypted connection
- **Scheduled tasks**: let a Bot run checks or write summaries at a fixed time or interval

Conversations and settings are stored as JSON files on your own computer, with no cloud account. Keep in mind that each agent still calls its model service in its own way, under its own terms.

## Antdv Next in Practice {#built-with-antdv-next}

Vane's interface is built with Vue 3, [Antdv Next](https://antdv-next.com) and [Antdv X](https://github.com/antdv-next/x). Streaming output, long conversations, complex popups and light and dark themes are all things it deals with every day.

If you are building an AI application with Vue, its [source code](https://github.com/antdv-next/vane) can serve as a complete reference.

## Getting Started {#getting-started}

1. Download an installer from [GitHub Releases](https://github.com/antdv-next/vane/releases/latest). macOS (Apple silicon and Intel), Windows x64 and Linux x64 are supported
2. Make sure you have Node.js 22 or later, and at least one coding agent that is already signed in
3. Open Vane, choose a working directory and start your first conversation

On macOS and Linux, you can also install it from the command line:

```bash
curl -fsSL https://github.com/antdv-next/vane/releases/latest/download/install.sh | sh
```

To try a collaboration space, we suggest starting with two Bots, one that writes and one that reviews, and a small task.

## Current Status {#status}

Vane is still in its **early 0.0.x stage** and changes quickly. A few things to know in advance:

- The interface is only available in Chinese for now
- Changes that members make on their own branches cannot be merged from the interface yet; you need to use Git
- Running several agents at once uses more of your quota, so a single agent is often the better deal for small tasks
- Read through the changes yourself before you ship. Agents reviewing each other does not replace your judgment

We are still working out what good multi-agent collaboration looks like, and would love to hear how you would set up your own team of agents. If you have ideas or run into problems, please open an [issue](https://github.com/antdv-next/vane/issues) or send a [PR](https://github.com/antdv-next/vane/pulls).

- Website: [vane.antdv-next.com](https://vane.antdv-next.com)
- Repository: [antdv-next/vane](https://github.com/antdv-next/vane)
- License: MIT
