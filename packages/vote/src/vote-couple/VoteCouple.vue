<template>
  <div class="page"></div>
  <div class="w-full min-h-100vh flex flex-col">
    <NavVote VoteType="couple" />

    <div v-if="pageDataError" class="flex-1 flex items-center justify-center p-6 text-center">
      加载失败，请稍后刷新重试...
    </div>
    <div v-else-if="pageDataLoading" class="flex-1 flex items-center justify-center p-6 text-center text-gray-500">
      <div class="flex items-center gap-2">
        <icon-uil-spinner-alt class="animate-spin" />
        <span>正在加载 CP 投票数据…</span>
      </div>
    </div>
    <div v-else class="md:flex-grow flex flex-wrap md:content-center p-1 space-y-2 md:w-1/2 3xl:w-1/4 md:m-auto">
      <div class="baseBoxRoundedShadow p-1 w-full space-y-2">
        <div class="p-1 flex justify-between items-center md:text-base xl:text-xl 2xl:text-2xl">
          <div>{{ '角色组合(' + couplesValid.length + '/' + CPVOTENUM + ')' }}</div>
          <div
            class="text-base text-accent-color-600 underline cursor-pointer transition transition-colors hover:text-accent-color-800"
            @click="() => (noticeOpen = true)"
          >
            投票须知
          </div>
        </div>
        <div class="innerBox p-2 space-y-2">
          <transition name="couple" mode="out-in">
            <div v-if="!couplesValid.length" key="no-selecting" class="w-full text-center py-10 space-y-2">
              <div>请点击下方的按钮</div>
              <div>选择一对您喜欢的CP吧!</div>
            </div>
            <div v-else key="selecting">
              <transition-group name="coupleList" tag="div">
                <div
                  v-for="(_couple, index) in couplesValid"
                  :key="index"
                  class="transition transition-all duration-200 mb-2"
                >
                  <CoupleCard v-model:couple="couplesValid[index]" :index-of-couple="index" />
                </div>
              </transition-group>
            </div>
          </transition>
          <transition name="addMore" mode="out-in">
            <div
              v-if="couplesValid.length < CPVOTENUM"
              class="baseBoxRoundedShadow w-full text-center cursor-pointer select-none p-2"
              @click="addCouple()"
            >
              <icon-uil-plus class="text-lg" />
              <div>添加组合</div>
            </div>
          </transition>
        </div>
      </div>

      <button
        :class="{ buttonDisabled: !couplesValid.length }"
        class="w-full py-2 flex items-center space-x-1 justify-center"
        @click="checkVote()"
      >
        {{ couplesValid.length ? '提交!' : '请投票' }}
      </button>
    </div>
  </div>
  <VoteMessageBox v-if="pageDataReady" v-model:open="noticeOpen" title="投票须知">
    <div class="flex flex-col overflow-auto">
      <div class="space-y-1 p-2">
        <p>CP选取规则：</p>
        <div>
          1. CP最低2人，最高3人 <br />
          <div class="pl-8">
            (1)可选取三个不同的角色 <br />
            (2)可选取最高两个相同的角色，且此时不允许选取第三个角色 <br />
            (3)同样的角色即使主动方不同也视为同样的CP <br />
          </div>
          2. CP一共可投0-4票，排名不分先后，可从4票中选出一票作为本命票 <br />
          3. CP中可以选择其中的0～1位为攻
        </div>
      </div>
      <button class="w-full py-2 flex items-center space-x-1 justify-center" @click="() => (noticeOpen = false)">
        我知道了
      </button>
    </div>
  </VoteMessageBox>
  <VoteMessageBox v-if="pageDataReady" v-model:open="confirmBoxOpen" title="请确定投票内容：">
    <div class="overflow-auto">
      <div class="divide-y p-2">
        <div v-if="coupleHonmei.honmei" class="py-1">
          <div class="text-lg">
            <label>本命CP：</label>
            <label v-for="(character, index) in computeCharactersValid(coupleHonmei.characters)" :key="character.id"
              >{{ character.name
              }}<label v-if="coupleHonmei.seme === index" class="text-accent-color-600">(主动)</label>，</label
            >
          </div>
        </div>
        <div v-for="(couple, indexCouple) in couplesValidWithoutHonmei" :key="indexCouple" class="py-1">
          <div class="">
            <label>{{ '投票位' + (indexCouple + 1) + '：' }}</label>
            <label v-for="(character, indexCharacter) in computeCharactersValid(couple.characters)" :key="character.id">
              {{ character.name }}
              <label v-if="couple.seme === indexCharacter" class="text-accent-color-600">(主动)</label>
              <label v-if="indexCharacter != computeCharactersValid(couple.characters).length - 1">，</label>
            </label>
          </div>
        </div>
        <div class="italic">*票位序号仅用于核对投票内容，不影响权重<br />*投票期间可随时更改投票内容哦</div>
      </div>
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
    </div>
  </VoteMessageBox>
