<template>
  <div class="inline-block relative">
    <button
      ref="VoteSelectRoot"
      type="button"
      class="baseBoxRoundedShadow flex justify-between cursor-pointer p-1 md:px-3 w-full bg-white text-textaccent opacity-100 hover:bg-accent-color-100"
      :aria-expanded="!listHidden"
      :class="{ 'selector-toolbar-control gap-1': compact }"
      @click="listHidden = !listHidden"
    >
      {{ selected.name === '' ? selectedName : selected.name }}
      <div
        class="inline-block transform-gpu origin-center transition-all duration-200"
        :class="{ 'rotate-180': !listHidden }"
      >
        ▼
      </div>
    </button>
    <div
      v-if="itemList.length"
      :aria-hidden="listHidden"
      class="baseBoxRoundedShadow absolute z-52 mt-1 w-full overflow-hidden"
      :class="{ 'p-1': !listHidden }"
      :style="listHidden ? { boxShadow: 'none' } : undefined"
    >
      <ul
        class="space-y-1 overflow-x-hidden overflow-y-auto transform-gpu transition-all duration-200"
        :style="{ marginTop: listHidden ? '-' + 40 * itemList.length + '%' : '0' }"
      >
        <li v-for="(item, index) in itemList" :key="index">
          <button
            type="button"
            class="w-full text-left truncate cursor-pointer bg-transparent text-textaccent shadow-none opacity-100 hover:bg-accent-color-600 hover:text-white"
            :disabled="listHidden"
            @click="selectItem(item)"
          >
            {{ item.name }}
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { ref, shallowRef } from 'vue'
import type { PropType } from 'vue'
import { useEventListener, useVModel } from '@vueuse/core'

interface SelectList {
  name: string
  value: string | number
}

const props = defineProps({
  itemList: {
    type: Array as PropType<SelectList[]>,
    default: () => [],
    required: true,
  },
  selected: {
    type: Object as PropType<SelectList>,
    default: () => {
      return {
        name: '',
        value: '',
      }
    },
    required: true,
  },
  compact: {
    type: Boolean,
    default: false,
  },
  selectedName: {
    type: String,
    default: '请选择',
  },
})

const emit = defineEmits<{
  (event: 'update:selected', value: string): void
}>()

const selected = useVModel(props, 'selected', emit)

const listHidden = ref<boolean>(true)

function selectItem(item: SelectList): void {
  selected.value = item
  listHidden.value = true
  VoteSelectRoot.value?.focus()
}

// Click to hide the list
const VoteSelectRoot = shallowRef<HTMLButtonElement | null>(null)
useEventListener(document, 'click', (e) => {
  if (!VoteSelectRoot.value?.contains(e.target as HTMLElement)) {
    listHidden.value = true
  }
})
</script>
