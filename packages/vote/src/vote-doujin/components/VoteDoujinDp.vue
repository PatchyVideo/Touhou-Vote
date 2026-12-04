<template>
  <div v-if="confirmedNotice">
    <div class="flex flex-nowrap items-end gap-2">
      <h2 class="text-xl">
        提名作品 (<icon-uil-spinner-alt
          v-if="getSubmitDojinVoteLoading"
          class="align-text-bottom animate-spin"
        /><template v-else>{{ doujinValid.length }}</template
        >/{{ doujins.length }})
      </h2>
      <CompleteTag :state="doujinSubmissionState" />
      <span>
        为喜欢的同人作品提名
        <span
          class="cursor-pointer text-accent-color-600 hover:text-accent-color-800"
          tabindex="0"
          @click="() => (confirmedNotice = false)"
        >
          [阅读须知]
        </span>
      </span>
    </div>
    <div class="flex flex-col gap-2 mt-1 max-w-80ch">
      <div v-for="(doujin, index) in doujinValid" :key="doujin.url" @click="openEditDoujin(index)">
        <DoujinCardDp v-model:doujin="doujinValid[index]" />
      </div>
      <div
        v-if="doujinValid.length < doujins.length"
        class="baseBoxRoundedShadow flex flex-row justify-center items-center cursor-pointer select-none p-2 border-2 border-accent-color-300 hover:shadow hover:border-accent-color-600 transition-all ease-in-out"
        @click="() => openEditDoujin()"
      >
        <icon-uil-plus class="text-xl" />
        <div class="text-lg">添加提名</div>
      </div>
      <button
        :class="{ buttonDisabled: !doujinValid.length || loading || submitting }"
        :disabled="!doujinValid.length || loading || submitting"
        class="inline-block mx-auto px-16 py-2 flex items-center space-x-1 justify-center"
        @click="!doujinValid.length || vote()"
      >
        <icon-uil-spinner-alt v-if="loading || submitting" class="animate-spin" />
        {{ doujinValid.length ? (loading || submitting ? '提交中...' : '提交!') : '请提名至少一个作品哦' }}
      </button>
    </div>
    <EditDoujin v-model:open="editDoujinOpen" :index="editDoujinIndex" />
  </div>
  <div v-else class="grid place-items-center w-full min-h-full">
    <div class="flex flex-col overflow-auto max-w-70ch">
      <h2 class="mx-auto text-2xl">关于作品提名</h2>
      <div class="prose-lg py-4">
        <p class="indent-lg">欢迎来到新版中文东方人气投票的作品提名。</p>
        <p class="indent-lg">
          您可通过本部门的提名页面，对于
          <strong> 最近3年内发布 </strong>
          的让您觉得
          <strong> 印象最深刻，最想推荐给它人 </strong>
          的作品进行提名。
        </p>
        <p class="indent-lg">
          如果票数足够多，我们会根据大家的提名投票情况和不同的作品分类来选出
          <strong>【年度最受欢迎/最有影响力/最具创意的xx类作品】</strong>
          等奖项。
        </p>
        <p class="indent-lg">根据举办情况，还可能会邀请相应行业的专业人士进行点评哦！</p>
        <p class="italic text-sm">*本活动最终解释权归THBWiki所有</p>
      </div>
      <button class="inline-block mx-auto px-8 py-2" @click="() => (confirmedNotice = true)">我知道了</button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { hasSavedVote, recordSubmittedVote, refreshVoteSubmissionSnapshots } from '@/common/lib/voteSubmissionStatus'
import CompleteTag from '@/home/components/CompleteTag.vue'
import { computed, ref, watchEffect } from 'vue'
import { useLocalStorage } from '@vueuse/core'
import { useSingleFlightSubmit } from '@/common/lib/useSingleFlightSubmit'
import NProgress from 'nprogress'
import EditDoujin from '@/vote-doujin/components/EditDoujin.vue'
import DoujinCardDp from '@/vote-doujin/components/DoujinCardDp.vue'
import { doujins, updateVoteDataDoujins } from '@/vote-doujin/lib/voteData'
import { doujinValid } from '@/vote-doujin/lib/doujinList'
import { gql, useMutation, useQuery } from '@/graphql'
import type { Mutation, Query } from '@/graphql'
import { doujinSubmissionState, voteDoujinComplete, voteToken } from '@/home/lib/user'
import { setSiteTitle } from '@/common/lib/setSiteTitle'
import { popMessageText } from '@/common/lib/popMessage'
import { getDeviceId } from '@/common/lib/deviceId'
import { readFillDuration, startFillTimer } from '@/common/lib/fillTimer'
import { getClientEnv } from '@/common/lib/clientEnv'
import { handleQuestionnaireGateError } from '@/common/lib/voteGateError'
import { useRouter } from 'vue-router'
startFillTimer('doujin')

