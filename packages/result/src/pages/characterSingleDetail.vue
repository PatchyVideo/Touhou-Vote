<template>
  <ResultNotComputed v-if="resultNotComputed" />
  <div v-else class="mx-1 my-3">
    <!-- Overview -->
    <div
      class="mb-0 md:mx-5 p-3 space-y-3 bg-white bg-opacity-80 rounded-t md:bg-opacity-0 md:rounded md:flex md:flex-wrap md:justify-between md:items-center"
    >
      <div class="flex items-end">
        <img :src="characterImg" class="w-10 h-10 col-span-1 row-span-2 rounded" />
        <h2 class="text-4xl font-light">{{ characterName }}</h2>
        <span class="ml-3 text-xl">角色信息</span>
      </div>
      <div class="grid grid-cols-3 md:grid-cols-6 gap-1 text-sm md:text-base text-center">
        <div>
          <div>票数</div>
          <div>{{ voteCount }}</div>
        </div>
        <div>
          <div>本命票数</div>
          <div>{{ firstVoteCount }}</div>
        </div>
        <div>
          <div>本命率</div>
          <div>{{ firstVotePercentage }}</div>
        </div>
        <div>
          <div>票数全局占比</div>
          <div>{{ votePercentage }}</div>
        </div>
        <div>
          <div>本命全局占比</div>
          <div>{{ firstPercentage }}</div>
        </div>
        <div>
          <div>投票理由</div>
          <router-link
            class="underline"
            v-if="numReasons > 0"
            :to="
              '/characterReason?rank=' +
              characterRank +
              (getAdditionalConstraintString(additionalConstraint) === '' ? '' : '&q=' + additionalConstraint)
            "
            >{{ numReasons + '(点此查看)' }}</router-link
          >
          <div v-else>{{ numReasons }}</div>
        </div>
      </div>
    </div>
    <div class="md:mx-5 p-3 py-1 bg-white bg-opacity-80 rounded-b md:bg-opacity-0 text-sm italic text-gray-700">
      * 本页面为单独角色的详细信息页面，下面每个栏目的内容分别有各自的说明<br />
    </div>
    <!-- Vote Evolution -->
    <div class="md:mx-5 p-3">
      <div class="text-2xl py-0.5 border-b border-accent-600">投票演进</div>
      <div class="py-1 bg-white bg-opacity-80 rounded-b md:bg-opacity-0 text-sm italic text-gray-700">
        * 该图表表示该角色随着投票进程的票数变化情况。<br />
        * {{ dateRangeText }}<br />
        * 通过拖动底部和右侧的滑柄或在图表上缩放（鼠标或手指）可以筛选数据范围，也可以点击顶部的图例开关某个数据的显示。
      </div>
      <GraphEvolution :x-axis="GraphTimeRange" :data="trend" class="max-w-4xl pt-3 mx-auto" />
    </div>
    <Questionnaire class="md:mx-5" :q="q" />
  </div>
</template>
<script lang="ts" setup>
import { useResultError } from '@/composables/resultError'
import ResultNotComputed from '@/components/ResultNotComputed.vue'
import { voteStart, voteYear } from '@/lib/voteYear'
import { useRoute } from 'vue-router'
import { gql, useQuery } from '@/composables/graphql'
import type { Query } from '@/composables/graphql'
import NProgress from 'nprogress'
import { ensureVoteObjectResources, getCharacterImage } from '@/lib/voteObjectResources'
import { toPercentageString } from '@/lib/numberFormat'
import type { GraphDataLine } from '@/lib/Graph'
import { useResultTimeline } from '@/lib/Graph'
import { getAdditionalConstraintString, withTargetConstraint } from '@/lib/decodeAdditionalConstraint'
import characterImages from '@/assets/defaultCharacterImage.png?url'
import GraphEvolution from '@/components/GraphEvolution.vue'
import Questionnaire from '@/components/Questionnaire.vue'

