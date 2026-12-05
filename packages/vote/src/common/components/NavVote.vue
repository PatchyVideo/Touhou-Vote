<template>
  <div class="baseBoxShadow p-2 flex items-center mb-2">
    <BackToHome :show="true" :url="props.VoteType === 'doujin' ? '/?tab=2' : '/?tab=1&openList=vote&open=1'" />
    <div class="font-medium flex-1 min-w-0">{{ '第' + voteYear + '回 中文东方人气投票 - ' + typeChinese }}</div>
    <CompleteTag :state="submissionState" class="ml-2 flex-shrink-0" />
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { voteYear } from '@/common/lib/voteYear'
import BackToHome from '@/common/components/BackToHome.vue'
import CompleteTag from '@/home/components/CompleteTag.vue'
import {
  characterSubmissionState,
  coupleSubmissionState,
  doujinSubmissionState,
  musicSubmissionState,
} from '@/home/lib/user'

const props = defineProps({
  VoteType: {
    type: String,
    validator: (value: string) => ['character', 'music', 'couple', 'doujin'].includes(value),
    default: 'character',
  },
})

const submissionState = computed(() => {
  if (props.VoteType === 'music') return musicSubmissionState.value
  if (props.VoteType === 'couple') return coupleSubmissionState.value
  if (props.VoteType === 'doujin') return doujinSubmissionState.value
  return characterSubmissionState.value
})

const TypeChinese = [
  { name: '角色部门', value: 'character' },
  { name: '音乐部门', value: 'music' },
  { name: 'CP部门', value: 'couple' },
  { name: '作品提名', value: 'doujin' },
]
const typeChinese = computed(
  () => TypeChinese.find((item) => item.value === props.VoteType)?.name || TypeChinese[0].name
)
</script>
