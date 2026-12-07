import assert from 'node:assert/strict'
import test from 'node:test'
import { compareRankValues, compareRankingRows, comparisonCell, editionLabel } from '../rankingComparison'

test('history columns distinguish missing values from real zeroes', () => {
  assert.deepEqual([editionLabel(11), editionLabel(10), editionLabel(21)], ['第⑪届', '第⑩届', '第21届'])
  assert.deepEqual(
    [-1, 0, 0.3632].map((v) => comparisonCell('votePercentageLast2', v)),
    ['-', '0.00%', '36.32%']
  )
  assert.deepEqual(
    [-1, 9].map((v) => comparisonCell('displayRankLast1', v)),
    ['-', 9]
  )
  assert.deepEqual(
    [0, -1, 3].sort((a, b) => compareRankValues(a, b, true)),
    [3, 0, -1]
  )
  assert.deepEqual(
    [0, -1, 3].sort((a, b) => compareRankValues(a, b, false)),
    [0, 3, -1]
  )
})

test('new candidates without either historical year sort last, in either direction', () => {
  const newCandidate = {
    voteCount: 100,
    firstVoteCount: 2,
    firstVotePercentage: 0.02,
    displayRankLast1: -1,
    displayRankLast2: -1,
  }
  const returningCandidate = { ...newCandidate, voteCount: 0, displayRankLast2: 15 }
  for (const descending of [true, false]) {
    assert.deepEqual(
      [newCandidate, returningCandidate].sort((a, b) => compareRankingRows(a, b, 'voteCount', descending)),
      [returningCandidate, newCandidate]
    )
  }
})
