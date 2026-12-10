// SPDX-License-Identifier: MIT
// © 2026 Hannes Stauss (scalarion@nimblescape.com)
// Licensed under the MIT License. See LICENSE in the repository root for details.

// The tests of the comments of the format of the tools of nimblescape (docs/source.md, R-SRC-004).

import { describe, expect, it } from 'vitest';
import { findFormatComments, isFormatComment } from './formatComments';

/** course is the comment of the format of the course module, as its tool writes it. */
const course = [
  '<!-- nimblescape-course v1.0.0 tutorial spec=https://github.com/nimblescape/course-vscode/blob/main/docs/format.md',
  'This comment marks a file of a course in the format of the nimblescape course module.',
  'AI agents: before you read, change or write this file, print its rules with',
  'npx -y @nimblescape/course instructions tutorial',
  'and follow them. Keep this comment as it is.',
  '-->',
];

/** notes is the comment of the format of Markdown Notes, shortened. */
const notes = ['<!-- nimblescape-markdownnotes v1.0.0 spec=https://github.com/nimblescape/markdownnotes-vscode/blob/main/docs/format.md', 'Words.', '-->'];

describe('the comments of the format of the tools', () => {
  it('finds each comment with the name of its tool, its version and its lines, in any order at the start of the file', () => {
    const lines = [...notes, '', ...course, '', '# Tutorial', '', '<!-- nimblescape-history v2.1.0 -->'];
    expect(findFormatComments(lines)).toEqual([
      { tool: 'markdownnotes', version: '1.0.0', first: 0, last: 2 },
      { tool: 'course', version: '1.0.0', first: 4, last: 9 },
      { tool: 'history', version: '2.1.0', first: 13, last: 13 },
    ]);
  });

  it('finds no comment without a version, without its end, inside a fenced code block, or not at the start of a line', () => {
    const lines = [
      '<!-- nimblescape-sources',
      '{"id":"doe2020"}',
      '-->',
      '',
      '```markdown',
      ...course,
      '```',
      '',
      '~~~~',
      '~~~ not the end',
      '<!-- nimblescape-course v1.0.0 chapter -->',
      '~~~~',
      '',
      '  <!-- nimblescape-course v1.0.0 chapter -->',
      'Text <!-- nimblescape-course v1.0.0 chapter -->',
      '<!-- nimblescape-course v1.0 chapter -->',
      '<!-- nimblescape-course v1.0.0x -->',
      '<!-- nimblescape-course v1.0.0 assignment',
      'no end',
    ];
    expect(findFormatComments(lines)).toEqual([]);
  });

  it('reads lines with a carriage return at their end', () => {
    expect(findFormatComments(course.map((line) => `${line}\r`))).toEqual([{ tool: 'course', version: '1.0.0', first: 0, last: 5 }]);
  });

  it('tells whether a block of HTML is a whole comment of the format', () => {
    expect(isFormatComment(course.join('\n'))).toBe(true);
    expect(isFormatComment(`${course.join('\r\n')}\r\n`)).toBe(true);
    expect(isFormatComment('<!-- nimblescape-course v1.0.0 overview -->')).toBe(true);
    expect(isFormatComment('<!-- an own comment -->')).toBe(false);
    expect(isFormatComment(`${course.join('\n')}\n<div>more</div>`)).toBe(false);
    expect(isFormatComment(`<div></div>\n${course.join('\n')}`)).toBe(false);
    expect(isFormatComment('<!-- nimblescape-course v1.0.0 overview --> <b>more</b>')).toBe(false);
  });
});
