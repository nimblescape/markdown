// SPDX-License-Identifier: MIT
// © 2026 Hannes Stauss (scalarion@nimblescape.com)
// Licensed under the MIT License. See LICENSE in the repository root for details.

// The comments of the format of the tools (docs/source.md, R-SRC-004), a plugin that every editor has: a top-level
// block of HTML that is a whole comment of the format of a tool of nimblescape, for example
// `<!-- nimblescape-course v1.1.0 tutorial spec=… -->` of the course module, is a hidden block, which keeps its lines
// byte for byte. The tool that owns the comment writes it, so the user does not see, change or delete it: an edit of
// the user that deletes it, also with the text around it, keeps it at its place. Changes from outside, Undo and Redo,
// and the writes of the plugins, with the meta `generatedWrite`, may change it. A plugin that shows the comment of its
// own tool in its own way, for example the comment of Markdown Notes, may turn it into a node of its own before this
// plugin reads the tokens.
//
// In the output of the renderer, the comment has no output, as on GitHub.

import { Node } from '@tiptap/core';
import { isHistoryTransaction } from '@tiptap/pm/history';
import type { Node as PmNode } from '@tiptap/pm/model';
import { type EditorState, Plugin, type Transaction } from '@tiptap/pm/state';
import { Mapping } from '@tiptap/pm/transform';
import type MarkdownIt from 'markdown-it';
import type { StateCore } from 'markdown-it';
import { isFormatComment } from '@nimblescape/markdowntext';
import { outsideChange } from '../markdown/update';
import type { MarkdownPlugin } from './api';
import { generatedWrite } from './generated';

/** formatCommentsPluginName is the name of the plugin. */
export const formatCommentsPluginName = 'formatComments';

/** formatCommentTokenType is the type of the token of a comment of the format of a tool. */
export const formatCommentTokenType = 'nimblescape_format_comment';

/** formatCommentNodeName is the name of the node of a comment of the format of a tool. */
export const formatCommentNodeName = 'formatComment';

/**
 * formatCommentsRule turns each top-level block of HTML that is a whole comment of the format of a tool into a token of
 * the comment, with the text of the block without its last line break.
 * @param state - The state of markdown-it after the blocks.
 */
function formatCommentsRule(state: StateCore): void {
  state.tokens.forEach((token, index) => {
    if (token.type === 'html_block' && token.level === 0 && isFormatComment(token.content)) {
      const comment = new state.Token(formatCommentTokenType, '', 0);
      comment.block = true;
      comment.map = token.map;
      comment.content = token.content.replace(/\r?\n$/, '');
      state.tokens[index] = comment;
    }
  });
}

/**
 * extendMarkdownIt adds the rule of the plugin to a markdown-it; in the output of the renderer, the comments have none.
 * @param md - The markdown-it.
 */
function extendMarkdownIt(md: MarkdownIt): MarkdownIt {
  md.core.ruler.after('block', 'nimblescape_format_comments', formatCommentsRule);
  md.renderer.rules[formatCommentTokenType] = () => '';
  return md;
}

/** Comment is the node of a comment of the format in a document, with its position. */
interface Comment {
  readonly node: PmNode;
  readonly pos: number;
}

/**
 * commentsOf returns the comments of the format of a document, in their order: they are top-level blocks.
 * @param doc - The document.
 */
function commentsOf(doc: PmNode): Comment[] {
  const comments: Comment[] = [];
  doc.forEach((node, pos) => {
    if (node.type.name === formatCommentNodeName) {
      comments.push({ node, pos });
    }
  });
  return comments;
}

/**
 * keptComments returns the transaction that puts back the comments of the format that the edits of the user deleted,
 * each at the place where it was, between the top-level blocks and after a front matter; null when every comment stays.
 * @param transactions - The transactions of the change.
 * @param before - The state before the transactions.
 * @param after - The state after the transactions.
 */
export function keptComments(transactions: readonly Transaction[], before: EditorState, after: EditorState): Transaction | null {
  if (!transactions.some((tr) => tr.docChanged) || transactions.some((tr) => tr.getMeta(outsideChange) || tr.getMeta(generatedWrite) || isHistoryTransaction(tr))) {
    return null;
  }
  const old = commentsOf(before.doc);
  if (old.length === 0) {
    return null;
  }
  // A comment counts as kept when the document after the change holds a comment with its text as often as before.
  const left = new Map<string, number>();
  for (const { node } of commentsOf(after.doc)) {
    const text = node.attrs.text as string;
    left.set(text, (left.get(text) ?? 0) + 1);
  }
  const lost = old.filter(({ node }) => {
    const text = node.attrs.text as string;
    const count = left.get(text) ?? 0;
    left.set(text, count - 1);
    return count <= 0;
  });
  if (lost.length === 0) {
    return null;
  }
  const mapping = new Mapping();
  transactions.forEach((tr) => mapping.appendMapping(tr.mapping));
  const tr = after.tr;
  for (const { node, pos } of lost) {
    // A comment that comes back after another one at the same place stands after it, in the order of the file.
    const $pos = tr.doc.resolve(tr.mapping.map(mapping.map(pos, -1), 1));
    let at = $pos.depth === 0 ? $pos.pos : $pos.before(1);
    const first = tr.doc.firstChild;
    if (first?.type.name === 'frontMatter' && at < first.nodeSize) {
      at = first.nodeSize;
    }
    tr.insert(at, node.type.create(node.attrs));
  }
  return tr.setMeta(generatedWrite, true);
}

/** FormatComment is a comment of the format of a tool: a hidden block with its lines as the file has them. */
const FormatComment = Node.create({
  name: formatCommentNodeName,
  group: 'block',
  atom: true,
  selectable: false,
  addAttributes: () => ({ text: { default: '', rendered: false } }),
  parseHTML: () => [],
  renderHTML: () => ['div', { class: 'nsmd-format-comment' }],
  renderText: () => '',
  addProseMirrorPlugins: () => [new Plugin({ appendTransaction: keptComments })],
});

/** formatCommentsPlugin is the plugin of the comments of the format of the tools, which every editor has. */
export const formatCommentsPlugin: MarkdownPlugin = {
  name: formatCommentsPluginName,
  apiVersion: 1,
  extendMarkdownIt,
  styles: '.nsmd-format-comment { display: none; }',
  nodes: [FormatComment],
  fromMarkdown: {
    [formatCommentTokenType]: { node: formatCommentNodeName, getAttrs: (token) => ({ text: token.content }) },
  },
  toMarkdown: {
    nodes: {
      [formatCommentNodeName]: (state, node) => {
        state.text(node.attrs.text as string, false);
        state.closeBlock(node);
      },
    },
  },
};
