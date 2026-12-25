/** Minimal robots.txt reader for `User-agent: *` (longest rule wins, Allow wins ties). */
export function parseRobots(text: string): (url: string) => boolean {
  const rules: { allow: boolean; path: string; re: RegExp }[] = [];
  let applies = false;
  let inAgents = false;
  for (const raw of text.split(/\r?\n/)) {
    const m = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(raw.replace(/#.*/, ''));
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (key === 'user-agent') {
      applies = inAgents ? applies || m[2] === '*' : m[2] === '*';
      inAgents = true;
      continue;
    }
    inAgents = false;
    if (!applies || !m[2] || (key !== 'allow' && key !== 'disallow')) continue;
    const anchored = m[2].endsWith('$');
    const body = (anchored ? m[2].slice(0, -1) : m[2])
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*');
    rules.push({
      allow: key === 'allow',
      path: m[2],
      re: new RegExp(`^${body}${anchored ? '$' : ''}`),
    });
  }
  return (url) => {
    const { pathname, search } = new URL(url);
    const hit = rules
      .filter((r) => r.re.test(pathname + search))
      .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
    return hit?.allow ?? true;
  };
}
