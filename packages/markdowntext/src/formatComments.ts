// SPDX-License-Identifier: MIT
// © 2026 Hannes Stauss (scalarion@nimblescape.com)
// Licensed under the MIT License. See LICENSE in the repository root for details.

// The comments of the format of the tools of nimblescape (docs/source.md, R-SRC-004): a tool marks a file of its format
// with a comment of HTML, like a DOCTYPE, for example
//
//   <!-- nimblescape-course v1.1.0 tutorial spec=https://github.com/nimblescape/course-vscode/blob/main/docs/format.md
//   This comment marks a file of a course in the format of the nimblescape course module.
//   -->
//
// Its first line starts at the start of a line, outside a fenced code block, with `<!--`, the name of the tool after
// `nimblescape-` and the version of the format as a semantic version; the comment ends with the first `-->`. The tool
// that owns a comment writes it, and the editors keep the comments of the other tools locked (docs/editor.md,
// R-EDIT-011). The module needs no page, so the editors and the text editor of Markdown Notes use the same code.

/** FormatComment is a comment of the format of a tool in the lines of a text. */
export interface FormatComment {
  /** tool is the name of the tool after `nimblescape-`, for example `course` or `markdownnotes`. */
  readonly tool: string;
  /** version is the version of the format in the comment, for example `1.1.0`. */
  readonly version: string;
  /** first is the index of the first line of the comment. */
  readonly first: number;
  /** last is the index of the last line of the comment, the line with `-->`. */
  readonly last: number;
}

/** formatStart matches the first line of a comment of the format, with the name of the tool and the version. */
const formatStart = /^<!--[ \t]*nimblescape-([a-z][a-z0-9]*(?:-[a-z0-9]+)*)[ \t]+v(\d+\.\d+\.\d+)(?=[ \t\r]|-->|$)/;

/** fence matches the line that opens or closes a fenced code block, with its fence. */
const fence = /^ {0,3}(`{3,}|~{3,})/;

/**
 * findFormatComments returns the comments of the format of the tools of nimblescape in the lines of a text, in their
 * order: each comment whose first line starts a line outside the fenced code blocks with `<!--`, `nimblescape-`, the name
 * of a tool and a version such as `v1.0.0`, up to the line with the first `-->`. A comment without its end is none.
 * @param lines - The lines of the text.
 */
export function findFormatComments(lines: readonly string[]): FormatComment[] {
  const comments: FormatComment[] = [];
  let open: string | undefined;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const mark = fence.exec(line)?.[1];
    if (mark && (open === undefined || (mark[0] === open[0] && mark.length >= open.length && line.trim() === mark))) {
      open = open === undefined ? mark : undefined;
      continue;
    }
    const start = open === undefined ? formatStart.exec(line) : null;
    if (!start) {
      continue;
    }
    let last = index;
    while (last < lines.length && !lines[last].includes('-->', last === index ? 4 : 0)) {
      last++;
    }
    if (last === lines.length) {
      break;
    }
    comments.push({ tool: start[1], version: start[2], first: index, last });
    index = last;
  }
  return comments;
}

/**
 * isFormatComment returns true when a block of HTML is a whole comment of the format of a tool, from its first line to
 * the line of its end, for example the text of a block of HTML of the editor.
 * @param html - The text of the block.
 */
export function isFormatComment(html: string): boolean {
  const lines = html.replace(/\r?\n$/, '').split(/\r?\n/);
  const [comment] = findFormatComments(lines);
  return comment !== undefined && comment.first === 0 && comment.last === lines.length - 1 && lines[comment.last].trimEnd().endsWith('-->');
}