setSiteTitle('提名作品')

const router = useRouter()

const confirmedNotice = useLocalStorage('confirmedDoujinNotice', false)

const editDoujinOpen = ref(false)
const editDoujinIndex = ref(0)
function openEditDoujin(index = doujinValid.value.length): void {
  editDoujinIndex.value = index
  editDoujinOpen.value = true
}

const {
  result,
  loading: getSubmitDojinVoteLoading,
  onError: getSubmitDojinVoteError,
} = useQuery<Query>(
  gql`
    query ($voteToken: String!) {
      getSubmitDojinVote(voteToken: $voteToken) {
        dojins {
          dojinType
          url
          title
          author
          reason
          imageUrl
        }
      }
    }
  `,
  () => ({
    voteToken: voteToken.value,
  }),
  {
    fetchPolicy: 'network-only',
  }
)
watchEffect(() => {
  if (getSubmitDojinVoteLoading.value) {
    if (!NProgress.isStarted()) NProgress.start()
  } else {
    if (NProgress.isStarted()) NProgress.done()
  }
})
const resultData = computed(() => result.value?.getSubmitDojinVote ?? null)
watchEffect(() => {
  if (resultData.value) {
    recordSubmittedVote('doujin', resultData.value.dojins, voteToken.value)
    updateVoteDataDoujins(resultData.value.dojins)
  }
})
getSubmitDojinVoteError((err) => {
  console.log(err.message)
  if (err.graphQLErrors?.[0]?.extensions?.error_kind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else popMessageText('获取投票信息失败！失败原因：' + err.message)
})

const { submitting, run: runVoteSubmit } = useSingleFlightSubmit()
async function vote(): Promise<void> {
  await runVoteSubmit(async () => {
    const token = voteToken.value
    const result = await mutate({
      content: {
        voteToken: token,
        dojins: doujinValid.value.map((row) => ({ ...row })),
        deviceId: getDeviceId(),
        fillDurationMs: readFillDuration('doujin'),
        clientEnv: getClientEnv(),
      },
    })
    if (token !== voteToken.value) return
    const submitResult = result?.data?.submitDojin
    if (submitResult) {
      const parts = [`已提交 ${submitResult.accepted} 条提名，等待人工审核`]
      if (submitResult.rejected.length) {
        parts.push(`${submitResult.rejected.length} 条未通过：${submitResult.rejected.map((r) => r.reason).join('；')}`)
      }
      if (submitResult.skipped.length) {
        parts.push(`${submitResult.skipped.length} 条为重复提名，已跳过`)
      }
      popMessageText(parts.join('；'))
    } else {
      popMessageText('提名未提交成功，请重试')
      return
    }
    const refreshed = await refreshVoteSubmissionSnapshots(token, ['doujin'])
    if (token !== voteToken.value) return
    if (refreshed) voteDoujinComplete.value = hasSavedVote('doujin')
    confirmedNotice.value = false
  })
}
const { mutate, loading, onError } = useMutation<Mutation>(
  gql`
    mutation ($content: DojinSubmitGQL!) {
      submitDojin(content: $content) {
        accepted
        rejected {
          index
          reason
        }
        skipped {
          index
          reason
        }
      }
    }
  `
)
onError((error) => {
  if (handleQuestionnaireGateError(error, router)) return
  console.log(error.graphQLErrors?.[0]?.extensions?.error_kind)
  const errorKind = error.graphQLErrors?.[0]?.extensions?.error_kind
  if (errorKind === 'REQUEST_TOO_FREQUENT') popMessageText('请求过于频繁！')
  else if (errorKind === 'NOMINATION_CLOSED') popMessageText('提名通道未开放或已关闭')
  else if (errorKind === 'NOMINATION_NOT_CONFIGURED') popMessageText('提名功能暂未开放')
  else popMessageText('投票失败，原因：' + error.graphQLErrors?.[0]?.extensions?.human_readable_message)
})
</script>
