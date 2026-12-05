<template>
  <section
    class="flex-shrink-0 max-h-[34vh] overflow-y-auto rounded-lg border border-accent-color-300 bg-accent-color-100 p-2 space-y-2 lg:flex lg:items-center lg:gap-3 lg:space-y-0"
    aria-label="筛选条件"
  >
    <div class="flex flex-1 min-w-0 flex-wrap gap-1.5" role="group" :aria-label="kindLabel">
      <button
        v-for="kind in kinds"
        :key="kind.value"
        type="button"
        class="filter-kind px-2 py-1 rounded-md text-sm"
        :aria-pressed="filterForKind.some((item) => item.value === kind.value)"
        @click="toggleKind(kind)"
      >
        {{ kind.name }}
      </button>
    </div>
    <div class="flex items-center gap-2 lg:w-1/3 min-w-0">
      <select
        v-model="workSelected"
        :aria-label="workLabel"
        class="flex-1 min-w-0 border border-accent-color-300 rounded-md bg-white px-2 py-2 text-sm"
      >
        <option :value="{ name: '', value: '' }">{{ allLabel }}</option>
        <option v-for="item in worksListAfterFilter" :key="item.name + item.value" :value="item">
          {{ item.name }}
        </option>
      </select>
      <button type="button" class="filter-reset flex-shrink-0 px-2 py-2 text-sm" @click="resetFilter()">重置</button>
    </div>
  </section>
</template>

<script lang="ts" setup>
import type { createCandidateWorkFilter } from '@/common/lib/candidateWorkFilter'

const props = defineProps<{
  filter: ReturnType<typeof createCandidateWorkFilter>
  kindLabel: string
  workLabel: string
  allLabel: string
}>()
const { kinds, filterForKind, workSelected, worksListAfterFilter, toggleKind, resetFilter } = props.filter
</script>

<style lang="postcss" scoped>
.filter-kind {
  @apply bg-white text-textaccent border border-accent-color-300 shadow-none opacity-100 transition-none;
}
.filter-kind[aria-pressed='true'] {
  @apply bg-accent-color-200 text-accent-color-800 border-accent-color-400;
}
.filter-kind:hover {
  @apply border-accent-color-700;
}
.filter-reset {
  @apply bg-transparent text-accent-color-700 shadow-none opacity-100 hover:bg-transparent hover:underline;
}
</style>
