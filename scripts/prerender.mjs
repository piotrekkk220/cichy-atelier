import { readFile, writeFile } from 'node:fs/promises'
import { render } from '../dist-ssr/prerender.js'

const index = new URL('../dist/index.html', import.meta.url)
const document = await readFile(index, 'utf8')
await writeFile(index, document.replace('<div id="root"></div>', () => `<div id="root">${render()}</div>`))
