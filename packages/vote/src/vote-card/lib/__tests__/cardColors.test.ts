import assert from 'node:assert/strict'
import test from 'node:test'
import { palette, representativeColor } from '../../../theme/colors'
import { voteCardColors } from '../cardColors'

test('representative colors use a fixed 72% white mix, with legacy red fallback', () => {
  assert.equal(representativeColor('#b83d42'), '#B83D42')
  for (const value of [undefined, null, '', 'red', '#fff']) {
    assert.equal(representativeColor(value), palette.fallback.character)
  }
  const red = voteCardColors('#B83D42')
  assert.equal(red['--vc-represent'], '#B83D42')
  assert.equal(red['--vc-pale'], '#EBC9CA')
  assert.equal(red['--vc-on-represent'], '#FFFFFF')
  const yellow = voteCardColors('#FFE500')
  assert.notEqual(yellow['--vc-on-represent'], '#FFFFFF')
  assert.notEqual(yellow['--vc-ink'], '#FFE500')
})
