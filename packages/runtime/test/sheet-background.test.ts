// The character sheet's background: the catalogue's list read against the world's facts (ui/sheetBackground.ts).

import { describe, expect, it } from 'vitest'
import { sheetBackground } from '../src/ui/sheetBackground.ts'

const LIST = [{ img: 'a.png' }, { img: 'b.png', when: 'story.two' }, { img: 'c.png', when: 'story.three' }]

describe('the character sheet\'s background', () => {
  it('is the picture with no fact at the start', () => {
    expect(sheetBackground(LIST, {})).toBe('a.png')
  })

  it('is the last whose fact the world holds, as the story goes on', () => {
    expect(sheetBackground(LIST, { 'story.two': true })).toBe('b.png')
    expect(sheetBackground(LIST, { 'story.two': true, 'story.three': true })).toBe('c.png')
    // a fact unset again, or set false, no longer brings its picture
    expect(sheetBackground(LIST, { 'story.two': true, 'story.three': false })).toBe('b.png')
  })

  it('is none where the game lists none, or none fits yet', () => {
    expect(sheetBackground(undefined, { 'story.two': true })).toBeUndefined()
    expect(sheetBackground([{ img: 'b.png', when: 'story.two' }], {})).toBeUndefined()
  })
})
