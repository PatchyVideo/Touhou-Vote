import assert from 'node:assert/strict'
import test from 'node:test'
import { candidateOrderOptions, sortCandidatesByOrder } from '../candidateOrder'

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
