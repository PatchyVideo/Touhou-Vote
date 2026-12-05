<template>
  <div>
    <div class="flex flex-nowrap items-end gap-2">
      <h2 class="text-xl">参与投票</h2>
      <span>为您喜爱的角色/曲目/CP投上一票吧！</span>
    </div>
    <div class="flex flex-wrap gap-3 mt-1">
      <div
        v-for="(vote, voteId) in votes"
        :key="voteId"
        class="flex flex-row items-center gap-1 px-4 py-2 rounded-xl border border-accent-color-300"
      >
        <RouterLink :to="'/vote/' + voteId">
          <img
            class="w-32 h-32 object-cover"
            :class="{ 'cp-vote-image': vote.department === 'cp' }"
            :src="vote.image"
          />
        </RouterLink>
        <div class="space-y-2 min-w-0">
          <div>
            <h3 class="text-2xl max-w-17ch" v-text="vote.name"></h3>
            <span class="text-sm" v-text="vote.desc"></span>
          </div>
          <CompleteTag :state="vote.state.value" />
          <div class="flex items-center flex-wrap gap-2">
            <RouterLink :to="'/vote/' + voteId" class="vote-primary-link">
              {{ vote.complete.value ? '修改投票' : '开始投票' }}
            </RouterLink>
            <VoteCardExportButton :department="vote.department" />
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
import {
  characterSubmissionState,
  coupleSubmissionState,
  musicSubmissionState,
  username,
  voteCharacterComplete,
  voteCoupleComplete,
  voteMusicComplete,
} from '../lib/user'
import { setSiteTitle } from '@/common/lib/setSiteTitle'
import CompleteTag from '@/home/components/CompleteTag.vue'

setSiteTitle(String(username.value))

const votes = {
  character: {
    department: 'role' as const,
    name: '角色部门',
    desc: '为喜欢的角色投票',
    image: 'https://image.touhou.ai/i/2026/09/04/6a9a1c884e8d4.png',
    state: characterSubmissionState,
    complete: voteCharacterComplete,
  },
  music: {
    department: 'music' as const,
    name: '音乐部门',
    desc: '为喜欢的音乐投票',
    image: 'https://image.touhou.ai/i/2026/09/24/6ab480dd9de47.png',
    state: musicSubmissionState,
    complete: voteMusicComplete,
  },
  couple: {
    department: 'cp' as const,
    name: 'CP部门',
    desc: '为喜欢的角色组合投票',
    image: 'https://image.touhou.ai/i/2026/10/08/6ac754d10287d.png',
    state: coupleSubmissionState,
    complete: voteCoupleComplete,
  },
}
</script>
<style scoped src="./voteImage.css"></style>
<style scoped lang="postcss">
.vote-primary-link {
  @apply inline-flex items-center justify-center px-4 py-2 rounded-md bg-accent-color-600 text-white hover:bg-accent-color-700 hover:text-white;
}
</style>
