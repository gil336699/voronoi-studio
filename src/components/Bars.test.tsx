import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DEFAULTS } from '../lib/settings'
import { ViewBar } from './Bars'
import { seenWith } from './seenWith'
import type { Tool } from './Stage'

// The caption over the sheet as a screen shows it.
function caption(pointer: 'mouse' | 'touch', tool: Tool): string[] {
  const markup = renderToStaticMarkup(<ViewBar tool={tool} setTool={() => {}} s={DEFAULTS} toggle={() => {}} picture zoom={1} onFit={() => {}} onZoom={() => {}} />)
  const inside = seenWith(pointer, markup).match(/<p class="view-caption">(.*?)<\/p>/)![1]
  return [...inside.matchAll(/<span[^>]*>(.*?)<\/span>/g)].map(m => m[1])
}

describe('the caption over the sheet', () => {
  it('gives a mouse user the keys and the wheel', () => {
    expect(caption('mouse', 'move')).toEqual(['Drag a point to move it · Alt-click to add · Shift-click to erase · Space+drag to pan · Scroll to zoom'])
    expect(caption('mouse', 'add')).toEqual(['Click inside the border to add a cell · Esc for Move'])
    expect(caption('mouse', 'erase')).toEqual(['Click or drag across cells to remove them · Esc for Move'])
    expect(caption('mouse', 'pan')).toEqual(['Drag to move the view · Scroll or pinch to zoom · Esc for Move'])
    expect(caption('mouse', 'picture')).toEqual(['Drag the picture to move it · Drag a corner to resize it · Esc for Move'])
  })

  it('gives a touch screen what fingers do, and never a key, a click or a wheel', () => {
    expect(caption('touch', 'move')).toEqual(['Drag a point to move it · Two fingers pan and zoom'])
    expect(caption('touch', 'add')).toEqual(['Tap inside the border to add a cell · Two fingers pan and zoom'])
    expect(caption('touch', 'erase')).toEqual(['Tap or drag across cells to remove them · Two fingers pan and zoom'])
    expect(caption('touch', 'pan')).toEqual(['Drag to move the view · Pinch to zoom'])
    expect(caption('touch', 'picture')).toEqual(['Drag the picture to move it · Drag a corner to resize it · Two fingers pan and zoom'])
    for (const tool of ['move', 'add', 'erase', 'pan', 'picture'] as const) expect(caption('touch', tool).join()).not.toMatch(/alt|shift|space|esc|click|scroll/i)
  })
})
