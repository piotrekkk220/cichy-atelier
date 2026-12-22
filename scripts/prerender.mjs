import { readFile, writeFile } from 'node:fs/promises';

const demo = process.argv.includes('--demo');
const index = new URL(demo ? '../dist-demo/index.html' : '../dist/index.html', import.meta.url);
const template = await readFile(index, 'utf8');
for (const lang of ['pl', 'en']) {
  for (const id of ['', 'dom', 'stol', 'cisza']) {
    const suffix = (id ? '-' + id : '') + (lang === 'en' ? '-en' : '');
    globalThis.location = new URL('http://localhost/?lang=' + lang + '&projekt=' + id);
    const { render, meta } = await import('../dist-ssr/prerender.js?' + suffix);
    const html = template
      .replace('<head>', demo ? '<head>\n    <meta name="robots" content="noindex, follow" />' : '<head>')
      .replace('lang="pl"', 'lang="' + lang + '"')
      .replace('pl_PL', lang === 'en' ? 'en_GB' : 'pl_PL')
      .replaceAll('Cichy Atelier - Architektura wnętrz', meta.title)
      .replace(/((?:name="description"|property="og:description") content=")[^"]+/, '$1' + meta.description)
      .replace(/(property="og:description" content=")[^"]+/, '$1' + meta.description)
      .replace('<div id="root"></div>', () => '<div id="root">' + render() + '</div>');
    await writeFile(new URL('index' + suffix + '.html', index), html);
  }
}
