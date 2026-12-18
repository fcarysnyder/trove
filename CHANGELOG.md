# Changelog

All notable changes to Trove are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and Trove uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Release notes on GitHub are generated from this file, so each version's
summary paragraph and sections are what readers see there.

## [Unreleased]

## [0.13.2] - 2026-12-18

Unsaved edits and an agent's changes to the same file now merge instead of making you pick one, and Trove's icon is bigger.

### Changed

- The app icon's T is bigger, so Trove fills its tile like the other icons in the Dock and app switcher.

### Fixed

- Trove's icon no longer shows as colored static at small sizes, such as Finder lists, on non-Retina displays.
- In a folder, when the agent changes a file you have unsaved edits in, its changes now appear right away with yours kept, and Save writes both. Only when you both changed the same passage does Trove ask, and only about that passage.

## [0.13.1] - 2026-12-17

"Connect your agents" now shows once per install instead of in every window without an agent.

### Changed

- "Connect your agents" shows once, in the first window without an agent after a new install, instead of in every such window. The top bar's Connect button still opens the setup.

## [0.13.0] - 2026-12-17

Say "open in Trove" and Claude opens the docs it just wrote in the desktop app, without pulling Trove in front of your work.

### Added

- An `open-in-trove` skill: say "open in Trove" and Claude opens the docs it wrote in the desktop app, in the background. Several files from one folder share a window; files across repositories get a question first. The README has a line for your `CLAUDE.md` to have Claude offer it after every doc.

## [0.12.1] - 2026-12-16

A doc an agent opens in Trove no longer pulls Trove in front of what you're doing.

### Fixed

- A file opened in the background (`open -g -a Trove`, how agents hand over a finished doc) no longer brings Trove to the front. It waits behind your other apps with a count on the Dock icon until you switch to Trove.

## [0.12.0] - 2026-12-16

Starting Claude from Trove now picks up the conversation you had in that folder instead of opening a new one each time, and only one agent works on a Trove at once. Activity follows that agent wherever it runs, and now also shows when Claude is waiting in Trove's terminal before it has connected, such as asking whether you trust a new folder. A new Agent category in Settings holds where agents start and their permission mode.

### Added

- Activity shows "Claude Code is waiting in the terminal" with what the terminal is asking, such as whether you trust a folder, when Claude is waiting before it has connected to Trove. The terminal opens on its own, and Open terminal takes you there. Pressing a key clears it.
- Settings has an Agent category: whether the Trove plugin is installed (with Add to Claude), where agents start, and the permission mode.
- The Start menu lists where agents start (Trove, Terminal, iTerm…) under Claude Code and Codex. The terminal pane's Start reads Start here when agents start somewhere else.

### Changed

- Starting Claude from Trove resumes the session you had in that folder, across new windows and app restarts, instead of starting a new one. If that session is still open in another terminal, Trove starts a copy of it with the same history.
- One agent handles a Trove at a time. When another agent attaches, the one before it stops taking your comments and says so.
- Activity shows what the attached agent does in Terminal, iTerm or the Claude app, not only in Trove's own terminal, and leaves out other Claude sessions in the same folder.
- A turn that only compacted the conversation reads "Compacted the conversation" in Activity.
- Activity's action buttons are smaller, in step with the text around them, and the terminal header always shows the agent's full name and state.

## [0.11.1] - 2026-12-03

Files no longer holds on to reviews that are over. Committed and Rejected clear once the base has your work, so back on an up-to-date main both are empty, and you can discard a rejected file yourself.

### Added

- Discard on a rejected file deletes its saved changes for good, so it leaves the Rejected list.

### Fixed

- Rejected in Files no longer keeps a file after its review is over: once the base moves under your checkout (you pull main, or push the work), the rejected changes are dropped.
- Committed in Files no longer keeps every file you ever reviewed. A file stays there only while your branch is ahead of its base by the commit; once the base has it (merged or pushed), it leaves the list. A file committed straight to the default branch of a repository with no remote leaves as soon as it is committed.

## [0.11.0] - 2026-12-03

Activity now tells you when the agent is waiting on you: its questions, the command it wants permission to run, and its replies show as the latest event, one click from the agent's chat. HTML previews can show your page at phone, laptop or any size you drag, and you can box part of a page to comment on it.

### Added

