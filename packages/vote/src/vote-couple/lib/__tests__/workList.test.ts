import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'
import * as source from '../../../common/lib/voteObjectsDataSource'
import * as roleFilters from '../../../vote-character/lib/workList'
import * as musicFilters from '../../../vote-music/lib/albumList'
import * as filters from '../workList'

function voteObjects(workId: number, name: string, type: string, label: string) {
  return {
    voteYear: 12,
    groups: [
      {
        group: name,
        items: [
          {
            candidateId: workId,
            name: '测试候选',
            nameJp: '',
            type,
            firstAppearance: null,
            workIds: [workId],
            workTypes: [type],
            imageUrl: null,
            aliases: [],
          },
        ],
      },
    ],
    filterMeta: { kinds: [{ type, label }], works: [{ workId, name, type }] },
    aliasMap: {},
  }
}

test('character and CP filters use character metadata, apply immediately and remain independent', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async (url: string) =>
      new Response(
        JSON.stringify(
          url.includes('/characters?')
            ? voteObjects(91001, '后端新增作品', 'new', '后端新作分类')
            : voteObjects(91002, '仅音乐作品', 'CD', '后端音乐分类')
        )
      )
  )
  await source.loadVoteObjects()
  await nextTick()

  assert.deepEqual(filters.worksListAfterFilter.value, [{ name: '后端新增作品', value: 'new' }])
  assert.deepEqual(filters.kinds.value, [{ name: '后端新作分类', value: 'new' }])
  assert.deepEqual(filters.filterForKind.value, [{ name: '后端新作分类', value: 'new' }])
  assert.deepEqual(roleFilters.kinds.value, filters.kinds.value)
  assert.deepEqual(roleFilters.worksListAfterFilter.value, filters.worksListAfterFilter.value)

  filters.toggleKind({ name: '后端新作分类', value: 'new' })
  assert.deepEqual(filters.worksListAfterFilter.value, [])
  assert.deepEqual(filters.filterForKind.value, [])
  assert.deepEqual(roleFilters.worksListAfterFilter.value, [{ name: '后端新增作品', value: 'new' }])
  filters.resetFilter()
  assert.deepEqual(filters.worksListAfterFilter.value, [{ name: '后端新增作品', value: 'new' }])
  assert.deepEqual(musicFilters.albumsListAfterFilter.value, [{ name: '仅音乐作品', value: 'CD' }])
})
