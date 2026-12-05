<template>
  <transition name="selectBox">
    <div
      v-if="open"
      class="baseBoxRoundedShadow fixed top-1/10 left-0 right-0 h-4/5 flex flex-col p-3 z-51 space-y-2 w-[calc(100%-1rem)] mx-auto max-w-[1440px] md:w-[92vw] md:top-[6vh] md:h-[88vh] text-sm md:text-base xl:text-lg"
    >
      <div class="flex justify-between border-b">
        <div>选择第 {{ indexOfCouple + 1 }} 组 CP 的角色</div>
        <button
          type="button"
          class="bg-transparent text-textaccent shadow-none opacity-100 hover:bg-accent-color-100"
          aria-label="关闭选择框"
          @click="loading || close()"
        >
          <icon-uil-times />
        </button>
      </div>

      <div class="flex justify-between items-center lg:justify-end lg:gap-3">
        <div class="shadow rounded h-7 w-1/2 flex justify-start items-center lg:mr-auto">
          <icon-uil-search class="flex-shrink-0 inline ml-2 mr-1" />
          <input
            v-model="searchContent"
            maxlength="64"
            class="inline-block h-full outline-none w-full rounded"
            @keydown.enter="search()"
            :placeholder="'输入关键词搜索角色'"
          />
        </div>
        <VoteSelect v-model:selected="order" :item-list="orderOptions" compact />
        <button
          type="button"
          class="selector-toolbar-control flex gap-1 px-2 md:px-3 transition-none"
          :aria-expanded="advancedFilterOpen"
          @click="advancedFilterOpen = !advancedFilterOpen"
        >
          <icon-uil-filter />
          {{ filtersActive ? '已筛选' : '筛选条件' }}
        </button>
      </div>

      <div><small>可通过名称、外号、所属作品来搜索，支持部分匹配和拼音匹配。</small></div>

      <AdvancedFilter v-model:open="advancedFilterOpen" />

      <div
        class="innerBox flex-grow min-h-0 overflow-y-auto p-2 grid grid-cols-1 gap-3 content-start lg:grid-cols-2 2xl:grid-cols-3"
      >
        <div v-if="candidateSearchLoading" class="col-span-full" role="status">正在搜索…</div>
        <div v-else-if="candidateSearchError" class="col-span-full" role="alert">{{ candidateSearchError }}</div>
        <div
          v-if="!candidateSearchLoading && !candidateSearchError && !characterListLeftWithFilter.length"
          class="col-span-full py-10 text-center"
        >
          没有符合条件的角色
        </div>
        <div v-for="item in characterListLeftWithFilter" :key="item.id" class="baseBoxRoundedShadow p-1 flex">
          <div class="flex-shrink-0 w-1/3 max-w-32">
            <div class="baseBoxRoundedShadow aspect-ratio-1/1 border border-accent-color-600">
              <img class="object-contain" loading="lazy" :src="item.image ? item.image : characterImages" />
            </div>
          </div>
          <div class="flex-1 min-w-0 p-1 flex flex-col content-between md:p-2">
            <div class="flex-1">
              <div class="truncate opacity-60" :style="'color:' + item.color">{{ item.title }}</div>
              <div class="font-semibold truncate text-lg md:text-xl lg:line-clamp-2 lg:whitespace-normal">
                {{ item.name }}
              </div>
            </div>
            <div class="flex justify-end">
              <button
                type="button"
                class="px-3 md:px-5 py-1 text-sm md:text-base"
                :class="{ buttonDisabled: !canAddCoupleMember(selectedIds, item.id) }"
                :disabled="!canAddCoupleMember(selectedIds, item.id)"
                @click="characterSelect(item.id)"
              >
                {{
                  !canAddCoupleMember(selectedIds, item.id)
                    ? selectedIds.includes(item.id)
                      ? '已在组合中'
                      : '组合已选满'
                    : selectedIds.includes(item.id)
                    ? '再次选择'
                    : '选择'
                }}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="flex-shrink-0 border-t border-accent-color-300 pt-2 flex items-center justify-between gap-3">
        <div class="min-w-0 text-sm" aria-live="polite">
          <div class="font-medium">当前组合（{{ selectedCharacters.length }}/3）</div>
          <div v-if="selectedCharacters.length" class="break-words">
            {{ selectedCharacters.map((character) => character.name).join(' × ') }}
          </div>
          <div v-else>请选择至少 2 名角色</div>
          <div v-if="selectedCharacters.length === 2 && canAddCoupleMember(selectedIds)" class="text-xs opacity-70">
            可完成组合，也可选择第三名不同角色
          </div>
        </div>
        <button
          type="button"
          class="flex-shrink-0 px-4 py-2 text-sm"
          :class="{ buttonDisabled: selectedCharacters.length < 2 }"
          :disabled="selectedCharacters.length < 2"
          @click="close()"
        >
          完成组合
        </button>
      </div>
    </div>
  </transition>
  <Mask v-model:open="open" />
