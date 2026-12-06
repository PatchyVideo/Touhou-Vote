<template>
  <div class="page"></div>
  <div class="w-full min-h-100vh flex flex-col">
    <NavVote VoteType="music" />

    <div v-if="pageDataError" class="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
      <span>加载失败，请稍后重试。</span>
      <button type="button" class="px-4 py-2" @click="retryPageData()">重试</button>
    </div>
    <div v-else-if="pageDataLoading" class="flex-1 flex items-center justify-center p-6 text-center text-gray-500">
      <div class="flex items-center gap-2">
        <icon-uil-spinner-alt class="animate-spin" />
        <span>正在加载曲目投票数据…</span>
      </div>
    </div>
    <div v-else class="w-full max-w-[1120px] mx-auto flex flex-col p-1 space-y-2 md:p-4 md:space-y-3">
      <transition name="musicHonmei" mode="out-in">
        <div v-if="musicsVoted.length" class="baseBoxRoundedShadow p-1 w-full">
          <div class="p-1 flex justify-between items-center gap-2 md:text-lg">
            <div>本命曲目</div>
            <button
              v-show="musicHonmei.id != music0.id"
              type="button"
              class="vote-secondary-button h-8 px-2 inline-flex items-center gap-1 text-sm whitespace-nowrap"
              aria-label="更换本命曲目"
              @click="
                () => {
                  musicHonmeiIsSelected = true
                  musicSelectOpen = true
                }
              "
            >
              <icon-uil-arrows-h />
              <span>更换本命</span>
            </button>
          </div>
          <div class="innerBox p-2">
            <div v-if="musicHonmei.id != music0.id" key="selecting">
              <MusicHonmeiCard v-model:music-honmei="musicHonmei" />
            </div>
            <div v-else key="no-selecting" class="w-full text-center py-10 space-y-2 md:py-4">
              <div>可以从喜欢的曲目中选择一首</div>
              <button
                type="button"
                class="bg-transparent text-textaccent shadow-none opacity-100 hover:bg-accent-color-100"
                @click="
                  () => {
                    musicHonmeiIsSelected = true
                    musicSelectOpen = true
                  }
                "
              >
                <strong class="underline cursor-pointer transition hover:text-accent-color-900">
                  点击这里把它选为您的本命曲哦
                </strong>
              </button>
            </div>
          </div>
        </div>
      </transition>

      <div class="baseBoxRoundedShadow p-1 w-full">
        <div class="p-1 flex justify-between md:text-lg">
          <div>
            {{
              '我喜欢的曲目(' +
              musicsVotedWithoutHonmei.length +
              '/' +
              (musicHonmei.id != music0.id ? MUSICVOTENUM - 1 + ')' : MUSICVOTENUM + ')')
            }}
          </div>
        </div>
        <div class="innerBox w-full p-1">
          <transition-group
            name="musicList"
            tag="div"
            class="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 auto-rows-fr gap-2 p-1"
          >
            <div
              v-for="(music, index) in musicsVotedWithoutHonmei"
              :key="music.id"
              class="min-w-0 transition transition-all duration-200"
            >
              <MusicCard v-model:music="musicsVotedWithoutHonmei[index]" />
            </div>
            <button
              v-if="musicsVotedNumber < MUSICVOTENUM"
              key="add"
              type="button"
              class="vote-edit-card shadow-none min-w-0 p-1 pt-5 pb-8 md:py-4 flex flex-col justify-center text-textaccent bg-white opacity-100 hover:bg-accent-color-100"
              @click="
                () => {
                  musicHonmeiIsSelected = false
                  musicSelectOpen = true
                }
              "
            >
              <div class="w-1/2 md:max-w-14 aspect-ratio-1/1 mx-auto">
                <icon-uil-plus class="w-full" />
              </div>
              <div class="w-full p-1 truncate text-center text-xs md:text-base">添加曲目</div>
            </button>
          </transition-group>
        </div>
      </div>
      <button
        class="w-full md:w-48 md:mx-auto py-2 flex items-center space-x-1 justify-center"
        :class="{ buttonDisabled: !musicsVotedNumber }"
        @click="checkVote()"
      >
        {{ musicsVotedNumber ? '提交!' : '请投票' }}
      </button>
    </div>
  </div>
  <MusicSelect
    v-if="pageDataReady"
    v-model:open="musicSelectOpen"
    v-model:musicSelected="musics[musicsVotedNumber]"
    :music-honmei-is-selected="musicHonmeiIsSelected"
  />
  <VoteMessageBox v-if="pageDataReady" v-model:open="confirmBoxOpen" title="请确定投票内容：">
    <div class="divide-y p-2 break-words">
      <div v-if="musicHonmei.honmei" class="py-1">
        <div class="text-lg">
          {{ '本命位：' + musicHonmei.name }}
        </div>
        <div class="truncate">{{ '专辑：' + musicHonmei.album }}</div>
        <div>{{ '投票理由：' + (musicHonmei.reason ? musicHonmei.reason : '无') }}</div>
      </div>
      <div v-for="(music, index) in musicsVotedWithoutHonmei" :key="music.id" class="py-1">
        <div class="">
          {{ '投票位' + (index + 1) + '：' + music.name }}
        </div>
        <div class="text-sm truncate">{{ '专辑：' + music.album }}</div>
        <div class="text-sm">{{ '投票理由：' + (music.reason ? music.reason : '无') }}</div>
      </div>
      <div class="italic">*票位序号仅用于核对投票内容，不影响权重<br />*投票期间可随时更改投票内容哦</div>
    </div>
    <template #footer>
      <button
        class="w-full py-2 flex items-center space-x-1 justify-center"
        :class="{ buttonDisabled: submitting || loading }"
        :disabled="submitting || loading"
        @click="vote()"
      >
        <icon-uil-spinner-alt v-if="submitting || loading" class="animate-spin" />
        {{ submitting || loading ? '投票中' : '确认投票！' }}
      </button>
    </template>
  </VoteMessageBox>
