---
title: "Linux Doesn't Hold Your Hand (And That's the Point)"
date: 2026-12-04
tags: [linux, tech]
popular: 0
cover: "/images/linux-cover.png"
summary: Nobody needs to know Linux before using it, and a small CPU-scheduling project taught me why it trusts you anyway.
---

A while back I was chatting with someone about Linux, and they told me something that stuck. Linux is made assuming the user already knows how it works, and that affects whatever you try to contribute to it.

I've been thinking about that ever since.

## The "you know what you're doing" vibe

If you've used Linux, you know the feeling. You type a command and it just runs. No "are you sure?" and no friendly popup. Delete the wrong folder and it's gone. Linux assumes you meant it.

![Linux terminal showing command-line operations](/images/linux-terminal.png)

The docs assume you've read the docs. The forums assume you searched first. It's less "welcome, let me show you around" and more "here are the keys, don't crash it."

## So do you need to know Linux before using it?

Nope.

![Linux operating system architecture](/images/linux-architecture.png)

Millions of people use Linux every day without realizing it. Your phone probably runs it, and so do the servers behind half your apps. Lots of people run Ubuntu on a laptop just to browse and watch videos.

I think that quote is really about contributing, not using. Using Linux is open to everyone. But when you change something thousands of people rely on, it expects you to understand what you're touching first.

## Nobody starts out knowing it

Nobody knows all of Linux, not even people who've used it for twenty years. You learn by poking around, breaking things, and googling errors at 2 AM.

That's how my own project started. I got curious about what Linux does when too many programs fight for the CPU at once. By default it's fair: everyone gets an equal turn. That sounds nice, but it means a quick, interactive task can get stuck waiting behind a program that hogs a whole core and never lets go.

[A quick task waiting behind a CPU hog](https://docs.kernel.org/scheduler/sched-design-CFS.html)

So I wrote a small kernel module called `adaptive_sched`. It's basically a tiny babysitter. Every half a second it checks what's running, spots the hogs, and if the CPU is overloaded, it lowers their priority (nice 19) so everything else gets served first. When things calm down, it puts everything back.

![The four steps adaptive_sched follows](/images/adaptive-sched-flow.png)

[The four steps adaptive_sched follows](https://docs.kernel.org/filesystems/proc.html)

I didn't understand most of this at the start. I just opened `/proc`, a folder that's a live window into what your system is doing, and watched processes squabble. I understood it because I started, not before.

![Linux proc filesystem and process monitoring](/images/proc-monitor.png)

## Linux trusts you (and my project does too)

Here's my favorite part. I made `adaptive_sched` leave alone any process whose priority a human set on purpose. If you chose that value yourself, the module assumes you knew what you were doing.

Which is exactly how Linux treats you. It trusts you, hides nothing, and lets you look at everything, change it, break it, and fix it again.

## Did it actually work?

Yes, and I was kind of shocked. Average waiting time for interactive tasks dropped from 8.4 ms to 0.24 ms. The hogs only slowed down by about 3%, so nobody got starved. For a small module on a normal Ubuntu VM, I'll take it.

![Waiting time with and without adaptive_sched](/images/scheduler-comparision.png)

[Waiting time with and without adaptive_sched](https://docs.kernel.org/scheduler/sched-eevdf.html)

## So, should you try it?

Absolutely. Spin up a virtual machine so you can't hurt anything, mess around, and break stuff on purpose. You don't need to know everything on day one, just be curious enough to keep going.

That's really all Linux asks of you.