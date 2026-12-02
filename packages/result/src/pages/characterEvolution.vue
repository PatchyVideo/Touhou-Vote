<template>
  <ResultNotComputed v-if="resultNotComputed" />
  <div v-else class="mx-1 my-3">
    <!-- Overview -->
    <div
      class="mb-0 md:m-5 p-3 space-y-3 bg-white bg-opacity-80 rounded-t md:bg-opacity-0 md:rounded md:flex md:justify-between md:items-center"
    >
      <div class="flex items-end">
        <img
          src="https://asset.lilywhite.cc/thvote/imgs/thb_reimu.png"
          class="w-10 h-10 col-span-1 row-span-2 rounded"
        />
        <h2 class="text-4xl font-light">角色部门</h2>
        <span class="ml-3 text-xl">投票演进对比</span>
      </div>
      <div class="grid grid-cols-3 gap-1 text-sm md:text-base text-center">
        <div>
          <div>总有效票数</div>
          <div>{{ totalVotesCharacter }}</div>
        </div>
        <div>
          <div>总本命票数</div>
          <div>{{ totalFirstCharacter }}</div>
        </div>
        <div>
          <div>总参投角色数</div>
          <div>{{ totalUniqueItemsCharacter }}</div>
        </div>
      </div>
    </div>
    <div class="md:m-5 px-3 py-1 bg-white bg-opacity-80 rounded-b md:bg-opacity-0 text-sm italic text-gray-700">
      * 本页面为单独角色投票的演进对比页面<br />
      * 请先选择需要对比的角色，最多可以选择十名角色
    </div>
    <!-- Character select -->
    <div class="md:m-5 px-3 py-1 space-y-2 max-w-200">
      <div class="rounded border border-dashed border-accent-600 p-1">
        <div v-if="charactersForEvolution.length" class="flex flex-wrap">
          <div
            @click="deleteCharacter(item)"
            v-for="item in charactersForEvolution"
            :key="item"
            class="px-2 py-0.5 rounded-lg text-sm border border-accent-300 cursor-pointer whitespace-nowrap mb-1 mr-1 bg-accent-600 text-white"
          >
            {{ item + ' X' }}
          </div>
        </div>
        <div v-else class="text-gray-600 text-center text-sm py-1">请选择角色</div>
      </div>
      <div class="flex justify-between flex-wrap">
        <div class="flex-grow md:flex-grow-0 flex justify-between space-x-2">
          <VoteSelect
            class="w-50"
            :item-list="characterItemList"
            v-model:selected="characterSelected"
            selected-name="请选择角色"
          />
          <div
            class="px-3 rounded-xl text-sm text-white flex items-center cursor-pointer"
            :class="ifMoreCharacterCanAdd ? 'bg-accent-600' : 'bg-accent-300'"
            @click="addCharacter(characterSelected.name)"
          >
            添加
          </div>
        </div>
        <div
          class="px-3 py-2 md:py-0 mt-2 md:mt-0 w-full md:w-auto rounded-xl text-sm text-white text-center md:flex md:items-center cursor-pointer"
          :class="charactersForEvolution.length && !queryCharacterEbvolutionLoading ? 'bg-accent-600' : 'bg-accent-300'"
          @click="getCharacterEvolution()"
        >
          提交图表申请请求
        </div>
      </div>
    </div>
    <!-- Evolution result -->
    <transition name="characterEvolutionGraph" mode="out-in">
      <div class="md:mx-5" v-if="showEvolutionGraph">
        <div class="px-3 pt-3 md:pt-1 text-xl border-b border-accent-600">投票演进</div>
        <div class="md:my-1 px-3 py-1 bg-white bg-opacity-80 rounded-b md:bg-opacity-0 text-sm italic text-gray-700">
          * 该图表表示该角色随着投票进程的票数变化情况<br />
          * 其中减少的票数是因为投票人修改自己的投票去掉该角色而导致<br />
          * {{ dateRangeText }}
        </div>
        <div class="px-3 pt-3 md:pt-1 text-lg border-b border-accent-300">总票数演进</div>
        <!-- Graph for vote evolution -->
        <GraphEvolution :x-axis="GraphTimeRange" :data="trend" class="max-w-4xl pt-3 mx-auto" />
        <div class="px-3 pt-3 md:pt-1 text-lg border-b border-accent-300">总本命票数演进</div>
        <!-- Graph for vote evolution -->
        <GraphEvolution :x-axis="GraphTimeRange" :data="trendFirst" class="max-w-4xl pt-3 mx-auto" />
      </div>
    </transition>
  </div>
</template>
<script lang="ts" setup>
import { useResultError } from '@/composables/resultError'
import ResultNotComputed from '@/components/ResultNotComputed.vue'
import { voteStart, voteYear } from '@/lib/voteYear'
import { watchEffect } from 'vue'
import NProgress from 'nprogress'
import { gql, useLazyQuery, useQuery } from '@/composables/graphql'
import type { Query } from '@/composables/graphql'
import { ensureVoteObjectResources, getCharacterNames } from '@/lib/voteObjectResources'
import type { GraphDataLine } from '@/lib/Graph'
import { useResultTimeline } from '@/lib/Graph'
import VoteSelect from '@/components/VoteSelect.vue'
import GraphEvolution from '@/components/GraphEvolution.vue'

const { resultNotComputed, handleResultError } = useResultError()

setSiteTitle('角色投票演进')

const { GraphTimeRange, dateRangeText, setResultTimeline, getTrendData } = useResultTimeline()

const resourceReady = ref(false)
ensureVoteObjectResources()
  .then(() => {
    resourceReady.value = true
  })
  .catch(() => {
    /* Resource load failure leaves fallback state intact. */
  })

