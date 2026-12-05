import { computed, ref } from 'vue'
import type { Ref } from 'vue'
import type { Character } from '@/vote-character/lib/character'
import type { createCandidateWorkFilter } from './candidateWorkFilter'
import { filterCharactersByMeta } from './characterSearch'
import { candidateOrderOptions, sortCandidatesByOrder } from './candidateOrder'
import { useCandidateSearch } from './useCandidateSearch'

export function useCharacterCandidateBrowser(
  candidates: Ref<Character[]>,
  filter: ReturnType<typeof createCandidateWorkFilter>
) {
  const keyword = ref('')
  const orderOptions = candidateOrderOptions('出场')
  const order = ref(orderOptions[0])
  const search = useCandidateSearch('character', keyword)
  const filtered = computed(() => {
    if (filter.kinds.value.length && !filter.filterForKind.value.length) return []
    const list = filterCharactersByMeta(
      candidates.value,
      filter.filterForKind.value.map((kind) => kind.value),
      filter.workSelected.value.name || undefined
    )
    return sortCandidatesByOrder(
      keyword.value.trim() ? list.filter((item) => search.matchedIds.value.has(item.id)) : [...list],
      order.value.value
    )
  })
  return { keyword, order, orderOptions, filtered, loading: search.loading, error: search.error }
}
