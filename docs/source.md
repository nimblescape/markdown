<!--
SPDX-License-Identifier: MIT
© 2026 Hannes Stauss (scalarion@nimblescape.com)
Licensed under the MIT License. See LICENSE in the repository root for details.
-->


# Specification of the source

This document defines the source: the part that holds the text of a file,
the selections in it and the changes to it
([section 3](specification.md#3-architecture) of the specification). The
text of the file is the only truth
([R-ARCH-001](specification.md#r-arch-001)). It is part of the
[specification](specification.md) of nimblescape Markdown and normative in
the same way.

## 1. Text and changes

### R-SRC-001

**Text, selections and changes.** The source must hold the text of a file
and the selections of every editor of the file. It must apply each change as
a text patch with its origin: user, AI or other program. It must read and
save the file through the platform adapter.

The source is the class `TextSource` of the package
`@nimblescape/markdowntext`. A change is a list of patches: each patch
replaces a range of the text before the change with a new text, and the
positions count the UTF-16 code units of the text, as the strings of
JavaScript and the offsets of VS Code do. The origin of a change names its
kind (`user`, `ai` or `program`), the ID of the editor that made it, and the
name of the program or the AI, for example `git`. The source sends each
change, with its patches, its origin, the text before and after it and a
version number, to every listener: the editors, the renderer and, for
example, a history. A change that a listener makes waits until every
listener has the change before it, so each listener gets the changes in
their order. Each editor has its selections in the source, with the
positions of the text; a change moves the selections of the other editors,
so that a selection keeps the text that it selects. The platform adapter
gives the file as an object with the functions `read`, `write` and
`watch`.

### R-SRC-002

**Changes from outside.** A change from outside, for example by Git, a
formatter, an AI agent or another program, must reach every open editor as a
change of the text. An editor must then replace only the parts whose text
changed, and keep the cursor.

A program that gives only the new text, for example the watch
of the file, makes a change whose patches cover only the lines that differ,
and inside them only the characters that differ; the line diff of the
library `diff` finds them. A change of the file from outside has the origin
`program` with the name `file`.

**Two changes at the same time.** When two sides change the
same text at the same time, for example the editor in a webview and the
text editor of VS Code ([R-VSC-005](https://github.com/nimblescape/markdownnotes-vscode/blob/main/docs/requirements.md#r-vsc-005) of Markdown Notes), the function
`mergeTexts` of `@nimblescape/markdowntext` merges the two changes: it keeps
the patches of both against the text before them. A patch that both make
counts once, and text that both insert at the same place comes in the order
"theirs, then ours". Where the patches of the two changes overlap, the
patches of the other side stay and the overlapping patch of the editor is
dropped, so that the text never holds a part of both.

## 2. File formats

### R-SRC-003

**Front matter.** The source must recognize a front matter at the start of a
file in YAML (between two lines `---`), in TOML (between two lines `+++`)
and in JSON (an object at the start of the file). A plugin may add a further
format.

The source must read the data of the front matter, change one
value at a time so that the comments, the order and the quotes of the other
keys stay ([R-FM-005](editor.md#r-fm-005)), and check the data against a
JSON schema ([R-FM-004](editor.md#r-fm-004)), without a view. The form of
the front matter in the editor, the renderer, the layout and the command
line use this code of the package `@nimblescape/markdowntext`.

### R-SRC-004

**The comments of the format of the tools.** A tool of nimblescape marks a
file of its format with a comment of HTML, like a DOCTYPE, for example
`<!-- nimblescape-course v1.1.0 tutorial spec=… -->` of the course module
or the comment of the format of Markdown Notes. The first line of such a
comment starts a line outside a fenced code block with `<!--`, the name of
the tool after `nimblescape-` and the version of the format as a semantic
version, for example `v1.0.0`; the comment ends with the first `-->`. The
function `findFormatComments` of `@nimblescape/markdowntext` finds these
comments in the lines of a text.

The tool that owns a comment writes it, so the editors hide every comment
of the format and keep it as it is. In the rendered editor, a top-level
block of HTML that is a whole comment of the format is a hidden block that
keeps its text byte for byte; an edit of the user that deletes it, also
with the text around it, keeps it at its place, after a front matter. A
change from outside, Undo and Redo, and the writes of the plugins may
change it. A plugin may show the comment of its own tool in its own way.
The text editor of Markdown Notes that keeps the format of the file hides
the same comments
([R-TEXT-009](https://github.com/nimblescape/markdownnotes-vscode/blob/main/docs/requirements.md#r-text-009)
of Markdown Notes).

### R-GEN-006

**The file formats.** The source must keep every part of a file that no
plugin knows, so that a file stays intact. Notes and Paper extend the file
format with their parts through plugins
([plugins and format extensions](plugins.md)). Plugins of the source are,
for example, the formatter of Notes, the check of the front matter against
its schema, and the detection of the format of a file (the comment of the
format of Notes, the layout of Paper).

---

© 2026 Hannes Stauss (scalarion@nimblescape.com) ·
[MIT License](https://github.com/nimblescape/markdown/blob/main/LICENSE).
