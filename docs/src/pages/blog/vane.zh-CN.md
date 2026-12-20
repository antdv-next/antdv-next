---
title: Vane 来了：让多个编程 Agent 在一个工作台里协作
datetime: 2026-12-19
author: aibayanyu20
---

今天想向大家介绍 Antdv Next 团队的新项目 —— **[Vane](https://vane.antdv-next.com)**，一个开源、本地优先的多 Agent 编程工作台。

如果你平时同时在用 Claude Code、Codex 或者别的编程 Agent，大概遇到过这样的场景：开着三四个终端窗口，一个在改后端，一个在写测试，还有一个停在权限确认上，等了你十分钟。你想让 Codex 看看 Claude Code 刚写的代码，只能自己把上下文复制过去。

这时候，负责传话、分工和盯进度的人其实是你。Vane 想接过去的就是这部分工作。

<img src="https://vane.antdv-next.com/assets/hero-real.webp" alt="Vane 工作台：左侧是按工作目录分组的会话，右侧是执行计划、操作链与改动汇总" width="2720" height="1700" style="width: 100%; height: auto; border-radius: 12px" />

## 用你已经装好的 Agent {#agents}

Vane 本身不是一个新的 Agent。它通过 [Agent Client Protocol（ACP）](https://agentclientprotocol.com) 连接你电脑上已有的 Agent，目前内置支持 Claude Code、Codex、Qoder、Antigravity、OpenCode、Grok Build、Command Code、Pi、Oh My Pi 和 CodeBuddy，也可以添加自定义 Agent。

<VaneAgents></VaneAgents>

你原来怎么登录、用什么模型，在 Vane 里还是一样，不需要再注册一个账号。

## 协作空间：把 Agent 组成一个小组 {#spaces}

协作空间是 Vane 里最能体现“多 Agent”的功能。它的样子像一个群聊，群里的成员是你创建的 Bot。

每个 Bot 有自己的角色设定和长期记忆，也可以选择不同的底层 Agent 和模型。比如让 Claude Code 负责实现，让 Codex 负责审查，再安排一个成员专门写测试。

### 由超管分工 {#leader}

每个空间有一位“超管”，也就是上面动图里的主控。你在群里说出目标，超管负责拆解任务、派给合适的成员，等结果回来后再汇总给你。也可以直接 `@` 某个成员，跳过超管单独提问。

超管主要看成员的专长来派活。每个成员都能单独选 Agent 和模型，所以你可以让能力更强的模型负责难的部分，让更快的模型处理简单的活，只要在成员简介或空间章程里写清楚分工。

假设你在空间里发了这样一句话：

> 给订单列表加上导出功能，大数据量下不能卡住页面，补好测试。

一次典型的协作大致是这样：

1. 超管发现“大数据量”没有说清楚，先 `@你` 确认量级，以及导出放在前端还是后端
2. 你拍板之后，超管把接口、页面和测试分别派给三个成员
3. 成员各自执行，遇到需要别人接手的地方，可以直接移交给对方
4. 超管收齐结果，告诉你完成了什么、还有哪些地方要你决定

我们给超管定的规矩是：需求里缺少关键前提时，先问你，不要自己编一个默认答案往下做。如果想管得更细，可以打开“派发前需我确认”，每次派发都会先停下来，由你勾选要执行的任务，或者驳回并写明修改意见。

### 避免互相踩到代码 {#isolation}

几个 Agent 同时改一个仓库，最怕的是互相覆盖。Vane 在这里做了两件事：

- **隔离目录**：在 Git 仓库里并行派发任务时，每个成员会分到独立的 Git Worktree 和分支
- **认领文件**：成员可以声明自己正在编辑的文件或任务，别人再来认领同一份就会被拒绝

Agent 之间的连续移交也有次数上限，避免它们你来我往停不下来。

### 记住团队的约定 {#memory}

每个空间有一份章程（`SOUL.md`）和一份共享记忆（`MEMORY.md`），都是普通的 Markdown 文件，你可以随时打开修改。接口约定、技术选型、已经排查过的结论都可以记在里面。同一个空间下可以开多个话题，换个话题也不用从头交代背景。

## 每一步都能看见 {#transparent}

Agent 越多，越需要知道它们到底做了什么。

在 Vane 里，思考过程、执行计划、工具调用和终端输出都会按步骤展开，代码改动直接显示为行级 Diff。一轮结束后，还会汇总这次改了哪些文件。

<img src="https://vane.antdv-next.com/assets/trace-diff-real.webp" alt="操作链中直接展开的行级代码 Diff" width="2720" height="1700" style="width: 100%; height: auto; border-radius: 12px" />

需要授权的操作会显示在输入框上方，由你允许或拒绝。权限分为三档：每次确认、自动批准和完全访问，可以随时切换。

## 只用一个 Agent，也用得上 {#single}

不是每件事都需要一个小组。日常的单人对话里，Vane 也有一些顺手的能力：

- **中途换 Agent**：在同一个对话里从 Claude Code 切到 Codex，之前的上下文会一起交接过去
- **内置代码区**：文件树、搜索、编辑器和终端都在旁边，不用来回切窗口
- **导入历史会话**：可以扫描并导入 Claude Code、Codex 等本机 Agent 的历史记录
- **手机远程审批**：扫码配对后，离开电脑也能查看进度、处理权限请求，连接端到端加密
- **定时任务**：让 Bot 按固定时间或间隔执行巡检、总结这类工作

会话和设置以 JSON 文件保存在你自己的电脑上，没有云端账号。需要注意的是，各个 Agent 仍会按自己的方式请求模型服务，这部分以它们各自的条款为准。

## 它也是 Antdv Next 的一次实战 {#built-with-antdv-next}

Vane 的界面是用 Vue 3、[Antdv Next](https://antdv-next.com) 和 [Antdv X](https://github.com/antdv-next/x) 写的。流式输出、长会话、复杂的弹层和深浅主题，这些场景在 Vane 里每天都会用到。

如果你也在用 Vue 做 AI 应用，它的[源码](https://github.com/antdv-next/vane)可以作为一个完整的参考。

## 快速开始 {#getting-started}

1. 在 [GitHub Releases](https://github.com/antdv-next/vane/releases/latest) 下载安装包，支持 macOS（Apple 芯片与 Intel）、Windows x64 和 Linux x64
2. 确认电脑上有 Node.js 22 或更高版本，以及至少一个已经登录的编程 Agent
3. 打开 Vane，选择工作目录，开始第一次对话

macOS 和 Linux 也可以用命令安装：

```bash
curl -fsSL https://github.com/antdv-next/vane/releases/latest/download/install.sh | sh
```

想试试协作空间的话，建议先建两个 Bot，一个负责写，一个负责审，从一个小需求开始。

## 当前状态 {#status}

Vane 目前还处于 **0.0.x 的早期阶段**，更新很快，有几点需要提前说明：

- 界面目前只有中文
- 协作空间里，成员在独立分支上的改动还不能在界面上一键合并，需要用 Git 处理
- 多个 Agent 同时工作会消耗更多额度，小任务用单个 Agent 往往更划算
- 交付前请自己看一遍改动，Agent 互相审查不能代替你的判断

我们自己也还在摸索多 Agent 协作怎样才算顺手，很想知道你会怎么安排自己的 Agent 小组。有想法或者遇到问题，欢迎通过 [Issue](https://github.com/antdv-next/vane/issues) 告诉我们，也欢迎直接提交 [PR](https://github.com/antdv-next/vane/pulls)。

- 官网：[vane.antdv-next.com](https://vane.antdv-next.com)
- 仓库：[antdv-next/vane](https://github.com/antdv-next/vane)
- 协议：MIT
