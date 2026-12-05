import test from 'node:test'
import assert from 'node:assert/strict'
import { aggregateSubmissionState, resolveSubmissionState, voteSnapshot } from '../submissionState'

test('vote state distinguishes drafts, saved votes, edits and uncertain server state', () => {
  const saved = voteSnapshot('role', [{ id: '11', first: true, reason: '喜欢' }], false)
  const same = voteSnapshot('role', [{ id: '11', honmei: true, reason: '喜欢', image: 'new.png' }], true)
  const edited = voteSnapshot('role', [{ id: '11', honmei: true, reason: '更喜欢' }], true)
  assert.equal(resolveSubmissionState(null, undefined, false), 'not-started')
  assert.equal(resolveSubmissionState(same, undefined, false), 'draft')
  assert.equal(resolveSubmissionState(same, saved, true), 'submitted')
  assert.equal(resolveSubmissionState(edited, saved, true), 'changed')
  assert.equal(resolveSubmissionState('[]', saved, true), 'changed')
  assert.equal(resolveSubmissionState(edited, undefined, true), 'unknown')
  assert.equal(resolveSubmissionState(null, undefined, true), 'submitted')
  assert.equal(aggregateSubmissionState(['submitted', 'not-started'], false), 'partial')
  assert.equal(aggregateSubmissionState(['submitted', 'draft'], true), 'changed')
})

test('CP compares member order, active role, and unfinished combinations', () => {
  const saved = voteSnapshot('cp', [{ idA: '11', idB: '13', active: '13', first: true }], false)
  const draft = [{ valid: true, characters: [{ id: '11' }, { id: '13' }, { id: '00000000' }], seme: 1, honmei: true }]
  assert.equal(voteSnapshot('cp', draft, true), saved)
  assert.notEqual(voteSnapshot('cp', [{ ...draft[0], seme: 0 }], true), saved)
  assert.notEqual(voteSnapshot('cp', [...draft, { valid: true, characters: [{ id: '11' }] }], true), saved)
})
