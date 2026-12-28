import assert from 'node:assert/strict'
import test from 'node:test'
import { candidateOrderOptions, sortCandidatesByOrder, sortCharactersByOrder } from '../candidateOrder'

test('candidate ordering retains date sorting and adds pinyin and natural alphabetical sorting', () => {
  const candidates = [
    { name: '雾雨魔理沙', date: 2 },
    { name: '博丽灵梦', date: 3 },
    { name: '八云紫', date: 1 },
  ]
  assert.deepEqual(
    sortCandidatesByOrder([...candidates], 'name-asc').map((item) => item.name),
    ['八云紫', '博丽灵梦', '雾雨魔理沙']
  )
  assert.deepEqual(
    sortCandidatesByOrder(
      ['Track 10', 'Track 2', 'Album'].map((name) => ({ name, date: 0 })),
      'name-asc'
    ).map((item) => item.name),
    ['Album', 'Track 2', 'Track 10']
  )
  assert.deepEqual(
    sortCandidatesByOrder([...candidates], 'date-asc').map((item) => item.date),
    [1, 2, 3]
  )
  assert.deepEqual(
    sortCandidatesByOrder([...candidates], 'date-desc').map((item) => item.date),
    [3, 2, 1]
  )
  assert.deepEqual(
    candidateOrderOptions('出场').map((option) => option.name),
    ['出场正序', '出场倒序', '名称正序']
  )
  assert.deepEqual(
    candidateOrderOptions('发布').map((option) => option.name),
    ['发布正序', '发布倒序', '名称正序']
  )
})

test('character dates take priority, then work groups, then positions with unset entries last', () => {
  const candidates = [
    { id: '8', name: 'A', date: 2, workIds: [7], appearanceOrder: null },
    { id: '10', name: 'B', date: 2, workIds: [7], appearanceOrder: 3 },
    { id: '2', name: 'C', date: 2, workIds: [7], appearanceOrder: 3 },
    { id: '3', name: 'D', date: 2, workIds: [7], appearanceOrder: 0 },
    { id: '4', name: 'E', date: 2, workIds: [7], appearanceOrder: null },
    { id: '5', name: 'F', date: 1, workIds: [7], appearanceOrder: 9 },
    { id: '6', name: 'G', date: 2, workIds: [1], appearanceOrder: 1 },
    { id: '7', name: 'H', date: 2, workIds: [1], appearanceOrder: 0 },
  ]
  const names = (order: string) =>
    sortCharactersByOrder([...candidates], order)
      .map((item) => item.name)
      .join('')
  assert.equal(names('date-asc'), 'FDCBAEHG')
  assert.equal(names('date-desc'), 'CBDAEGHF')
  assert.equal(names('name-asc'), 'ABCDEFGH')

  const legacy = candidates.map((item) => ({ ...item, appearanceOrder: null }))
  for (const order of ['date-asc', 'date-desc']) {
    assert.deepEqual(sortCharactersByOrder([...legacy], order), sortCandidatesByOrder([...legacy], order))
  }
})
