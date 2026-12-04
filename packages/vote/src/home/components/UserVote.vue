<template>
  <div class="min-h-[calc(100vh-44px)] md:min-h-0">
    <!-- Main Content -->
    <div class="w-full p-3 space-y-2">
      <div
        v-for="item in VoteList"
        :key="item.type"
        class="baseBoxRoundedShadow flex w-full p-0.5"
        @click="item.buttonFunction()"
      >
        <div class="w-1/3 p-0.5 overflow-hidden rounded-xl">
          <div class="w-full aspect-1/1">
            <img :src="item.icon" class="object-cover" :class="{ 'cp-vote-image': item.department === 'cp' }" />
          </div>
        </div>
        <div class="w-2/3 p-0.5 flex flex-wrap content-between">
          <div class="w-full space-y-0.5">
            <div class="w-full flex items-center space-x-2">
              <div class="text-xl truncate">{{ item.title }}</div>
            </div>
            <div class="flex items-center gap-2">
              <CompleteTag :state="item.state()" />
              <VoteCardExportButton :department="item.department" />
            </div>
            <div class="text-sm">{{ item.desc }}</div>
          </div>
          <div class="w-full text-right">
            <button class="px-2 py-0.5 text-sm md:px-3 md:py-2">
              {{ item.buttontext() }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import VoteCardExportButton from '@/vote-card/components/VoteCardExportButton.vue'
import { useVoteCardSession } from '@/vote-card/lib/voteCardSession'
useVoteCardSession()
import { useRouter } from 'vue-router'
import {
  characterSubmissionState,
  coupleSubmissionState,
  musicSubmissionState,
  voteCharacterComplete,
  voteCoupleComplete,
  voteMusicComplete,
} from '@/home/lib/user'
import CompleteTag from '@/home/components/CompleteTag.vue'

const router = useRouter()

function voteCharacter(): void {
  router.push('/vote/character')
}
function voteMusic(): void {
  router.push('/vote/music')
}
function voteCouple(): void {
  router.push('/vote/couple')
}

const VoteList = [
  {
    type: 'character',
    department: 'role' as const,
    title: '角色部门',
    icon: 'https://image.touhou.ai/i/2026/09/04/6a9a1c884e8d4.png',
    desc: '为喜欢的角色投票',
    state: () => characterSubmissionState.value,
    buttontext: () => (voteCharacterComplete.value ? '修改结果' : '开始投票'),
    buttonFunction: () => voteCharacter(),
  },
  {
    type: 'music',
    department: 'music' as const,
    title: '音乐部门',
    icon: 'https://image.touhou.ai/i/2026/09/24/6ab480dd9de47.png',
    desc: '为喜欢的音乐投票',
    state: () => musicSubmissionState.value,
    buttontext: () => (voteMusicComplete.value ? '修改结果' : '开始投票'),
    buttonFunction: () => voteMusic(),
  },
  {
    type: 'couple',
    department: 'cp' as const,
    title: 'CP部门',
    icon: 'https://image.touhou.ai/i/2026/10/08/6ac754d10287d.png',
    desc: '为喜欢的角色组合投票',
    state: () => coupleSubmissionState.value,
    buttontext: () => (voteCoupleComplete.value ? '修改结果' : '开始投票'),
    buttonFunction: () => voteCouple(),
  },
]
</script>
<style scoped src="./voteImage.css"></style>
