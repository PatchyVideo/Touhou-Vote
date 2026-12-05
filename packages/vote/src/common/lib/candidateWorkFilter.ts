import { computed, ref, watch } from 'vue'
import type { Ref } from 'vue'
import type { VoteObjectFilterMeta } from '@touhou-vote/shared/api/voteObjects'

interface SelectList {
  name: string
  value: string
}

export function createCandidateWorkFilter(meta: Ref<VoteObjectFilterMeta>, labels: Record<string, string> = {}) {
  const kinds = computed<SelectList[]>(() =>
    meta.value.kinds.map((kind) => ({ name: labels[kind.type] ?? kind.label, value: kind.type }))
  )
  const filterForKind = ref<SelectList[]>([])
  const workSelected = ref<SelectList>({ name: '', value: '' })
  const worksListAfterFilter = computed<SelectList[]>(() => {
    const activeKinds = new Set(filterForKind.value.map((kind) => kind.value))
    return meta.value.works
      .filter((work) => activeKinds.has(work.type))
      .map((work) => ({ name: work.name, value: work.type }))
  })

  function resetFilter(): void {
    filterForKind.value = [...kinds.value]
    workSelected.value = { name: '', value: '' }
  }

  watch(kinds, resetFilter, { immediate: true })

  function toggleKind(kind: SelectList): void {
    const index = filterForKind.value.findIndex((item) => item.value === kind.value)
    if (index === -1) filterForKind.value.push(kind)
    else filterForKind.value.splice(index, 1)

    // Preserve a selected work while it remains available.
    if (
      workSelected.value.name &&
      !worksListAfterFilter.value.some(
        (work) => work.name === workSelected.value.name && work.value === workSelected.value.value
      )
    ) {
      workSelected.value = { name: '', value: '' }
    }
  }

  return { kinds, filterForKind, workSelected, worksListAfterFilter, toggleKind, resetFilter }
}
