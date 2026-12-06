<template>
  <div class="page"></div>
  <div class="w-full min-h-100vh flex flex-col">
    <NavVote VoteType="couple" />

    <div v-if="pageDataError" class="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
      <span>加载失败，请稍后重试。</span>
      <button type="button" class="px-4 py-2" @click="retryPageData()">重试</button>
    </div>
    <div v-else-if="pageDataLoading" class="flex-1 flex items-center justify-center p-6 text-center text-gray-500">
      <div class="flex items-center gap-2">
        <icon-uil-spinner-alt class="animate-spin" />
        <span>正在加载 CP 投票数据…</span>
      </div>
    </div>
    <div v-else class="w-full max-w-[1120px] mx-auto flex flex-col p-1 space-y-2 md:p-4 md:space-y-3">
      <div class="baseBoxRoundedShadow p-1 w-full space-y-2">
        <div class="p-1 flex justify-between items-center gap-2 md:text-lg">
          <div>{{ '角色组合(' + couplesValid.length + '/' + CPVOTENUM + ')' }}</div>
          <button
            type="button"
            class="vote-secondary-button h-8 px-2 inline-flex items-center gap-1 text-sm whitespace-nowrap"
            @click="noticeOpen = true"
          >
            <icon-uil-info-circle />
            <span>投票须知</span>
          </button>
        </div>
        <div class="innerBox p-2 space-y-3">
          <transition name="couple" mode="out-in">
            <div v-if="!couplesValid.length" key="no-selecting" class="w-full text-center py-10 space-y-2 md:py-6">
              <div>请点击下方的按钮</div>
              <div>选择一对您喜欢的CP吧!</div>
            </div>
            <div v-else key="selecting">
              <transition-group name="coupleList" tag="div" class="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div
                  v-for="(_couple, index) in couplesValid"
                  :key="index"
                  class="min-w-0 transition transition-all duration-200"
                >
                  <CoupleCard
                    v-model:couple="couplesValid[index]"
                    :index-of-couple="index"
                    @select-members="openCoupleSelection(index)"
                  />
                </div>
              </transition-group>
            </div>
          </transition>
          <transition name="addMore" mode="out-in">
            <button
              v-if="couplesValid.length < CPVOTENUM"
              type="button"
              class="vote-secondary-button w-full flex items-center justify-center gap-2 cursor-pointer select-none p-3"
              @click="addCouple()"
            >
              <icon-uil-plus class="text-lg" />
              <div>添加组合</div>
            </button>
          </transition>
        </div>
      </div>

      <button
        :class="{ buttonDisabled: !couplesValid.length }"
        class="w-full md:w-48 md:mx-auto py-2 flex items-center space-x-1 justify-center"
        @click="checkVote()"
      >
        {{ couplesValid.length ? '提交!' : '请投票' }}
      </button>
    </div>
  </div>
  <CharacterSelect
    v-if="selectedCouple"
    v-model:open="characterSelectOpen"
    :couple-selected="selectedCouple"
    :index-of-couple="couplesValid.indexOf(selectedCouple)"
    @select="addCoupleMember"
  />
  <VoteMessageBox v-if="pageDataReady" v-model:open="noticeOpen" title="投票须知">
    <div class="flex flex-col overflow-auto">
      <div class="space-y-1 p-2">
        <p>CP选取规则：</p>
        <div>
          1. 每组 CP 最少 2 人，最多 3 人 <br />
          <div class="pl-8">
            (1)三人 CP 必须由三个不同的角色组成 <br />
            (2)二人 CP 可以重复选择同一个角色，此时不能添加第三人 <br />
            (3)包含相同角色的组合视为同一 CP，不区分角色顺序和主动方 <br />
          </div>
          2. CP 最多可投 4 组，排名不分先后，可从已选组合中选一组作为本命 <br />
          3. 每组 CP 可选择一位主动方，也可以不选
        </div>
      </div>
      <button class="w-full py-2 flex items-center space-x-1 justify-center" @click="() => (noticeOpen = false)">
        我知道了
      </button>
    </div>
  </VoteMessageBox>
  <VoteMessageBox v-if="pageDataReady" v-model:open="confirmBoxOpen" title="请确定投票内容：">
    <div class="divide-y p-2 break-words">
      <div v-for="(couple, indexCouple) in couplesValid" :key="indexCouple" class="py-1">
        <div>
          {{ '投票位' + (indexCouple + 1) + '：' }}
          <span v-if="couple.honmei" class="text-accent-color-600">（本命CP）</span>
          <span v-for="(character, indexCharacter) in computeCharactersValid(couple.characters)" :key="indexCharacter">
            {{ character.name }}<span v-if="couple.seme === indexCharacter" class="text-accent-color-600">（主动）</span
            ><span v-if="indexCharacter !== computeCharactersValid(couple.characters).length - 1">，</span>
          </span>
        </div>
        <div class="text-sm">{{ '投票理由：' + (couple.reason || '无') }}</div>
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
        <icon-uil-spinner-alt v-if="submitting || loading" class="animate-spin" /><label>{{
          submitting || loading ? '投票中' : '确认投票！'
        }}</label>
      </button>
    </template>
  </VoteMessageBox>
