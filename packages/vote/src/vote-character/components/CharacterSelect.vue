<template>
  <transition name="selectBox">
    <div
      v-if="open"
      class="baseBoxRoundedShadow fixed top-1/10 left-0 right-0 h-4/5 flex flex-col p-3 z-51 space-y-2 w-[calc(100%-1rem)] mx-auto max-w-[1440px] md:w-[92vw] md:top-[6vh] md:h-[88vh] text-sm md:text-base xl:text-lg"
    >
      <div class="flex justify-between border-b">
        <div>请选择角色</div>
        <button
          type="button"
          class="bg-transparent text-textaccent shadow-none opacity-100 hover:bg-accent-color-100"
          aria-label="关闭选择框"
          @click="loading || close()"
        >
          <icon-uil-times />
        </button>
      </div>

      <div v-if="!characterHonmeiIsSelected" class="flex justify-between items-center lg:justify-end lg:gap-3">
        <div class="w-1/2 lg:mr-auto">
          <CandidateSearchInput type="character" />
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

      <div v-if="!characterHonmeiIsSelected">
        <small>可通过名称、外号、所属作品来搜索，支持部分匹配和拼音匹配</small>
      </div>

      <AdvancedFilter v-if="!characterHonmeiIsSelected" v-model:open="advancedFilterOpen" />

      <div
        class="innerBox flex-grow min-h-0 overflow-y-auto p-2 grid grid-cols-1 gap-3 content-start lg:grid-cols-2 2xl:grid-cols-3"
      >
        <div v-if="!characterHonmeiIsSelected && characterSearchLoading" class="col-span-full" role="status">
          正在搜索…
        </div>
        <div v-else-if="!characterHonmeiIsSelected && characterSearchError" class="col-span-full" role="alert">
          {{ characterSearchError }}
        </div>
        <!-- eslint-disable vue/no-v-html -->
        <div
          v-if="
            !characterList.length && (characterHonmeiIsSelected || (!characterSearchLoading && !characterSearchError))
          "
          class="col-span-full text-center py-10"
          v-html="
            characterHonmeiIsSelected
              ? '只能从喜欢的角色中选择自己的本命哦<br />请回到上一个界面，点击<strong> + </strong>按钮<br />选择一位自己喜欢的角色吧！'
              : '没有符合条件的角色QAQ'
          "
        ></div>
        <!-- eslint-enable vue/no-v-html -->
        <div v-for="item in characterList" v-else :key="item.id" class="baseBoxRoundedShadow flex flex-row p-1">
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
              <button class="px-3 md:px-5 py-1 text-sm md:text-base" @click="characterSelect(item.id)">选择</button>
            </div>
          </div>
        </div>
      </div>
      <div
        v-if="!characterHonmeiIsSelected"
        class="flex-shrink-0 flex items-center justify-between gap-3 pt-2 border-t border-accent-color-300"
      >
        <div class="flex flex-1 min-w-0 items-center gap-3">
          <span class="text-sm whitespace-nowrap" aria-live="polite">
            已选 <strong class="text-accent-color-600">{{ selectedCount }}/{{ CHARACTERVOTENUM }}</strong>
          </span>
          <div aria-hidden="true" class="h-1.5 flex-1 max-w-24 rounded-full bg-accent-color-200 overflow-hidden">
            <div
              class="h-full rounded-full bg-accent-color-600"
              :style="{ width: (selectedCount / CHARACTERVOTENUM) * 100 + '%' }"
            />
          </div>
        </div>
        <button type="button" class="px-4 py-2 text-sm" @click="close()">完成选择</button>
      </div>
    </div>
  </transition>
  <Mask v-model:open="open" />
</template>

<script lang="ts" setup>
import type { PropType } from 'vue'
import { computed, ref, watchEffect } from 'vue'
import { useVModels } from '@vueuse/core'
import AdvancedFilter from './AdvancedFilter.vue'
import { filterForKind, kinds, workSelected } from '@/vote-character/lib/workList'
import { Character } from '@/vote-character/lib/character'
import characterImages from '@/vote-character/assets/defaultCharacterImage.png?url'
import {
  characterListLeftWithFilter,
  characterSearchError,
  characterSearchLoading,
  charactersVoted,
  charactersVotedWithoutHonmei,
  keyword,
  order,
  orderOptions,
} from '@/vote-character/lib/characterList'
import { CHARACTERVOTENUM, characters } from '@/vote-character/lib/voteData'
import VoteSelect from '@/common/components/VoteSelect.vue'
import CandidateSearchInput from '@/common/components/CandidateSearchInput.vue'
import Mask from '@/common/components/Mask.vue'

const props = defineProps({
  open: {
    type: Boolean,
    required: true,
  },
  characterHonmeiIsSelected: {
    type: Boolean,
    required: true,
    default: true,
  },
  characterSelected: {
    type: Object as PropType<Character>,
    required: true,
    default: function () {
      return new Character()
    },
  },
})
const emit = defineEmits<{
  (event: 'update:open', value: boolean): void
  (event: 'update:characterSelected', value: Character): void
}>()
const { open, characterSelected } = useVModels(props, emit)
function close(): void {
  advancedFilterOpen.value = false
  keyword.value = ''
  open.value = false
}
watchEffect(() => {
  if (!open.value) document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:auto')
  else document.getElementsByTagName('body')[0].setAttribute('style', 'overflow:hidden')
})

const loading = ref(false)
const advancedFilterOpen = ref(false)
const filtersActive = computed(() => filterForKind.value.length !== kinds.value.length || !!workSelected.value.name)

const selectedCount = computed(() => charactersVoted.value.length)

const characterList = computed(() =>
  props.characterHonmeiIsSelected ? charactersVotedWithoutHonmei.value : characterListLeftWithFilter.value
)

function characterSelect(id: string): void {
  const targetCharacter = props.characterHonmeiIsSelected
    ? charactersVotedWithoutHonmei.value.find((item) => item.id === id)
    : characterListLeftWithFilter.value.find((item) => item.id === id)
  if (!targetCharacter) return
  if (props.characterHonmeiIsSelected) {
    characters.value.map((item) => (item.id === id ? (item.honmei = true) : (item.honmei = false)))
    close()
    return
  }
  if (selectedCount.value >= CHARACTERVOTENUM) return
  characterSelected.value = targetCharacter
  // Keep the current search/filter open until the user finishes or fills every slot.
  if (selectedCount.value >= CHARACTERVOTENUM) close()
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
