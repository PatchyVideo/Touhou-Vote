<template>
  <CandidateDialog :open="open" :title="`选择第 ${indexOfCouple + 1} 组 CP 的角色`" @close="close()">
    <div class="flex items-center gap-2 lg:gap-3">
      <div class="flex-1 min-w-0">
        <CandidateSearchInput v-model="keyword" type="character" />
      </div>
      <VoteSelect v-model:selected="order" :item-list="orderOptions" class="flex-shrink-0" compact />
    </div>

    <div class="hidden lg:block">
      <small>可通过名称、外号、所属作品来搜索，支持部分匹配和拼音匹配</small>
    </div>

    <AdvancedFilter
      :filter="characterWorkFilter"
      kind-label="初登场作品种类"
      work-label="初登场作品"
      all-label="全部作品"
    />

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
      <div v-for="item in characterListLeftWithFilter" :key="item.id" class="candidate-result-card p-1 flex">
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
  </CandidateDialog>
</template>

<script lang="ts" setup>
import type { PropType } from 'vue'
import { computed, ref } from 'vue'
import { useVModels } from '@vueuse/core'
import AdvancedFilter from '@/common/components/CandidateAdvancedFilter.vue'
import VoteSelect from '@/common/components/VoteSelect.vue'
import characterImages from '@/vote-character/assets/defaultCharacterImage.png?url'
import { character0 } from '@/vote-character/lib/character'
import type { Character } from '@/vote-character/lib/character'
import { canAddCoupleMember } from '@/vote-couple/lib/memberSelection'
import { characterList } from '@/vote-character/lib/characterList'
import { Couple } from '@/vote-couple/lib/couple'
import { characterWorkFilter } from '@/vote-couple/lib/workList'
import { useCharacterCandidateBrowser } from '@/common/lib/useCharacterCandidateBrowser'
import CandidateSearchInput from '@/common/components/CandidateSearchInput.vue'
import CandidateDialog from '@/common/components/CandidateDialog.vue'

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
  keyword.value = ''
  open.value = false
}

const {
  keyword,
  order,
  orderOptions,
  filtered: characterListLeftWithFilter,
  loading: candidateSearchLoading,
  error: candidateSearchError,
} = useCharacterCandidateBrowser(characterList, characterWorkFilter)

function characterSelect(id: string): void {
  const target = characterListLeftWithFilter.value.find((character) => character.id === id)
  const ids = selectedIds.value
  if (!target || !canAddCoupleMember(ids, id)) return
  emit('select', target)
  if (!canAddCoupleMember([...ids, id])) close()
}
</script>
