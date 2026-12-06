import assert from 'node:assert/strict'
import test from 'node:test'
import { voteYear } from '@touhou-vote/shared/data/voteYear'
import { readLocalDraft } from '../../../vote-card/lib/parseVoteCardData'
import { Character } from '../../../../../shared/model/character'
import { Music } from '../../../../../shared/model/music'
import { restoreVoteDraft, toVoteDraft, voteDraftKeys } from '../voteDraft'

test('old role drafts keep vote choices while replacing stale details from backend', () => {
  const old = Object.assign(new Character(), {
    id: '12', name: '旧名称', image: 'https://old.example/role.png', honmei: true, reason: '喜欢',
  })
  const current = Object.assign(new Character(), {
    id: '12', name: '新名称', image: 'https://new.example/role.png', work: ['当前作品'],
  })
  const restored = restoreVoteDraft(old, [current], () => new Character())
  assert.equal(restored.image, 'https://new.example/role.png')
  assert.equal(restored.name, '新名称')
  assert.deepEqual(restored.work, ['当前作品'])
  assert.equal(restored.honmei, true)
  assert.equal(restored.reason, '喜欢')
  assert.deepEqual(toVoteDraft(restored), { id: '12', honmei: true, reason: '喜欢' })
  assert.equal(current.honmei, false)
})

test('minimal music drafts resolve current cover and audio without changing vote fields', () => {
  const current = Object.assign(new Music(), {
    id: '50', image: 'https://new.example/cover.png', music: 'https://new.example/audio.mp3',
  })
  const saved = JSON.parse(JSON.stringify(toVoteDraft({ ...current, honmei: true, reason: '旋律' })))
  const restored = restoreVoteDraft(saved, [current], () => new Music())
  assert.equal(restored.image, 'https://new.example/cover.png')
  assert.equal(restored.music, 'https://new.example/audio.mp3')
  assert.equal(restored.reason, '旋律')
  assert.equal(restored.honmei, true)
})

test('next election starts without previous or unscoped drafts', () => {
  const oldKeys = voteDraftKeys(voteYear - 1)
  const currentKeys = voteDraftKeys(voteYear)
  const storage = new Map<string, string>()
  const local = { getItem: (key: string) => storage.get(key) ?? null }
  for (const key of [...Object.values(oldKeys), 'characters', 'musics', 'couples']) storage.set(key, '[1]')
  for (const category of ['role', 'music', 'cp'] as const) {
    assert.equal(readLocalDraft(category, local).state, 'absent')
    const entry = category === 'cp'
      ? { characters: [{ id: '1' }, { id: '2' }], seme: -1, honmei: false }
      : { id: '1', honmei: false }
    storage.set(currentKeys[category], JSON.stringify([entry]))
    assert.deepEqual(readLocalDraft(category, local), { state: 'present', raw: [entry] })
    assert.equal(storage.get(oldKeys[category]), '[1]')
  }
})
