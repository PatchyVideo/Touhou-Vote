<template>
  <div class="inline-flex align-middle">
    <div
      class="px-1.5 py-0.5 rounded-md border text-xs leading-4 whitespace-nowrap"
      :class="[style, { truncate: props.truncate }]"
      :title="label"
    >
      {{ props.compact && props.state ? compactLabels[props.state] : label }}
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { SubmissionState } from '@/common/lib/submissionState'

const props = withDefaults(
  defineProps<{
    complete?: boolean
    truncate?: boolean
    state?: SubmissionState
    compact?: boolean
  }>(),
  { complete: true, truncate: true, compact: false }
)

const labels: Record<SubmissionState, string> = {
  'not-started': '未开始',
  draft: '草稿',
  submitted: '已提交',
  changed: '有新变动',
  partial: '部分已提交',
  unknown: '待核对',
}
const compactLabels: Record<SubmissionState, string> = {
  'not-started': '未开始',
  draft: '草稿',
  submitted: '已交',
  changed: '变动',
  partial: '部分',
  unknown: '待核',
}
const label = computed(() => (props.state ? labels[props.state] : props.complete ? '完成' : '未完成'))
const style = computed(() => {
  if (props.state === 'changed' || props.state === 'draft') return 'border-amber-300 bg-amber-50 text-amber-800'
  if (props.state === 'submitted') return 'border-green-300 bg-green-50 text-green-800'
  if (props.state === 'partial' || props.state === 'unknown') return 'border-gray-300 bg-gray-100 text-gray-700'
  if (props.state === 'not-started' || !props.complete)
    return 'border-accent-color-300 text-accent-color-800 bg-accent-color-100'
  return 'border-accent-color-400 text-accent-color-800 bg-white'
})
</script>
