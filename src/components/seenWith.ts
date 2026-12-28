import { readFileSync } from 'node:fs'

// For the tests: a component's markup without the parts that the app's own styles hide from this pointer.

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')
const forTouch = /@media \(hover: none\) \{([\s\S]*?)\n\}/

export function seenWith(pointer: 'mouse' | 'touch', markup: string): string {
  const rules = css.replace(forTouch, (_, inside: string) => pointer === 'mouse' ? '' : inside)
  const hidden = (name: string) => [...rules.matchAll(new RegExp(`\\.${name} \\{ display: (\\w+); \\}`, 'g'))].at(-1)?.[1] === 'none'
  return markup.replace(/<(p|span) class="(with-\w+)">.*?<\/\1>/g, (all, _, name: string) => hidden(name) ? '' : all)
}
