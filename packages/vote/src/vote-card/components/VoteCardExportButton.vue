<template>
  <span class="inline-flex items-center gap-1 flex-shrink-0">
    <button
      style="-webkit-tap-highlight-color: transparent"
      class="vote-secondary-button inline-flex items-center justify-center gap-1 rounded-md h-8 px-2 text-xs leading-4 whitespace-nowrap disabled:cursor-not-allowed"
      :class="{ buttonDisabled: !canExport }"
      :title="access.message || (!departmentVoteComplete ? incompleteMessage : state.error)"
      :disabled="!canExport"
      @click.stop="open"
    >
      <icon-uil-image-download class="block flex-shrink-0" />
      <span>{{ buttonText }}</span>
    </button>
    <button
      v-if="access.status === 'error' || (departmentVoteComplete && state.status === 'error')"
      class="text-xs underline bg-transparent text-textaccent shadow-none hover:bg-transparent"
      @click.stop="retry"
    >
      重试
    </button>
  </span>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { popMessageText } from '@/common/lib/popMessage'
import { voteCharacterComplete, voteCoupleComplete, voteMusicComplete } from '@/home/lib/user'
import { cardAccess, checkCardTime } from '../lib/voteCardAccess'
import { cardDepartments, refreshCardSession } from '../lib/voteCardSession'
import type { Department } from '../lib/types'
const props = defineProps<{ department: Department }>()
const router = useRouter()
const access = cardAccess
const allowed = computed(() => access.value.status === 'allowed')
const departmentVoteComplete = computed(() => {
  const completion = { role: voteCharacterComplete, music: voteMusicComplete, cp: voteCoupleComplete }
  return completion[props.department].value
})
const incompleteMessage = '请先完成投票哦'
const state = computed(() => cardDepartments[props.department])
const canExport = computed(() => allowed.value && departmentVoteComplete.value && state.value.status === 'ready')
const buttonText = computed(() => {
  if (!departmentVoteComplete.value) return '投票后可分享'
  if (access.value.status === 'login') return '请重新登录'
  if (access.value.status === 'ended') return '投票已结束'
  if (access.value.status === 'early') return '尚未开始'
  if (access.value.status === 'checking' || state.value.status === 'loading') return '加载中'
  if (access.value.status === 'error' || state.value.status === 'error') return '读取失败'
  if (state.value.status === 'empty') return '暂无投票'
  return '分享卡片'
})
const emptyMessages = { role: '请先选择角色哦', music: '请先选择音乐哦', cp: '请先选择CP哦' }
function open() {
  if (!checkCardTime()) {
    if (access.value.status === 'login') popMessageText('请重新登录')
    return
  }
  if (!departmentVoteComplete.value) {
    popMessageText(incompleteMessage)
    return
  }
  if (state.value.status === 'empty') {
    popMessageText(emptyMessages[props.department])
    return
  }
  if (state.value.status === 'ready') void router.push({ path: '/vote-card', query: { department: props.department } })
}
function retry() {
  void refreshCardSession(true)
}
</script>