</template>

<script lang="ts" setup>
import { registerVoteDraft } from '@/vote-card/lib/voteDraftBridge'
import { recordSubmittedVote } from '@/common/lib/voteSubmissionStatus'
import { resetCoupleDraftMemory } from './lib/voteData'
import { computed, ref, watch, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { handleQuestionnaireGateError } from '@/common/lib/voteGateError'
import { CPVOTENUM, couples, updateVotecouple } from '@/vote-couple/lib/voteData'
import { coupleHonmei, couplesValid, couplesValidWithoutHonmei } from '@/vote-couple/lib/coupleList'
import NavVote from '@/common/components/NavVote.vue'
import CoupleCard from '@/vote-couple/components/CoupleCard.vue'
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

function addCouple(): void {
  couples.value[couplesValid.value.length].valid = true
}

const confirmBoxOpen = ref(false)

function computeCharactersValid(characterList: Character[]): Character[] {
  return characterList.filter((character) => character.id != character0.id)
}

function checkVote(): void {
  for (let i = 0; i < couplesValid.value.length; i++)
    if (computeCharactersValid(couplesValid.value[i].characters).length < 2) {
      popMessageText('投票位' + (i + 1) + '选择的角色数量小于两个！')
      return
    }
  for (let i = 0; i < couplesValid.value.length; i++)
    if (
      computeCharactersValid(couplesValid.value[i].characters).length === 3 &&
      (couplesValid.value[i].characters[2].id === couplesValid.value[i].characters[0].id ||
        couplesValid.value[i].characters[2].id === couplesValid.value[i].characters[1].id ||
        couplesValid.value[i].characters[1].id === couplesValid.value[i].characters[0].id)
    ) {
      popMessageText('投票位' + (i + 1) + '不能填写两个相同的角色！（相同的角色只允许二人CP）')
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
        popMessageText('投票位' + (i + 1) + '投票位' + (j + 1) + '重复！')
        return
      }
    }
  confirmBoxOpen.value = true
}

const CPSubmit = computed<schema.CpSubmit[]>(() =>
  couplesValid.value.map((item) => {
    if (item.seme === -1)
      if (computeCharactersValid(item.characters).length === 3)
        return {
          idA: computeCharactersValid(item.characters)[0].id,
          idB: computeCharactersValid(item.characters)[1].id,
          idC: computeCharactersValid(item.characters)[2].id,
          first: item.honmei,
          reason: item.reason,
        }
      else
        return {
          idA: computeCharactersValid(item.characters)[0].id,
          idB: computeCharactersValid(item.characters)[1].id,
          first: item.honmei,
          reason: item.reason,
        }
    else {
      if (computeCharactersValid(item.characters).length === 3)
        return {
          idA: computeCharactersValid(item.characters)[0].id,
          idB: computeCharactersValid(item.characters)[1].id,
          idC: computeCharactersValid(item.characters)[2].id,
          active: item.characters[item.seme].id,
          first: item.honmei,
          reason: item.reason,
        }
      else
        return {
          idA: computeCharactersValid(item.characters)[0].id,
          idB: computeCharactersValid(item.characters)[1].id,
          active: item.characters[item.seme].id,
          first: item.honmei,
          reason: item.reason,
        }
    }
  })
)
const router = useRouter()
const { submitting, run: runVoteSubmit } = useSingleFlightSubmit()
async function vote(): Promise<void> {
  await runVoteSubmit(async () => {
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
    if (result?.data?.submitCPVote !== true) {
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
  if (handleQuestionnaireGateError(error, router)) return
  console.log(error.graphQLErrors?.[0]?.extensions)
  if (error.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else popMessageText('投票失败，原因：' + error.graphQLErrors?.[0]?.extensions?.human_readable_message)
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
