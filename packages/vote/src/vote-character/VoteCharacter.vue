<template>
  <div class="page"></div>
  <div class="w-full min-h-100vh flex flex-col">
    <NavVote VoteType="character" />

    <div v-if="pageDataError" class="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
      <span>加载失败，请稍后重试。</span>
      <button type="button" class="px-4 py-2" @click="retryPageData()">重试</button>
    </div>
    <div v-else-if="pageDataLoading" class="flex-1 flex items-center justify-center p-6 text-center text-gray-500">
      <div class="flex items-center gap-2">
        <icon-uil-spinner-alt class="animate-spin" />
        <span>正在加载角色投票数据…</span>
      </div>
    </div>
    <div v-else class="w-full max-w-[1120px] mx-auto flex flex-col p-1 space-y-2 md:p-4 md:space-y-3">
      <transition name="characterHonmei" mode="out-in">
        <div v-if="charactersVoted.length" class="baseBoxRoundedShadow p-1 w-full">
          <div class="p-1 flex justify-between items-center gap-2 md:text-lg">
            <div>本命角色</div>
            <button
              v-show="characterHonmei.id != character0.id"
              type="button"
              class="vote-secondary-button h-8 px-2 inline-flex items-center gap-1 text-sm whitespace-nowrap"
              aria-label="更换本命角色"
              @click="
                () => {
                  characterHonmeiIsSelected = true
                  characterSelectOpen = true
                }
              "
            >
              <icon-uil-arrows-h />
              <span>更换本命</span>
            </button>
          </div>
          <div class="innerBox p-2">
            <div v-if="characterHonmei.id != character0.id" key="selecting">
              <CharacterHonmeiCard v-model:character-honmei="characterHonmei" />
            </div>
            <div v-else key="no-selecting" class="w-full text-center py-10 space-y-2 md:py-4">
              <div>可以从喜欢的角色中选择一位</div>
              <button
                type="button"
                class="bg-transparent text-textaccent shadow-none opacity-100 hover:bg-accent-color-100"
                @click="
                  () => {
                    characterHonmeiIsSelected = true
                    characterSelectOpen = true
                  }
                "
              >
                <strong class="underline cursor-pointer transition hover:text-accent-color-900"
                  >点击这里把Ta选为您的本命票哦</strong
                >
              </button>
            </div>
          </div>
        </div>
      </transition>

      <div class="baseBoxRoundedShadow p-1 w-full">
        <div class="p-1 flex justify-between md:text-lg">
          <div>
            {{
              '我喜欢的角色(' +
              charactersVotedWithoutHonmei.length +
              '/' +
              (characterHonmei.id != character0.id ? CHARACTERVOTENUM - 1 + ')' : CHARACTERVOTENUM + ')')
            }}
          </div>
        </div>
        <div class="innerBox w-full p-1">
          <transition-group
            name="characterList"
            tag="div"
            class="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 auto-rows-fr gap-2 p-1"
          >
            <div
              v-for="(character, index) in charactersVotedWithoutHonmei"
              :key="character.id"
              class="min-w-0 transition transition-all duration-200"
            >
              <CharacterCard v-model:character="charactersVotedWithoutHonmei[index]" />
            </div>
            <button
              v-if="charactersVotedNumber < CHARACTERVOTENUM"
              key="add"
              type="button"
              class="vote-edit-card shadow-none min-w-0 p-1 pt-5 pb-8 md:py-4 flex flex-col justify-center text-textaccent bg-white opacity-100 hover:bg-accent-color-100"
              @click="
                () => {
                  characterHonmeiIsSelected = false
                  characterSelectOpen = true
                }
              "
            >
              <div class="w-1/2 md:max-w-14 aspect-ratio-1/1 mx-auto">
                <icon-uil-plus class="w-full" />
              </div>
              <div class="w-full p-1 truncate text-center text-xs md:text-base">添加角色</div>
            </button>
          </transition-group>
        </div>
      </div>
      <button
        class="w-full md:w-48 md:mx-auto py-2 flex items-center space-x-1 justify-center"
        :class="{ buttonDisabled: !charactersVotedNumber }"
        @click="checkVote()"
      >
        {{ charactersVotedNumber ? '提交!' : '请投票' }}
      </button>
    </div>
  </div>
  <CharacterSelect
    v-if="pageDataReady"
    v-model:open="characterSelectOpen"
    v-model:characterSelected="characters[charactersVotedNumber]"
    :character-honmei-is-selected="characterHonmeiIsSelected"
  />
  <VoteMessageBox v-if="pageDataReady" v-model:open="confirmBoxOpen" title="请确定投票内容：">
    <div class="divide-y p-2 break-words">
      <div v-if="characterHonmei.honmei" class="py-1">
        <div class="text-lg">
          {{ '本命位：' + characterHonmei.name }}
        </div>
        <div>{{ '投票理由：' + (characterHonmei.reason ? characterHonmei.reason : '无') }}</div>
      </div>
      <div v-for="(character, index) in charactersVotedWithoutHonmei" :key="character.id" class="py-1">
        <div class="">
          {{ '投票位' + (index + 1) + '：' + character.name }}
        </div>
        <div class="text-sm">{{ '投票理由：' + (character.reason ? character.reason : '无') }}</div>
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
import { resetCharacterDraftMemory } from './lib/voteData'
import { computed, ref, watch, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { ensureVoteQuestionnaire, handleQuestionnaireGateError } from '@/common/lib/voteGateError'
import NavVote from '@/common/components/NavVote.vue'
import CharacterSelect from './components/CharacterSelect.vue'
import CharacterHonmeiCard from './components/CharacterHonmeiCard.vue'
import VoteMessageBox from '@/common/components/VoteMessageBox.vue'
import CharacterCard from '@/vote-character/components/CharacterCard.vue'
import { character0 } from '@/vote-character/lib/character'
import { charactersVoted, charactersVotedWithoutHonmei } from '@/vote-character/lib/characterList'
import { CHARACTERVOTENUM, characterHonmei, characters, updateVoteCharacters } from '@/vote-character/lib/voteData'
import { gql, useMutation, useQuery } from '@/graphql'
import type { Mutation, Query, schema } from '@/graphql'
import { voteCharacterComplete, voteToken } from '@/home/lib/user'
import { setSiteTitle } from '@/common/lib/setSiteTitle'
import { popMessageText } from '@/common/lib/popMessage'
import { getDeviceId } from '@/common/lib/deviceId'
import { readFillDuration, startFillTimer } from '@/common/lib/fillTimer'
import { getClientEnv } from '@/common/lib/clientEnv'
import { useSingleFlightSubmit } from '@/common/lib/useSingleFlightSubmit'
import { characterVoteObjectsError, loadCharacterVoteObjects } from '@/common/lib/voteObjectsDataSource'
startFillTimer('character')

setSiteTitle('角色部门')

const router = useRouter()
const voteObjectsSettled = ref(false)
void loadCharacterVoteObjects().finally(() => {
  voteObjectsSettled.value = true
})
const getSubmitCharacterVoteFailed = ref(false)

const readbackToken = voteToken.value
const {
  result,
  loading: getSubmitCharacterVoteLoading,
  onError: getSubmitCharacterVoteError,
  refetch: refetchSubmittedVote,
} = useQuery<Query>(
  gql`
    query ($voteToken: String!) {
      getSubmitCharacterVote(voteToken: $voteToken) {
        characters {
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
const resultData = computed(() => result.value?.getSubmitCharacterVote ?? null)
const existingVoteRestored = ref(false)
watchEffect(() => {
  if (readbackToken !== voteToken.value || readbackToken !== localStorage.getItem('voteToken')) return
  if (voteObjectsSettled.value && !characterVoteObjectsError.value && resultData.value && !existingVoteRestored.value) {
    recordSubmittedVote('role', resultData.value.characters, readbackToken)
    updateVoteCharacters(resultData.value.characters)
    existingVoteRestored.value = true
  }
})
getSubmitCharacterVoteError((err) => {
  getSubmitCharacterVoteFailed.value = true
  console.log(err.message)
  if (err.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else popMessageText('获取投票信息失败！失败原因：' + err.message)
})
async function retryPageData(): Promise<void> {
  if (characterVoteObjectsError.value !== null) {
    voteObjectsSettled.value = false
    void loadCharacterVoteObjects().finally(() => {
      voteObjectsSettled.value = true
    })
  }
  if (getSubmitCharacterVoteFailed.value) {
    getSubmitCharacterVoteFailed.value = false
    try {
      await refetchSubmittedVote()
    } catch {
      // The query's onError handles the message.
      getSubmitCharacterVoteFailed.value = true
    }
  }
}
const pageDataError = computed(
  () => getSubmitCharacterVoteFailed.value || (voteObjectsSettled.value && characterVoteObjectsError.value !== null)
)
const pageDataLoading = computed(
  () =>
    !pageDataError.value &&
    (!voteObjectsSettled.value || getSubmitCharacterVoteLoading.value || !existingVoteRestored.value)
)
const pageDataReady = computed(() => !pageDataError.value && !pageDataLoading.value)
watch(
  pageDataReady,
  (ready) => {
    if (ready) registerVoteDraft('role', () => characters.value, resetCharacterDraftMemory)
  },
  { immediate: true }
)

const charactersVotedNumber = computed<number>(() => charactersVoted.value.length)

const characterSelectOpen = ref(false)
const characterHonmeiIsSelected = ref(false)

const confirmBoxOpen = ref(false)

function checkVote(): void {
  if (charactersVotedNumber.value && ensureVoteQuestionnaire(router)) confirmBoxOpen.value = true
}

const CharacterSubmit = computed<schema.CharacterSubmit[]>(() =>
  characters.value
    .filter((item) => item.id != character0.id)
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
    const submittedRows = CharacterSubmit.value.map((row) => ({ ...row }))
    const result = await mutate({
      content: {
        voteToken: token,
        characters: submittedRows,
        deviceId: getDeviceId(),
        fillDurationMs: readFillDuration('character'),
        clientEnv: getClientEnv(),
      },
    })
    if (token !== voteToken.value) return
    if (!result) return // Apollo onError has already displayed the failure.
    if (result.data?.submitCharacterVote !== true) {
      popMessageText('投票未提交成功，请重试')
      return
    }
    recordSubmittedVote('role', submittedRows, token)
    voteCharacterComplete.value = true
    popMessageText('投票成功！')
    router.push({ path: '/', query: { tab: 1, openList: 'vote', open: 1 } })
  })
}
const { mutate, loading, onError } = useMutation<Mutation>(
  gql`
    mutation ($content: CharacterSubmitGQL!) {
      submitCharacterVote(content: $content)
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
.character-enter-active,
.character-leave-active,
.characterHonmei-enter-active,
.characterHonmei-leave-active {
  @apply transition-all duration-200;
}
.character-enter-from,
.character-leave-to,
.characterHonmei-enter-from,
.characterHonmei-leave-to {
  @apply opacity-0;
}
.characterList-leave-active {
  @apply transition-all duration-200;
}

.characterList-enter,
.characterList-leave-to {
  @apply opacity-0;
}
</style>
