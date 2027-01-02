# RoarTransfer · instructions for Claude Code

Start every session by reading HANDOVER.md (where things stand and the next job). README.md describes every feature.

- Owner: Alex Konstantinidis, film director (The Mad Lions, Athens), not a developer. Talk to him in Greek, friendly and
  concrete, no generalities, never em dashes. The site's own text is English, with Greek as a choice.
- Before writing code for anything new or anything that changes how it looks, say in one or two plain sentences what
  will change and where, and start after his yes. Only what he asked; an idea of your own goes in the reply as a question.
  A plain fix of something broken he points at is made at once.
- Never a word with an underline as a button: real buttons only (a glass pill or a round glass icon).
- Edit the readable files, run `sh build.sh`, test with `dev/tests/` on a computer and at 390 px, then push the branch,
  open a PR, wait for the green check and merge it yourself.
- Never ask for, paste or commit credentials. Never download real people's files to test.
- At the end of a session update HANDOVER.md (date, what changed, what is open) and README.md if a feature changed.