</template>

<script lang="ts" setup>
import { registerVoteDraft } from '@/vote-card/lib/voteDraftBridge'
import { recordSubmittedVote } from '@/common/lib/voteSubmissionStatus'
import { resetCoupleDraftMemory } from './lib/voteData'
import { computed, ref, watch, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { ensureVoteQuestionnaire, handleQuestionnaireGateError } from '@/common/lib/voteGateError'
import { CPVOTENUM, couples, updateVotecouple } from '@/vote-couple/lib/voteData'
import { couplesValid } from '@/vote-couple/lib/coupleList'
import NavVote from '@/common/components/NavVote.vue'
import CoupleCard from '@/vote-couple/components/CoupleCard.vue'
import CharacterSelect from '@/vote-couple/components/CharacterSelect.vue'
import type { Couple } from '@/vote-couple/lib/couple'
import { canAddCoupleMember } from '@/vote-couple/lib/memberSelection'
import VoteMessageBox from '@/common/components/VoteMessageBox.vue'
import type { Character } from '@/vote-character/lib/character'
import { character0 } from '@/vote-character/lib/character'
import { gql, useMutation, useQuery } from '@/graphql'
import type { Mutation, Query, schema } from '@/graphql'
import { voteCoupleComplete, voteToken } from '@/home/lib/user'
import { setSiteTitle } from '@/common/lib/setSiteTitle'
import { popMessageText } from '@/common/lib/popMessage'
import { getDeviceId } from '@/common/lib/deviceId'
import { readFillDuration, startFillTimer } from '@/common/lib/fillTimer'
import { getClientEnv } from '@/common/lib/clientEnv'
import { useSingleFlightSubmit } from '@/common/lib/useSingleFlightSubmit'
import { characterVoteObjectsError, loadCharacterVoteObjects } from '@/common/lib/voteObjectsDataSource'
startFillTimer('cp')

setSiteTitle('CP部门')

const noticeOpen = ref(false)
const characterVoteObjectsSettled = ref(false)
void loadCharacterVoteObjects().finally(() => {
  characterVoteObjectsSettled.value = true
})
const getSubmitCPVoteFailed = ref(false)

const readbackToken = voteToken.value
const {
  result,
  loading: getSubmitCPVoteLoading,
  onError: getSubmitCPVoteError,
  refetch: refetchSubmittedVote,
} = useQuery<Query>(
  gql`
    query ($voteToken: String!) {
      getSubmitCPVote(voteToken: $voteToken) {
        cps {
          idA
          idB
          idC
          active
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
const resultData = computed(() => result.value?.getSubmitCPVote ?? null)
const existingVoteRestored = ref(false)
watchEffect(() => {
  if (readbackToken !== voteToken.value || readbackToken !== localStorage.getItem('voteToken')) return
  if (
    characterVoteObjectsSettled.value &&
    !characterVoteObjectsError.value &&
    resultData.value &&
    !existingVoteRestored.value
  ) {
    recordSubmittedVote('cp', resultData.value.cps, readbackToken)
    updateVotecouple(resultData.value.cps)
    existingVoteRestored.value = true
  }
})
getSubmitCPVoteError((err) => {
  getSubmitCPVoteFailed.value = true
  console.log(err.message)
  if (err.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else popMessageText('获取投票信息失败！失败原因：' + err.message)
})
async function retryPageData(): Promise<void> {
  if (characterVoteObjectsError.value !== null) {
    characterVoteObjectsSettled.value = false
    void loadCharacterVoteObjects().finally(() => {
      characterVoteObjectsSettled.value = true
    })
  }
  if (getSubmitCPVoteFailed.value) {
    getSubmitCPVoteFailed.value = false
    try {
      await refetchSubmittedVote()
    } catch {
      // The query's onError handles the message.
      getSubmitCPVoteFailed.value = true
    }
  }
}
const pageDataError = computed(
  () => getSubmitCPVoteFailed.value || (characterVoteObjectsSettled.value && characterVoteObjectsError.value !== null)
)
const pageDataLoading = computed(
  () =>
    !pageDataError.value &&
    (!characterVoteObjectsSettled.value || getSubmitCPVoteLoading.value || !existingVoteRestored.value)
)
const pageDataReady = computed(() => !pageDataError.value && !pageDataLoading.value)
watch(
  pageDataReady,
  (ready) => {
    if (ready) registerVoteDraft('cp', () => couples.value, resetCoupleDraftMemory)
  },
  { immediate: true }
)

const selectedCouple = ref<Couple | null>(null)
const characterSelectOpen = ref(false)

function openCoupleSelection(index: number): void {
  const couple = couplesValid.value[index]
  if (!couple || !canAddCoupleMember(computeCharactersValid(couple.characters).map((character) => character.id))) return
  selectedCouple.value = couple
  characterSelectOpen.value = true
}

function addCouple(): void {
  const index = couples.value.findIndex((couple) => !couple.valid)
  if (index < 0) return
  const couple = couples.value[index]
  couple.valid = true
  openCoupleSelection(couplesValid.value.indexOf(couple))
}

function addCoupleMember(character: Character): void {
  const couple = selectedCouple.value
  if (!couple || !couple.valid || character.id === character0.id) return
  const ids = computeCharactersValid(couple.characters).map((member) => member.id)
  if (!canAddCoupleMember(ids, character.id)) return
  const index = couple.characters.findIndex((member) => member.id === character0.id)
  if (index >= 0) couple.characters[index] = character
}

const confirmBoxOpen = ref(false)

function computeCharactersValid(characterList: Character[]): Character[] {
  return characterList.filter((character) => character.id != character0.id)
}

function checkVote(): void {
  if (!couplesValid.value.length) return
  for (let i = 0; i < couplesValid.value.length; i++)
    if (computeCharactersValid(couplesValid.value[i].characters).length < 2) {
      popMessageText(`第 ${i + 1} 组 CP 至少需要 2 名 角色！`)
      return
    }
  for (let i = 0; i < couplesValid.value.length; i++)
    if (
      computeCharactersValid(couplesValid.value[i].characters).length === 3 &&
      (couplesValid.value[i].characters[2].id === couplesValid.value[i].characters[0].id ||
        couplesValid.value[i].characters[2].id === couplesValid.value[i].characters[1].id ||
        couplesValid.value[i].characters[1].id === couplesValid.value[i].characters[0].id)
    ) {
      popMessageText(`第 ${i + 1} 组 的相同角色只允许二人CP！`)
      return
    }
  for (let i = 0; i < couplesValid.value.length; i++)
    for (let j = i + 1; j < couplesValid.value.length; j++) {
      let characterOverlapNumber = 0
      for (let m = 0; m < computeCharactersValid(couplesValid.value[i].characters).length; m++)
        for (let n = 0; n < computeCharactersValid(couplesValid.value[j].characters).length; n++) {
          if (
            computeCharactersValid(couplesValid.value[i].characters)[m].id ===
            computeCharactersValid(couplesValid.value[j].characters)[n].id
          ) {
            characterOverlapNumber++
          }
        }
      // Special condition: couplesValid[i] has two same character: CharacterX while couplesValid[j] also has two same CharacterX is invalid which will make it ">"
      if (
        characterOverlapNumber >=
        Math.max(
          computeCharactersValid(couplesValid.value[i].characters).length,
          computeCharactersValid(couplesValid.value[j].characters).length
        )
      ) {
        // Special condition: couplesValid[i] has two same character: CharacterX while couplesValid[j](two different characters) has CharacterX is NOT invalid
        if (
          (couplesValid.value[i].characters[0].id === couplesValid.value[i].characters[1].id &&
            couplesValid.value[j].characters[0].id != couplesValid.value[j].characters[1].id) ||
          (couplesValid.value[i].characters[0].id != couplesValid.value[i].characters[1].id &&
            couplesValid.value[j].characters[0].id === couplesValid.value[j].characters[1].id)
        ) {
          continue
        }
        popMessageText(`第 ${i + 1} 组与第 ${j + 1} 组 CP 重复了！`)
        return
      }
    }
  if (ensureVoteQuestionnaire(router)) confirmBoxOpen.value = true
}

const CPSubmit = computed<schema.CpSubmit[]>(() =>
  couplesValid.value.map((item) => {
    const characters = computeCharactersValid(item.characters)
    const active = characters[item.seme]?.id
    return {
      idA: characters[0].id,
      idB: characters[1].id,
      ...(characters[2] ? { idC: characters[2].id } : {}),
      ...(active ? { active } : {}),
      first: item.honmei,
      reason: item.reason,
    }
  })
)
const router = useRouter()
const { submitting, run: runVoteSubmit } = useSingleFlightSubmit()
async function vote(): Promise<void> {
  await runVoteSubmit(async () => {
    if (!ensureVoteQuestionnaire(router)) {
      confirmBoxOpen.value = false
      return
    }
    const token = voteToken.value
    const submittedRows = CPSubmit.value.map((row) => ({ ...row }))
    const result = await mutate({
      content: {
        voteToken: token,
        cps: submittedRows,
        deviceId: getDeviceId(),
        fillDurationMs: readFillDuration('cp'),
        clientEnv: getClientEnv(),
      },
    })
    if (token !== voteToken.value) return
    if (!result) return // Apollo onError has already displayed the failure.
    if (result.data?.submitCPVote !== true) {
      popMessageText('投票未提交成功，请重试')
      return
    }
    recordSubmittedVote('cp', submittedRows, token)
    voteCoupleComplete.value = true
    popMessageText('投票成功！')
    router.push({ path: '/', query: { tab: 1, openList: 'vote', open: 1 } })
  })
}
const { mutate, loading, onError } = useMutation<Mutation>(
  gql`
    mutation ($content: CPSubmitGQL!) {
      submitCPVote(content: $content)
    }
  `
)
onError((error) => {
  if (handleQuestionnaireGateError(error, router)) {
    confirmBoxOpen.value = false
    return
  }
  console.log(error.graphQLErrors?.[0]?.extensions)
  if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else if (error.networkError) popMessageText('投票失败，请检查网络连接后重试。')
  else
    popMessageText('投票失败，原因：' + (error.graphQLErrors?.[0]?.extensions?.human_readable_message || '请稍后重试'))
})
</script>

<style lang="postcss" scoped>
.addMore-enter-active,
.addMore-leave-active,
.couple-enter-active,
.couple-leave-active {
  @apply transition-all duration-200;
}
.addMore-enter-from,
.addMore-leave-to,
.couple-enter-from,
.couple-leave-to {
  @apply opacity-0;
}
.coupleList-enter-active,
.coupleList-leave-active {
  @apply transition transition-all duration-200;
}

.coupleList-enter-from,
.coupleList-leave-to {
  @apply opacity-0  translate-y-2;
}
</style>