const totalUniqueItemsCharacter = ref(-1)
const totalFirstCharacter = ref(-1)
const totalVotesCharacter = ref(-1)
const charactersForEvolution = ref<string[]>([])
const ifMoreCharacterCanAdd = computed<boolean>(
  () => charactersForEvolution.value.length < 10 && !queryCharacterEbvolutionLoading.value
)

const characterItemList = computed(() => {
  void resourceReady.value
  return getCharacterNames()
    .filter((name) => charactersForEvolution.value.findIndex((item2) => item2 === name) === -1)
    .map((name) => {
      return {
        name,
        value: name,
      }
    })
})
const characterSelected = ref({
  name: '',
  value: '',
})
function addCharacter(character: string) {
  if (character === '' || !ifMoreCharacterCanAdd.value) return
  charactersForEvolution.value.push(character)
  characterSelected.value = {
    name: '',
    value: '',
  }
}
function deleteCharacter(character: string) {
  if (!character) return
  if (charactersForEvolution.value.findIndex((item) => item === character) != -1) {
    charactersForEvolution.value.splice(
      charactersForEvolution.value.findIndex((item) => item === character),
      1
    )
  }
}

const trend = ref<GraphDataLine[]>([])
const trendFirst = ref<GraphDataLine[]>([])
const trendCharacterNumber = ref(charactersForEvolution.value.length)
const showEvolutionGraph = ref(false)
async function getCharacterEvolution(): Promise<void> {
  if (!charactersForEvolution.value.length || queryCharacterEbvolutionLoading.value) return
  resultCharacterEbvolution.value = undefined
  showEvolutionGraph.value = false
  trendCharacterNumber.value = charactersForEvolution.value.length
  if (queryCharacterEbvolutionForceDisabled.value)
    loadCharacterEbvolution(undefined, {
      voteStart,
      voteYear,
      names: charactersForEvolution.value,
    })
  else
    queryCharacterEbvolutionMore({
      variables: {
        voteStart,
        voteYear,
        names: charactersForEvolution.value,
      },
      updateQuery(previousQueryResult, { fetchMoreResult }) {
        if (!fetchMoreResult) return previousQueryResult
        return fetchMoreResult
      },
    })?.catch((error) => {
      queryCharacterEbvolutionLoading.value = false
      handleResultError(error)
    })
}
const {
  result: resultCharacterEbvolution,
  load: loadCharacterEbvolution,
  loading: queryCharacterEbvolutionLoading,
  onError: queryCharacterEbvolutionError,
  fetchMore: queryCharacterEbvolutionMore,
  forceDisabled: queryCharacterEbvolutionForceDisabled,
} = useLazyQuery<Query>(
  gql`
    query ($voteStart: DateTimeUtc!, $voteYear: Int!, $names: [String!]!) {
      queryResultTimeline(voteYear: $voteYear) {
        voteStart
        voteEnd
        statisticsEnd
        generatedAt
      }
      queryCharacterTrend(voteStart: $voteStart, voteYear: $voteYear, names: $names) {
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
  {
    voteStart,
    voteYear,
    names: charactersForEvolution.value,
  },
  {
    fetchPolicy: 'network-only',
  }
)
watchEffect(() => {
  if (queryCharacterEbvolutionLoading.value) {
    if (!NProgress.isStarted()) NProgress.start()
  } else {
    if (NProgress.isStarted()) NProgress.done()
  }
})
watchEffect(() => {
  if (resultCharacterEbvolution.value) {
    setResultTimeline(resultCharacterEbvolution.value.queryResultTimeline)
    if (resultCharacterEbvolution.value.queryCharacterTrend) {
      trend.value = []
      trendFirst.value = []
      for (let i = 0; i < trendCharacterNumber.value; i++) {
        trend.value.push(
          getTrendData(charactersForEvolution.value[i], resultCharacterEbvolution.value.queryCharacterTrend[i].trend)
        )
        trendFirst.value.push(
          getTrendData(
            charactersForEvolution.value[i],
            resultCharacterEbvolution.value.queryCharacterTrend[i].trendFirst
          )
        )
      }
      showEvolutionGraph.value = true
    }
  }
})
queryCharacterEbvolutionError(handleResultError)

const {
  result: queryRankingResult,
  loading: queryRankingLoading,
  onError: queryRankingError,
} = useQuery<Query>(
  gql`
    query ($voteStart: DateTimeUtc!, $voteYear: Int!) {
      queryCharacterRanking(voteStart: $voteStart, voteYear: $voteYear) {
        global {
          totalUniqueItems
          totalFirst
          totalVotes
        }
      }
    }
  `,
  {
    voteStart,
    voteYear,
  },
  {
    fetchPolicy: 'network-only',
  }
)
watchEffect(() => {
  if (queryRankingLoading.value) {
    if (!NProgress.isStarted()) NProgress.start()
  } else {
    if (NProgress.isStarted()) NProgress.done()
  }
})
watchEffect(() => {
  if (queryRankingResult.value) {
    if (queryRankingResult.value.queryCharacterRanking.global) {
      totalUniqueItemsCharacter.value = queryRankingResult.value.queryCharacterRanking.global.totalUniqueItems
      totalFirstCharacter.value = queryRankingResult.value.queryCharacterRanking.global.totalFirst
      totalVotesCharacter.value = queryRankingResult.value.queryCharacterRanking.global.totalVotes
    }
  }
})
queryRankingError(handleResultError)
</script>
<style lang="postcss" scoped>
.characterEvolutionGraph-enter-active,
.characterEvolutionGraph-leave-active {
  @apply transition-all duration-200;
}
.characterEvolutionGraph-enter-from,
.characterEvolutionGraph-leave-to {
  @apply opacity-0;
}
</style>
<route lang="yaml">
meta:
  navid: character
</route>
