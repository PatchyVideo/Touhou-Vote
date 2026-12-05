import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick } from 'vue'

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
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { removeItem: () => undefined },
  })
  t.after(() => {
    if (previousStorage) Object.defineProperty(globalThis, 'sessionStorage', previousStorage)
    else Reflect.deleteProperty(globalThis, 'sessionStorage')
  })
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
  const source = await import('../../../common/lib/voteObjectsDataSource')
  const filters = await import('../workList')
  const roleFilters = await import('../../../vote-character/lib/workList')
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
  const musicFilters = await import('../../../vote-music/lib/albumList')
  assert.deepEqual(musicFilters.albumsListAfterFilter.value, [{ name: '仅音乐作品', value: 'CD' }])
})
