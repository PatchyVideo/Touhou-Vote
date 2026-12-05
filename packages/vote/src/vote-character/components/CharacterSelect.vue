<template>
  <CandidateDialog :open="open" title="请选择角色" @close="close()">
    <div v-if="!characterHonmeiIsSelected" class="flex items-center gap-2 lg:gap-3">
      <div class="flex-1 min-w-0">
        <CandidateSearchInput v-model="keyword" type="character" />
      </div>
      <VoteSelect v-model:selected="order" :item-list="orderOptions" class="flex-shrink-0" compact />
    </div>

    <div v-if="!characterHonmeiIsSelected" class="hidden lg:block">
      <small>可通过名称、外号、所属作品来搜索，支持部分匹配和拼音匹配</small>
    </div>

    <AdvancedFilter
      v-if="!characterHonmeiIsSelected"
      :filter="characterWorkFilter"
      kind-label="初登场作品种类"
      work-label="初登场作品"
      all-label="全部作品"
    />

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
      <div v-for="item in characterList" v-else :key="item.id" class="candidate-result-card flex flex-row p-1">
        <div class="flex-shrink-0 w-1/3 max-w-32">
          <div class="rounded-xl overflow-hidden aspect-ratio-1/1 border border-accent-color-300">
            <img class="object-contain" loading="lazy" :src="item.image ? item.image : characterImages" />
          </div>
        </div>
        <div class="flex-1 min-w-0 p-1 flex flex-col content-between md:p-2">
          <div class="flex-1">
            <div v-if="item.title || item.work[0]" class="truncate text-sm text-textmuted">
              {{ item.title || item.work[0] }}
            </div>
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
  </CandidateDialog>
</template>

<script lang="ts" setup>
import type { PropType } from 'vue'
import { computed, ref } from 'vue'
import { useVModels } from '@vueuse/core'
import AdvancedFilter from '@/common/components/CandidateAdvancedFilter.vue'
import { characterWorkFilter } from '@/vote-character/lib/workList'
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
import CandidateDialog from '@/common/components/CandidateDialog.vue'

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
  keyword.value = ''
  open.value = false
}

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
