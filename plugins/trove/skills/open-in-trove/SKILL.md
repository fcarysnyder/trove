---
name: open-in-trove
description: |
  Open files in the Trove desktop app (macOS) without taking focus. Use when the user says "open in
  Trove", "open it in Trove", "show me in Trove", or answers yes to "Open in Trove?". Opens one file,
  several files from one folder in one window, and asks which folder when the files span several.
  Does nothing to the files themselves.
---

# Open in Trove

Trove is a Mac app that reads and reviews markdown and HTML. Open files with:

```sh
open -g -a Trove <file> [<file> ...]
```

`-g` keeps Trove behind the app the user is in: each file waits in its window and Trove's Dock icon
counts it until the user switches to Trove. Never drop `-g`, even to "show" the user something.

## Which files

The files the user means: the ones they name, else the ones you wrote or changed this turn, else
the ones they last asked about. Only the doc types Trove opens: `.md`, `.mdx`, `.html`, `.txt`.

- **One file:** open it.
- **Several files in one folder or one repository:** open them in one `open -g -a Trove` call. They
  land in that folder's window, one after another.
- **Files in several repositories, or folders that are not one inside another:** ask which with one
  short question that lists them by folder, then open the chosen ones. Opening them all would put a
  window per folder behind the user's work.

Open each file at its absolute path. Then say in one line what you opened, without a link to Trove.

## When it fails

`open` exits non-zero with "Unable to find application named 'Trove'" when the app is not installed:
say so in one line and offer the `markdown-editor` skill instead, which serves the same page in the
browser. On Linux or Windows there is no app: use the `markdown-editor` skill.

## Asking first

This skill opens files when asked. Whether to offer it after writing a doc is the user's choice and
lives in their own instructions (the README's "Open docs in Trove" section has a line to copy); when
they have it, end the turn with "Open in Trove?" as the closing question, and on yes, use this skill.