- When the agent asks you something, needs permission or replies, Activity shows it as the latest event with Answer in chat (or Open in chat), which opens the agent's terminal (so does clicking anywhere on the event). When the agent asks several questions at once the event lists them all, and a permission request shows the command it wants to run.
- HTML previews have a Box tool (R) for dragging a rectangle around part of the page, beside the Lasso (L).
- HTML previews render at Phone (iPhone, 393×852), Desktop (14" MacBook, 1512×982) or Responsive size; drag a Responsive preview's right or bottom edge to resize it.

### Changed

- The "Replied" and "Question" chip in the Agent header is gone; what it showed is in Activity.
- A turn's status (Working, Has a question, Interrupted…) comes first on its time and steps line, and a turn waiting on you keeps a plain icon.
- Activity follows new events as they arrive and shows a button to jump back to the latest once you scroll up; a turn's steps and the comments it was sent read as a list.
- In the HTML toolbar, using the page has the arrow icon, Select element is a pencil (with a Shift + click hint while it's on), and Circle is now Lasso.

### Removed

- The comments button in the HTML toolbar; the Agent column shows the count.

## [0.10.0] - 2026-12-01

Trove's desktop app now works on first run: it bundles its plugin and helps you connect Claude Code or Codex, and you can create markdown files from the Files column.

### Added

- A "Connect your agents" card over the document when no agent is connected, and a Connect modal from the top-right status, with steps for Claude Code, Codex and other agents.
- The desktop app bundles the Trove plugin, so an agent it starts is attached without installing anything. Add buttons install the plugin into your own Claude Code or Codex.
- A "+" in Files creates a `.md` or `.mdx` file, with a name and the folder it goes in.
- "Trove is already serving this folder" errors offer Open in browser.

### Fixed

- A terminal session whose agent exited can be closed, and a missing Claude or Codex CLI shows the command to install it.

## [0.9.1] - 2026-11-30

Home's cube and its glow are softer, so each block of the T is easier to see.

### Changed

- The cube's orange is less saturated, and hovering brightens it much less.
- The glow around the cube is fainter and fades out gradually, and the highlight on the recents table stays within it.

## [0.9.0] - 2026-11-30

The terminal is now the one place you talk to the agent, and Activity shows
what each turn did: what started it, every tool call as it runs, and how it
ended, including when it failed, was interrupted or is waiting on you. Home
is new, with Trove's mark in 3D and your recents in one table, and it has its
own Settings for the theme, the permission mode and the terminal. The Files
tree nests folders like `tree`.

### Added

- Activity shows each agent turn: what started it, every tool call with lines changed, how long it took and its result. Sent comments stack into a new turn, and a batch sent while the agent is busy shows as Queued until it starts.
- Activity says when a turn did not finish: Failed with the API error, Interrupted, Needs permission or Has a question. A tool call shows while it runs, a failed one shows in red, and a subagent's steps sit indented.
- Add to agent (A) quotes a selection at the terminal's prompt, unsent.
- Home has Settings in its top-right corner: Theme, Permission mode and Terminal, each applied as you pick it.

### Changed

- The terminal is the one place to talk to the agent. It floats beside Activity with its own size (⌘J), and holds the permission mode, Stop and Start. Chat's message box and threads are gone.
- Home is new. Trove's mark builds itself when Home opens: the orange T drops in block by block and a cube of glass blocks lights up around it, then it settles beside the title. Drag the mark to spin it; it springs back. The recents are one table, with the tabs, a count and Open in its header bar and pinned rows first. Home and its mark come in light and dark: Home opens in the theme you last used in an editor window or picked in its Settings, else the system's, and the Dock icon follows it while Trove runs. The intro plays at most every ten minutes and never with Reduce Motion on.
- The Files tree nests folders like `tree`, each one opening and closing on its own. A file the agent updated is marked with a dot in the agent's colour.
- The window's title bar says Trove.
- Starting Claude Code again after Stop resumes the same session instead of starting a new one.

### Fixed

- The agent and the plugin's hooks find Trove's server for a folder inside a repository: the desktop starts the agent with `TROVE_PORT`.

## [0.8.0] - 2026-11-19

Trove is no longer only for git repositories. A plain folder or a single
file opens as an editor: every document in the folder, unsaved edits you Save
or don't, and numbered versions of every save and every change the agent
makes. The Agent pane becomes a chat with a thread per file, beside Changes,
the comments and edits still to send. The agent's terminal is a drawer that
opens itself when the agent needs you, and agents start with bypass
permissions unless you choose otherwise. HTML files gain Pointer and Circle
tools for commenting on elements, and a Source tab for reading the raw HTML.

### Added

- Open a plain folder or a single file, from Home, File > Open Folder (⌘O) and Open File (⇧⌘O), a drop, or Finder's Open With. Trove can be chosen as the default app for Markdown, MDX, HTML and text files without becoming it on install. A repository's top-level folder opens for review; any other folder opens as a plain folder. `trove serve --root <folder or file>` does the same, and `--folder` does it inside a repository.
- In a folder, edits stay unsaved until you Save (⌘S) or don't. Each edited block has a bar and the file's row a dot, and unsaved edits survive a restart. Save asks before overwriting a change the agent made meanwhile: Compare, Keep the agent's, or Save mine.
- A folder keeps the last 50 versions of each file: the original, your saves and the agent's changes. The `vN` badge beside the file name lists them, and Restore brings one back as unsaved edits.
- Home lists pinned and recent repositories, folders and files. A repository's `git · branch` badge opens it on another branch. Open is its own screen with Folder, File and Clone.
- On an HTML file, a toolbar adds Pointer (V: click an element, shift-click for more) and Circle (O: circle part of the page). Comments carry each element's selector, id, classes, test ids, text and HTML, and numbered badges mark them on the page. The plugin's new `html-prototype` skill has the agent study how a page is built and make changes in its own classes, tokens and patterns.
- The Agent pane is one conversation with the agent. Each file gets a thread card with its comments, the agent's notes and replies, and its own reply box. Chat is kept across restarts.
- `trove say` posts a markdown message to the page, `--file` puts it in that file's thread, and `--re` answers an entry. `trove done --note` says what changed. Both read long text from stdin with `-`.
- On the desktop the agent's terminal is a drawer beside the Agent pane (⌘J), so Chat stays in view. The agent keeps running while it is hidden. It opens itself for a permission prompt or a question and hides again once you answer. The plugin's hooks (`PermissionRequest`, `Notification`, `Stop`) and Codex's OSC 9 terminal notifications drive it. The window title and Dock also show when the agent needs you, as does the file header when the Agent pane is hidden.
- With the agent in Trove's terminal, a Chat message is typed straight into it, and a slash command runs there with the drawer open. Chat shows when the agent is working, prompts you to answer in the terminal when it asks something, and counts the threads waiting on you, with up and down to step through them.
- Agents Trove starts run with bypass permissions by default. The mode menu under the message box sets bypass, auto or ask for the next start.
- Add to chat (A) puts a selected passage into Chat's message box as a quote.
- An HTML page's own controls marked `data-trove-toolbar` (a dev-tools toggle, say) are hidden on the page and offered on Trove's annotate toolbar.
- An HTML file has Preview and Source tabs; Source shows the HTML with line numbers, and you can comment on it like a text file.
- One Start menu offers Claude Code or Codex. Home filters its lists by All, Folders or Files. The folder name in the top bar lists pinned and recent sources with Open Folder and Open File, and right-clicking the Files tree's root shows the folder in Finder or opens another.
- Click a file's path to copy it. Right-click any path to copy the absolute or relative path or the file name, Show in Finder, or, for HTML, Open in browser.

### Changed

- Comment cards, the selection toolbar and every menu, popover, tooltip and dialog stay inside the window, flipping and scrolling as they grow.
- Comments, inputs and the Agent pane are built from shadcn components.
- The start page's setup steps are gone. A window opens straight away, and the agent a recent remembers starts again. The terminal app choice is under Trove > Start Agents In.

## [0.7.0] - 2026-10-28

Trove 0.7.0 puts the agent's terminal inside the window. On the desktop,
Claude Code or Codex runs at the top of the Agent pane, with Changes and
History as tabs beneath it, so reviewing and talking to the agent no longer
means switching windows. A repository is served once: a second `trove serve`
finds the running server and says where it is, and the plugin's skill attaches
to it instead of starting its own.

### Added

- On the desktop, Claude Code or Codex runs in a terminal inside the window, at the top of the Agent pane, instead of in a separate terminal app. Its height is remembered, it folds to its header, and it stops when the window closes. "In Trove" is the new default in the start page's terminal choice; Terminal, iTerm2 and the others are still there.
- The Agent pane can be widened to 60% of the window.
- A second `trove serve` on a repository that the desktop app or another session already serves refuses and prints that server's address; `--force` starts another. `info`, `attach`, `detach`, `done`, `ask` and `reply` take `--root <repo>` instead of `--port` and find the running server through `<git-dir>/trove/server.json`.

### Changed

- The Agent pane's Changes and History are tabs under the terminal; a button beside the tabs folds them down to give the terminal the height.

## [0.6.0] - 2026-10-28

Trove 0.6.0 renders an HTML file the way a browser does: a slide deck or a
prototype runs its scripts and finds the stylesheet beside it, and a plain
page follows the app's light or dark scheme. Right-click a file in the tree to
copy its path or show it in Finder. A new `bring-file` skill in the Claude Code
plugin copies a file from any branch or commit into your working tree,
uncommitted.

### Added

- HTML files run their scripts in the document frame, and their relative links, such as a stylesheet or an image next to the file, resolve. The server serves the repository's files read-only at `/raw/<path>`, never anything outside the repository or inside `.git`.
- Right-click a file in the tree to copy its absolute path, relative path or file name, or to show it in Finder.
- The `bring-file` skill copies one or more files, as they are at a branch or commit in this or another repository, into the working tree as an uncommitted change. It never switches branches, stages or commits unless asked.
- A file's full path shows on hover in the tree.

### Fixed

- An HTML file with its own dark-mode rules was unreadable in dark mode: the frame's white background hid its light text. The frame now takes the app's scheme.
- Run badges were hard to read in light mode; their digits now contrast with the fill.
- The comment card and the selection toolbar no longer run past the window when neither side of the passage has room.

## [0.5.6] - 2026-10-27

Trove 0.5.6 is the first release signed with a Developer ID and notarized by
Apple, so it opens straight away, and updates now check who made them before
installing. The right-hand column becomes Agent: a history of what went back
and forth with your agent, above the comments you still have to send. It is
read-only, with no chat box; you talk to the agent in your terminal.

### Changed

- The Mac app is signed with a Developer ID and notarized by Apple, so it opens without the Privacy & Security › Open Anyway step.
- Before installing an update, Trove checks that it is signed and, once you are on a signed version, that it comes from the same developer. An update that fails either check is never offered.
- The right-hand column is called Agent. Its History lists what went back and forth with the agent as a timeline: comments sent, files it finished, its questions and replies, and Create PR requests. Changes lists the comments and edits still to send, each under its file. Both sections fold.
- Choose This file or All files from a menu in the Agent header.
- When the agent replies or asks a question, a small Replied or Question chip appears beside the Agent title; open it to read the message. When the pane is hidden, its button shows a dot.
- The Agent pane is never narrower than 400px.
- Folders in the file tree show a chevron, and the editor's three footers are the same height.

### Fixed

- After switching files, a comment no longer reads "Passage not found" and loses its highlight until you reload.

## [0.5.5] - 2026-10-27

Trove 0.5.5 keeps itself up to date. It checks GitHub for a new release while
it runs, downloads and verifies it in the background, and installs it when you
restart. This is the last version you need to install by hand.

### Added

- Trove checks for a new release at launch and every six hours. When it finds one, it downloads it, checks it against the SHA-256 published with the release, and offers Restart to Update in the app menu and on the start screen. Check for Updates… in the app menu checks by hand.

### Changed

- The Dock icon follows light and dark mode while Trove is running. Finder still shows the dark icon, until the macOS 26 icon format can be packaged.

### Upgrading

- Earlier versions cannot update themselves, so install 0.5.5 by hand once: download it from the release and drag it to Applications. Every release after it arrives on its own.

## [0.5.4] - 2026-10-27

Trove 0.5.4 lets you write a comment where you are reading. Comment and
Explain now open right under the passage you selected, instead of at the top
of the Changes column.

### Changed

- Comment and Explain open a card under the selected passage, with the whole quote and the field for your note. The passage stays highlighted while you type, and once added the comment joins the Changes column as before.

## [0.5.3] - 2026-10-27

Trove 0.5.3 adds Create PR. When you have finished a review, one button asks
your agent to commit what you accepted and open a pull request for it.

### Added

- Create PR in the Files header, once nothing is waiting for review and something you accepted is not yet committed. It asks the agent to commit only the staged files, on a new branch if you are on the default branch, push it and open the pull request with `gh`, then reply with its link. Trove itself still never commits.

## [0.5.2] - 2026-10-27

Trove 0.5.2 changes how the start screen opens a branch. Picking one now
switches the checkout you are in, as `git switch` would, and a new branch can
go in a worktree of its own, kept in one folder you choose instead of beside
your code. Agents can start in the terminal app you use.

### Added

- Tick Worktree when you create a branch to put it in a worktree of its own, at `<folder>/<repo>/<name>`. The folder is `~/.trove/worktrees` until you pick another with the cog, and the name starts as the branch's and can be changed.
- Delete a worktree's folder from Recent. The branch stays, and git refuses while the folder has uncommitted or untracked files, so nothing unsaved is lost.
- Start agents in Terminal, iTerm2, Ghostty, WezTerm, kitty or Alacritty: the Agent row lists the ones you have installed.

### Changed

- Picking an existing branch on the start screen switches this checkout to it instead of making a new folder. A branch already checked out in another worktree opens that worktree.
- Creating a branch without Worktree runs `git switch -c`, which carries your uncommitted edits onto the new branch.
- The open dialog's fields line up on one grid, the dialog stays pinned near the top as it grows, and Review is hidden while you create a branch.
- The start window opens larger, and Recent keeps every time in one column.
- The editor's three footers are the same height.

## [0.5.1] - 2026-10-27

Trove 0.5.1 lets you start work on a branch from the start screen. Open a
repository, pick any branch or name a new one, and Trove checks it out in a
worktree of its own and starts your agent there, so you no longer need a
Claude Code session open first. The open dialog is redesigned to match the
rest of the app.

### Added

- Create a branch from the open dialog: choose New, name it and pick what it branches from. Trove creates it in its own worktree beside the repository, `<repo>-<branch>`, opens it and starts Claude Code or Codex there. The branch does not track its base, so a plain `git push` cannot land on `main`.
- Open any local branch from the open dialog. A branch already checked out in a worktree opens that worktree; any other is checked out in a new one. Your main checkout is never switched.

### Changed

- The open dialog has labels over its fields, switches for Branch, Review and Agent, the agent command on one line with Copy, and Cancel beside Open. Options that do not apply are disabled rather than hidden, so the dialog keeps its shape as you change them. The Worktree and Branch menus are one Branch menu.
- The start screen has more room around it, and Recent scrolls inside its card instead of running off the window.
- Long paths are shortened in the middle, keeping the repository's folder, with `~` for your home folder.

### Fixed

- Dialogs no longer grow past the window when they show a long path or command.

## [0.5.0] - 2026-10-26

Trove 0.5 is the first release you can download. The Mac app comes as a disk
image on GitHub Releases, with its own icon and a new look, and the CLI ships
beside it as a single file. The start screen lets you open or clone a
repository in one step, one menu switches repository, worktree and branch,
and Trove now tells you when your agent has gone and starts a new one for you.

### Added

- Download Trove for Mac from GitHub Releases as a disk image for Apple silicon, with a SHA-256 checksum and a build provenance attestation you can verify with `gh attestation verify`.
- Download the CLI from the same release as one file, `trove-<version>.mjs`, that runs on Node 22 with nothing to install.
- Accept every pending file in view at once with Accept all in the Files header. It stages them in a single `git add`.
- Trove has an icon: a cube of glass blocks around an orange T. Small sizes use the T on its own so it stays legible, and browser tabs show the same mark.
- Clone a GitHub repository from the start screen: paste a URL or pick one of your repositories, choose where it goes, and it opens ready to review. It uses the GitHub CLI when you have it, so private repositories work with your existing sign-in.
- Go back to the start screen from any repository window with the home button.
- When there is nothing to review, Trove lists the other worktrees and recent repositories that have uncommitted changes, with a count for each, so you can jump to one. The start screen's recents show the same counts.
- Start Claude Code or Codex from the agent menu in a repository window. It opens in Terminal already attached; the commands to copy are still there underneath.

### Changed

- The Mac app is signed ad hoc, so it opens on Apple silicon.
- The start screen is one page instead of a three-step wizard. Opening a repository asks, in one dialog, what to review and which agent to start.
- One repository menu replaces the separate repository, worktree and branch menus. It has a tab for each, each with its own search, and the Worktree tab appears only when the repository has more than one.
- Trove has a new look, based on tweakcn's amber-minimal theme in Trove's orange, with larger buttons and a toolbar in the style of GitHub Desktop. On the Mac the window has no title text.
- Every column says what is going on when it is empty, and the progress bar shows even when there are no files.
- The README is rewritten for people evaluating Trove rather than for the agent.

### Fixed

- The agent status no longer says an agent is connected after it has quit. It follows the agent's process, so closing it shows "No agent connected" within a couple of seconds.

### Upgrading

- The Mac app is not notarized yet. The first time you open it, macOS says it cannot check the app; open System Settings › Privacy & Security and choose Open Anyway. Later launches open normally.

## [0.4.0] - 2026-10-26

Trove 0.4 makes worktrees first class. You can pick one when you start a
review, see which one you are in, and find it again in your recents.

### Added

- Choose a worktree in the desktop wizard, after the repository.
- See the current worktree in the top bar, next to the repository and branch.

### Changed

- Recents and window titles name the repository and the worktree together, such as `trove / feature-x`.
- The CLI's first line names a linked worktree when you serve one.

## [0.3.0] - 2026-10-26

Trove 0.3 brings the agent into the app. The desktop app starts with a short
wizard that can launch Claude Code or Codex already attached to your review,
and any agent can now join a review that is already running.

### Added

- Start a review on the desktop in three steps: choose a repository, choose an agent (Claude Code, Codex or none), and open the editor. Trove opens the agent in Terminal with the command that attaches it to that window.
- Join a running review from an agent with `trove attach`, and leave it with `trove detach`. `trove info` prints the server's status line.
- See which agent is attached in the top bar, updated live as it joins or leaves.

### Changed

- The Claude Code skill attaches to an existing server when you name its port, instead of starting a new one.

## [0.2.0] - 2026-10-26

Trove 0.2 adds Skip and Reject, a repository and branch switcher, and search
and filters in the Files column. Trove now works only on git repositories,
since git's index is what records your approvals.

### Added

- Skip a file to come back to it later, with the S key.
- Reject a change with the X key: a tracked file goes back to HEAD and a new file is deleted. Trove keeps a backup, so Restore brings back the text, the index and any drafts.
- Switch repository, worktree and branch from two menus in the top bar. Switching is a plain `git switch` with no stash, is refused while the agent is working, and a branch checked out in another worktree opens that worktree instead.
- Search the Files column with `/`, open the first match with Enter and clear with Esc. Matches are highlighted and their folders open.
- Filter the Files column by state, with a count beside each one. Pending only is now a shortcut for that filter.

### Changed

- Trove opens git repositories only. A folder that is not inside a git working tree stays on the start screen with "Not a git repository", and the CLI refuses it.
- The CLI's first line names the branch.

### Upgrading

- Recent entries for plain folders are dropped from the desktop app's recents.

## [0.1.0] - 2026-10-26

The first version of Trove: a local review queue for the markdown and HTML an
agent writes, rendered the way a reader sees it. It ships as a Claude Code
plugin, a CLI and a desktop app, and all three run the same page.

### Added

- Review every changed markdown and HTML file in a repository, rendered from the working copy, with the agent's changes since your last read highlighted. MDX and plain text can be turned on in Settings.
- Accept a file to stage it, edit a block in place, or select a passage and comment on it. Comments are anchored to the quoted text, so they survive the agent's edits around them.
- Send your comments to the agent as one batch. Each commented file locks until the agent runs `trove done <file>`, then returns to your queue with its new text marked.
- Review what is uncommitted, or everything the branch changed since its base.
- Set the theme, document types, excludes and git scope in Settings. Light and dark follow the system by default.
- Use Trove from Claude Code with the `markdown-editor` skill, from the `trove` CLI, or from the desktop app, which opens one window and one server per repository and keeps a list of recents.
- Everything stays local: the server binds 127.0.0.1, checks the Host and Origin of every request, and reads and writes only inside the repository.