</template>

<script lang="ts" setup>
import type { PropType } from 'vue'
import { computed, onBeforeUnmount, ref, watchEffect } from 'vue'
import { useVModels, watchThrottled } from '@vueuse/core'
import AdvancedFilter from './AdvancedFilter.vue'
import VoteSelect from '@/common/components/VoteSelect.vue'
import characterImages from '@/vote-character/assets/defaultCharacterImage.png?url'
import { character0 } from '@/vote-character/lib/character'
import type { Character } from '@/vote-character/lib/character'
import { canAddCoupleMember } from '@/vote-couple/lib/memberSelection'
import { characterList } from '@/vote-character/lib/characterList'
import { Couple } from '@/vote-couple/lib/couple'
import { filterForKind, kinds, workSelected } from '@/vote-couple/lib/workList'
import { filterCharactersByMeta, orderOptions, sortCharactersByOrder } from '@/common/lib/characterSearch'
import { useCandidateSearch } from '@/common/lib/useCandidateSearch'
import Mask from '@/common/components/Mask.vue'

const props = defineProps({
  open: {
    type: Boolean,
    required: true,
  },
  coupleSelected: {
    type: Object as PropType<Couple>,
    required: true,
    default: function () {
      return new Couple()
    },
  },
  indexOfCouple: {
    type: Number,
    required: true,
  },
})
const emit = defineEmits<{
  (event: 'update:open', value: boolean): void
  (event: 'select', value: Character): void
}>()
const { open } = useVModels(props, emit)
const selectedCharacters = computed(() =>
  props.coupleSelected.characters.filter((character) => character.id !== character0.id)
)
const selectedIds = computed(() => selectedCharacters.value.map((character) => character.id))
function close(): void {
  advancedFilterOpen.value = false
  searchContent.value = ''
  keyword.value = ''
  open.value = false
}
watchEffect(() => {
  if (!open.value) document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:auto')
  else document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:hidden')
})

onBeforeUnmount(() => {
  if (open.value) document.body.style.overflow = 'auto'
})

const loading = ref(false)
const advancedFilterOpen = ref(false)
const filtersActive = computed(() => filterForKind.value.length !== kinds.value.length || !!workSelected.value.name)

const order = ref(orderOptions[0])

const characterListLeft = computed<Character[]>(() => {
  let charaList = characterList.value
  const kinds = filterForKind.value.map((k) => k.value)
  charaList = filterCharactersByMeta(charaList, kinds, workSelected.value.name || undefined)
  return charaList
})

const keyword = ref('')
const {
  matchedIds,
  loading: candidateSearchLoading,
  error: candidateSearchError,
} = useCandidateSearch('character', keyword)
const searchContent = ref<string>(keyword.value)
function search(): void {
  keyword.value = searchContent.value
}
watchThrottled(searchContent, search, { throttle: 100 })

const characterListLeftWithFilter = computed<Character[]>(() => {
  const list = keyword.value.trim()
    ? characterListLeft.value.filter((item) => matchedIds.value.has(item.id))
    : characterListLeft.value
  return sortCharactersByOrder([...list], order.value.name)
})

function characterSelect(id: string): void {
  const target = characterListLeftWithFilter.value.find((character) => character.id === id)
  const ids = selectedIds.value
  if (!target || !canAddCoupleMember(ids, id)) return
  emit('select', target)
  if (!canAddCoupleMember([...ids, id])) close()
}
</script>
<style lang="postcss" scoped>
.selectBox-enter-active,
.selectBox-leave-active {
  @apply transition-all duration-200;
}

.selectBox-enter-from,
.selectBox-leave-to {
  @apply opacity-0;
}
</style>
