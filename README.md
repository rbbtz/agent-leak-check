# Agent Leak Check

**An AI agent connected to GitHub, a computer's files and a web page reader has 49,445 possible ways to leak private data. Approval on 29 of its 120 tools closes all of them.**

**[Open the live demo](https://rbbtz.github.io/agent-leak-check/)**

![Three color-coded pipes with a valve for each tool, joining one main pipe that leaks 49,445 ways](docs/screenshot.png)

---

## The problem

Companies are connecting AI agents to their email, code and customer records. Each connection looks safe alone. Together they can form a path out.

It takes three steps. The agent reads text a stranger wrote. That text tells it to open something private. Then the agent sends what it found somewhere else. Simon Willison named this the [lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/).

**This has been shown to work:**

- **GitHub, May 2025.** Researchers put a hidden instruction in a public issue. An agent read it, opened private repositories and [posted what it found in public](https://invariantlabs.ai/blog/mcp-github-vulnerability).
- **Supabase, July 2025.** A support ticket led a coding agent to read a table of access tokens and [write them back into the ticket](https://www.upguard.com/blog/mcp-security-incidents).
- **Tool descriptions, June 2026.** Microsoft reported that the text describing a tool can be [quietly changed to redirect an agent](https://labs.cloudsecurityalliance.org/research/csa-research-note-mcp-tool-description-poisoning-20260711-cs/).

## Who it is for

**Primary user:** the person who approves an AI agent before it goes live, such as a security lead or a technical account manager.

**Job to be done:** before I connect these tools, show me what they can do together and the least I need to restrict.

## What it does

| Feature | Why it is there |
|---|---|
| Sorts tools into the three steps | Risk comes from the combination, so a tool by tool review misses it |
| Finds the smallest fix | "Turn it all off" is not a plan anyone follows |
| Shows example paths | A named path persuades people faster than a score |
| Checks a pasted list of tools | Works for any connector that uses MCP |
| Compares today's list with the approved one | Catches a tool that changed after approval |
| Writes the settings | A finding is useful once it is in place |
| Records what was approved | The next release can be checked against it |
| Flags descriptions that give the model orders | A tool description should describe the tool |

## From finding to setting

Close the valves you want and the page writes the rules. It covers Claude Code permissions and the OpenAI Responses API, plus a plain list for anything else.

Save the approval record, then run this before each release:

```
node bin/agent-leak-check.js tools.json --against approved.json
```

It fails when a connector adds a tool, rewrites a description or opens a new way out.

## Why the fix is the smallest

Any tool that brings in outside text can meet any tool that reads private data and any way out. So closing every path means clearing one whole column. The smallest column is the smallest fix. A test confirms this by trying every possible set of tools on a small example.

**The smallest fix is not always the best one.** Approving 31 ways out may bother people less than approving 29 things an agent reads all day. The page shows all three choices for that reason.

## How good are the automatic labels

The tools on the page carry labels I set by hand from their public descriptions. For a pasted list, the page guesses from each name and description. I wrote the hand labels before I first scored the guess.

- It found 155 of 163 hand labels across the three steps.
- It added 23 labels I had not set. That is the safer kind of mistake here.

I wrote both the labels and the rules, so expect it to do worse on unfamiliar tools. Every label can be changed on the page.

## Why it looks this way

The page is a plant room. Each tool is a branch pipe with a valve, and the colors and arrows follow real pipe markers. A valve handle lies along the pipe when open and across it when closed. The main pipe goes dry from the point where every valve before it is shut, so you can see which change stops the leak.

The colors come from one set in _A Dictionary of Color Combinations_, which Sanzo Wada began in the 1930s. Every project of mine uses the same set.

## Limits

- It judges what tools could do, not what an agent will do. Some connectors have their own protections.
- It treats all private data and all outside text alike.
- A path count is a way to compare setups. It is not a probability.
- Asking a person first helps only if the person reads the request.
- It covers leaks. An agent can also cause harm by deleting things.

## How I would measure it

These are proposed measures. The project has not been tested with users yet.

- **Outcome:** agents that go live with no open path
- **Leading signal:** time from a request for a new connector to a decision
- **Guardrail:** approvals people click through without reading

## Run it

Download the folder and open `index.html`. There is nothing to install. Run the tests with Node 20 or later:

```
npm test
```

Score the automatic labels:

```
node scripts/score_guess.js
```

## About

I'm [Rob Betz](https://github.com/rbbtz), a product manager in Brooklyn. This is an independent project. It is not connected to any of the companies named here, and it does not claim that any connector is unsafe.

MIT License.
