#!/usr/bin/env node
/** Docs must not rot: every relative link and every `path/in/backticks` must exist. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.md'], {
  encoding: 'utf8',
})
  .split('\n')
  .filter((f) => f && !f.startsWith('.claude/skills/caveman') && !f.includes('superpowers/'));
const problems = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const path = join(dirname(file), decodeURIComponent(target.split('#')[0]));
    if (!existsSync(path)) problems.push(`${file}: broken link ${target}`);
  }
  // Paths from the repo root. <placeholders> and globs are not checked.
  for (const [, path] of text.matchAll(
    /`((?:src|pipeline|docs|e2e|assets|scripts|\.claude|\.github)\/[^`\s]*)`/g,
  )) {
    if (!/[<*]/.test(path) && !existsSync(path)) problems.push(`${file}: missing path ${path}`);
  }
}
for (const p of problems) console.error(p);
console.log(`${files.length} docs checked, ${problems.length} problems`);
process.exitCode = problems.length > 0 ? 1 : 0;