const { resultNotComputed, handleResultError } = useResultError()

const { GraphTimeRange, dateRangeText, setResultTimeline, getTrendData, getAddedTrendData } = useResultTimeline()

const route = useRoute()

// 资源索引(后端 vote-objects)异步加载；加载完成后触发图片 computed 重算
const resourceReady = ref(false)
ensureVoteObjectResources()
  .then(() => {
    resourceReady.value = true
  })
  .catch(() => {
    /* Resource load failure leaves fallback state intact. */
  })

const characterRank = ref(
  Number(route.query.rank ? (Array.isArray(route.query.rank) ? route.query.rank[0] : route.query.rank) : 1)
)
const additionalConstraint = computed(() =>
  String(route.query.q ? (Array.isArray(route.query.q) ? route.query.q[0] : route.query.q) : '')
)
const characterName = ref('ID：' + characterRank.value)
const characterImg = computed(() => {
  void resourceReady.value
  return getCharacterImage(characterName.value) || characterImages
})
const voteCount = ref(-1)
const firstVoteCount = ref(-1)
const firstVotePercentage = ref<number | string>(-1)
const votePercentage = ref<number | string>(-1)
const firstPercentage = ref<number | string>(-1)
const numReasons = ref(-1)
const trend = ref<GraphDataLine[]>([])
const q = ref<string>('NONE')
const { result, loading, onError } = useQuery<Query>(
  gql`
    query ($voteStart: DateTimeUtc!, $voteYear: Int!, $rank: Int!, $query: String) {
      queryResultTimeline(voteYear: $voteYear) {
        voteStart
        voteEnd
        statisticsEnd
        generatedAt
      }
      queryCharacterSingle(voteStart: $voteStart, voteYear: $voteYear, rank: $rank, query: $query) {
        name
        voteCount
        firstVoteCount
        firstVotePercentage
        votePercentage
        firstPercentage
        numReasons
        trend {
          hrs
          cnt
        }
        trendFirst {
          hrs
          cnt
        }
      }
    }
  `,
  getAdditionalConstraintString(additionalConstraint.value) === ''
    ? {
        voteStart,
        voteYear,
        rank: characterRank.value,
      }
    : {
        voteStart,
        voteYear,
        rank: characterRank.value,
        query: getAdditionalConstraintString(additionalConstraint.value),
      }
)
watchEffect(() => {
  if (result.value) {
    setResultTimeline(result.value.queryResultTimeline)
    if (result.value.queryCharacterSingle) {
      characterName.value = result.value.queryCharacterSingle.name
      setSiteTitle(characterName.value)
      q.value = withTargetConstraint(getAdditionalConstraintString(additionalConstraint.value), 'character', [
        characterName.value,
      ])
      voteCount.value = result.value.queryCharacterSingle.voteCount
      firstVoteCount.value = result.value.queryCharacterSingle.firstVoteCount
      firstVotePercentage.value = toPercentageString(result.value.queryCharacterSingle.firstVotePercentage)
      votePercentage.value = toPercentageString(result.value.queryCharacterSingle.votePercentage)
      firstPercentage.value = toPercentageString(result.value.queryCharacterSingle.firstPercentage)
      numReasons.value = result.value.queryCharacterSingle.numReasons
      trend.value = []
      trend.value.push(
        getTrendData('总票数', result.value.queryCharacterSingle.trend),
        getAddedTrendData('新增票数', result.value.queryCharacterSingle.trend),
        getTrendData('总本命票数', result.value.queryCharacterSingle.trendFirst),
        getAddedTrendData('新增本命票', result.value.queryCharacterSingle.trendFirst)
      )
    }
  }
})
onError(handleResultError)
watchEffect(() => {
  if (loading.value) {
    if (!NProgress.isStarted()) NProgress.start()
  } else {
    if (NProgress.isStarted()) NProgress.done()
  }
})
</script>
<route lang="yaml">
meta:
  navid: character
</route>
