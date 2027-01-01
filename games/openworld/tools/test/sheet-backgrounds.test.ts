// The bag's backgrounds (docs/ui.md): behind the figure, the country of the chapter the story has come to. The game's
// list is one picture for each chapter of the main line, in the story's order, and each is a file in the assets, drawn
// by tools/src/art/sheet-backgrounds.ts at the size the niche is cut from.

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHAPTER_FIVE, CHAPTER_FOUR, CHAPTER_THREE, CHAPTER_TWO, FINALE } from '@openworld-game/content'
import { sheetBackground } from '@openworld/runtime/src/ui/sheetBackground.ts'
import { CATALOG } from '../../client/src/catalog.ts'
import { OUT, readPng } from '../src/art/png.ts'

const LIST = CATALOG.sheetBackgrounds ?? []
const CHAPTERS = [CHAPTER_TWO, CHAPTER_THREE, CHAPTER_FOUR, CHAPTER_FIVE, FINALE]
const fileOf = (img: string) => join(OUT, img.replace(/^lsw\//, ''))

describe('the bag\'s backgrounds', () => {
  it('are one for the first chapter and one for each chapter after, in the story\'s order', () => {
    expect(LIST.map((b) => b.when)).toEqual([undefined, ...CHAPTERS])
    expect(new Set(LIST.map((b) => b.img)).size).toBe(LIST.length)
  })

  it('change as each chapter opens, and stay the last chapter\'s after', () => {
    const facts: Record<string, boolean> = {}
    expect(sheetBackground(LIST, facts)).toBe(LIST[0].img)
    CHAPTERS.forEach((fact, i) => {
      facts[fact] = true
      expect(sheetBackground(LIST, facts), fact).toBe(LIST[i + 1].img)
    })
  })

  it('are each a picture in the game\'s own art: upright, three wide to five high, nothing clear in it', () => {
    for (const b of LIST) {
      expect(b.img, b.img).toMatch(/^lsw\/Ui\/Sheet\/[a-z]+\.png$/)
      expect(existsSync(fileOf(b.img)), b.img).toBe(true)
      const { w, h, rgba } = readPng(fileOf(b.img))
      expect([w, h], b.img).toEqual([576, 960])
      let clear = 0
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) clear++
      expect(clear, b.img).toBe(0)
    }
  })
})