</template>

<script lang="ts" setup>
import { registerVoteDraft } from '@/vote-card/lib/voteDraftBridge'
import { recordSubmittedVote } from '@/common/lib/voteSubmissionStatus'
import { resetMusicDraftMemory } from './lib/voteData'
import { computed, ref, watch, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { ensureVoteQuestionnaire, handleQuestionnaireGateError } from '@/common/lib/voteGateError'
import NavVote from '@/common/components/NavVote.vue'
import MusicSelect from './components/MusicSelect.vue'
import MusicHonmeiCard from './components/MusicHonmeiCard.vue'
import VoteMessageBox from '@/common/components/VoteMessageBox.vue'
import MusicCard from '@/vote-music/components/MusicCard.vue'
import { music0 } from '@/vote-music/lib/music'
import { musicsVoted, musicsVotedWithoutHonmei } from '@/vote-music/lib/musicList'
import { MUSICVOTENUM, musicHonmei, musics, updateVoteMusics } from '@/vote-music/lib/voteData'
import { gql, useMutation, useQuery } from '@/graphql'
import type { Mutation, Query, schema } from '@/graphql'
import { voteMusicComplete, voteToken } from '@/home/lib/user'
import { setSiteTitle } from '@/common/lib/setSiteTitle'
import { popMessageText } from '@/common/lib/popMessage'
import { getDeviceId } from '@/common/lib/deviceId'
import { readFillDuration, startFillTimer } from '@/common/lib/fillTimer'
import { getClientEnv } from '@/common/lib/clientEnv'
import { useSingleFlightSubmit } from '@/common/lib/useSingleFlightSubmit'
import { loadMusicVoteObjects, musicVoteObjectsError } from '@/common/lib/voteObjectsDataSource'
startFillTimer('music')

setSiteTitle('音乐部门')

const router = useRouter()
const voteObjectsSettled = ref(false)
void loadMusicVoteObjects().finally(() => {
  voteObjectsSettled.value = true
})
const getSubmitMusicVoteFailed = ref(false)

const readbackToken = voteToken.value
const {
  result,
  loading: getSubmitMusicVoteLoading,
  onError: getSubmitMusicVoteError,
  refetch: refetchSubmittedVote,
} = useQuery<Query>(
  gql`
    query ($voteToken: String!) {
      getSubmitMusicVote(voteToken: $voteToken) {
        music {
          id
          first
          reason
        }
      }
    }
  `,
  () => ({
    voteToken: readbackToken,
  }),
  {
    fetchPolicy: 'network-only',
  }
)
const resultData = computed(() => result.value?.getSubmitMusicVote ?? null)
const existingVoteRestored = ref(false)
watchEffect(() => {
  if (readbackToken !== voteToken.value || readbackToken !== localStorage.getItem('voteToken')) return
  if (voteObjectsSettled.value && !musicVoteObjectsError.value && resultData.value && !existingVoteRestored.value) {
    recordSubmittedVote('music', resultData.value.music, readbackToken)
    updateVoteMusics(resultData.value.music)
    existingVoteRestored.value = true
  }
})
getSubmitMusicVoteError((err) => {
  getSubmitMusicVoteFailed.value = true
  console.log(err.message)
  if (err.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else popMessageText('获取投票信息失败！失败原因：' + err.message)
})
async function retryPageData(): Promise<void> {
  if (musicVoteObjectsError.value !== null) {
    voteObjectsSettled.value = false
    void loadMusicVoteObjects().finally(() => {
      voteObjectsSettled.value = true
    })
  }
  if (getSubmitMusicVoteFailed.value) {
    getSubmitMusicVoteFailed.value = false
    try {
      await refetchSubmittedVote()
    } catch {
      // The query's onError handles the message.
      getSubmitMusicVoteFailed.value = true
    }
  }
}
const pageDataError = computed(
  () => getSubmitMusicVoteFailed.value || (voteObjectsSettled.value && musicVoteObjectsError.value !== null)
)
const pageDataLoading = computed(
  () =>
    !pageDataError.value &&
    (!voteObjectsSettled.value || getSubmitMusicVoteLoading.value || !existingVoteRestored.value)
)
const pageDataReady = computed(() => !pageDataError.value && !pageDataLoading.value)
watch(
  pageDataReady,
  (ready) => {
    if (ready) registerVoteDraft('music', () => musics.value, resetMusicDraftMemory)
  },
  { immediate: true }
)

const musicsVotedNumber = computed<number>(() => musicsVoted.value.length)

const musicSelectOpen = ref(false)
const musicHonmeiIsSelected = ref(false)

const confirmBoxOpen = ref(false)

function checkVote(): void {
  if (musicsVotedNumber.value && ensureVoteQuestionnaire(router)) confirmBoxOpen.value = true
}

const MusicSubmit = computed<schema.MusicSubmit[]>(() =>
  musics.value
    .filter((item) => item.id != music0.id)
    .map((item) => {
      return {
        id: item.id,
        reason: item.reason,
        first: item.honmei,
      }
    })
)
const { submitting, run: runVoteSubmit } = useSingleFlightSubmit()
async function vote(): Promise<void> {
  await runVoteSubmit(async () => {
    if (!ensureVoteQuestionnaire(router)) {
      confirmBoxOpen.value = false
      return
    }
    const token = voteToken.value
    const submittedRows = MusicSubmit.value.map((row) => ({ ...row }))
    const result = await mutate({
      content: {
        voteToken: token,
        musics: submittedRows,
        deviceId: getDeviceId(),
        fillDurationMs: readFillDuration('music'),
        clientEnv: getClientEnv(),
      },
    })
    if (token !== voteToken.value) return
    if (!result) return // Apollo onError has already displayed the failure.
    if (result.data?.submitMusicVote !== true) {
      popMessageText('投票未提交成功，请重试')
      return
    }
    recordSubmittedVote('music', submittedRows, token)
    voteMusicComplete.value = true
    popMessageText('投票成功！')
    router.push({ path: '/', query: { tab: 1, openList: 'vote', open: 1 } })
  })
}
const { mutate, loading, onError } = useMutation<Mutation>(
  gql`
    mutation ($content: MusicSubmitGQL!) {
      submitMusicVote(content: $content)
    }
  `
)
onError((error) => {
  if (handleQuestionnaireGateError(error, router)) {
    confirmBoxOpen.value = false
    return
  }
  console.log(error.graphQLErrors?.[0]?.extensions?.error_kind)
  if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else if (error.networkError) popMessageText('投票失败，请检查网络连接后重试。')
  else
    popMessageText('投票失败，原因：' + (error.graphQLErrors?.[0]?.extensions?.human_readable_message || '请稍后重试'))
})
</script>
<style lang="postcss" scoped>
.musicHonmei-enter-active,
.musicHonmei-leave-active {
  @apply transition-all duration-200;
}
.musicHonmei-enter-from,
.musicHonmei-leave-to {
  @apply opacity-0;
}
.musicList-leave-active {
  @apply transition-all duration-200;
}

.musicList-enter,
.musicList-leave-to {
  @apply opacity-0;
}
</style>
