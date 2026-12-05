<template>
  <section
    v-if="open"
    class="flex-shrink-0 max-h-[40vh] overflow-y-auto rounded-lg border border-accent-color-300 bg-accent-color-100 p-3 space-y-3"
    aria-label="筛选条件"
  >
    <div class="flex flex-col lg:flex-row lg:items-end gap-3">
      <div class="flex-1 min-w-0 space-y-2">
        <div class="font-medium text-sm">收录专辑种类</div>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="kind in kinds"
            :key="kind.value"
            type="button"
            class="filter-kind px-3 py-1 rounded text-sm"
            :aria-pressed="filterForKindTem.some((item) => item.value === kind.value)"
            @click="toggleKind(kind)"
          >
            {{ kind.name }}
          </button>
        </div>
      </div>
      <label class="block w-full lg:w-1/3 space-y-2 min-w-0">
        <span class="block font-medium text-sm">收录专辑</span>
        <select
          v-model="albumSelectedTem"
          class="w-full border border-accent-color-300 rounded bg-white px-2 py-2 text-sm"
        >
          <option :value="{ name: '', value: '' }">全部专辑</option>
          <option v-for="item in albumsListAfterFilterTem" :key="item.name" :value="item">{{ item.name }}</option>
        </select>
      </label>
    </div>
    <div class="flex items-center justify-end gap-2 text-sm">
      <button type="button" class="filter-secondary px-3 py-2 mr-auto" @click="resetFilter()">重置条件</button>
      <button type="button" class="filter-secondary px-3 py-2" @click="cancelFilter()">取消</button>
      <button type="button" class="px-4 py-2" @click="commitFilter()">应用筛选</button>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { watch } from 'vue'
import { useVModels } from '@vueuse/core'
import {
  albumSelectedTem,
  albumsListAfterFilterTem,
  filterForKindTem,
  getAlbumSelectedTem,
  getFilterForKindTem,
  kinds,
  resetAlbumSelectedTem,
  resetFilterForKindTem,
  updateAlbumSelected,
  updateFilterForKind,
  updateFilterForKindTem,
} from '@/vote-music/lib/albumList'

const props = defineProps({
  open: {
    type: Boolean,
    required: true,
  },
})
const emit = defineEmits<{
  (event: 'update:open', value: boolean): void
}>()
const { open } = useVModels(props, emit)
function close(): void {
  open.value = false
}

watch(
  open,
  (isOpen) => {
    if (isOpen) {
      getFilterForKindTem()
      getAlbumSelectedTem()
    }
  },
  { immediate: true }
)

function toggleKind(kind: { name: string; value: string }): void {
  updateFilterForKindTem(kind)
  resetAlbumSelectedTem()
}

function cancelFilter(): void {
  getFilterForKindTem()
  getAlbumSelectedTem()
  close()
}
function commitFilter(): void {
  updateFilterForKind()
  updateAlbumSelected()
  close()
}
function resetFilter(): void {
  resetFilterForKindTem()
  resetAlbumSelectedTem()
}
</script>
<style lang="postcss" scoped>
.filter-kind,
.filter-secondary {
  @apply bg-white text-textaccent border border-accent-color-300 shadow-none opacity-100 transition-none;
}
.filter-kind[aria-pressed='true'] {
  @apply bg-accent-color-600 text-white border-accent-color-600;
}
.filter-kind:hover,
.filter-secondary:hover {
  @apply border-accent-color-700;
}
</style>
