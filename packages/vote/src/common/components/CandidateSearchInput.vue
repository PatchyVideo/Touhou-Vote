<template>
  <div class="innerBox shadow h-8 w-full flex justify-start items-center">
    <icon-uil-search class="flex-shrink-0 inline mx-2" />
    <input
      v-model="searchContent"
      maxlength="64"
      class="innerBox inline-block h-full outline-none w-full pl-1 text-sm md:text-base"
      :aria-label="props.type === 'character' ? '搜索角色' : '搜索音乐'"
      @keydown.enter="search()"
      :placeholder="props.type === 'character' ? '输入关键词搜索角色' : '输入关键词搜索音乐'"
    />
  </div>
</template>
<script lang="ts" setup>
import { ref, watch } from 'vue'
import { watchThrottled } from '@vueuse/core'

const props = defineProps({
  modelValue: { type: String, default: '' },
  type: {
    type: String,
    validator: (value: string) => {
      return ['character', 'music'].indexOf(value) !== -1
    },
    default: 'character',
  },
})

const emit = defineEmits<{ (event: 'update:modelValue', value: string): void }>()
const searchContent = ref(props.modelValue)
watch(
  () => props.modelValue,
  (value) => {
    if (searchContent.value !== value) searchContent.value = value
  }
)
function search(): void {
  emit('update:modelValue', searchContent.value)
}
watchThrottled(searchContent, search, { throttle: 100 })
</script>
