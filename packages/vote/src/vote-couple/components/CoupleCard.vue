<template>
  <div class="vote-edit-card couple-card p-3 flex flex-col gap-3 h-full" :class="{ 'is-honmei': couple.honmei }">
    <div class="flex items-center justify-between gap-2">
      <div class="font-medium">{{ '投票位' + (indexOfCouple + 1) }}</div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="cp-toggle flex items-center gap-1 px-2 text-sm"
          :aria-pressed="couple.honmei"
          :aria-label="couple.honmei ? '撤销本命' : '选为本命'"
          @click="chooseAsHonmei()"
        >
          <icon-uil-star />
          {{ couple.honmei ? '本命（撤销）' : '选为本命' }}
        </button>
        <button type="button" class="cp-remove" aria-label="移除组合" @click="closeCard()">
          <icon-uil-times />
        </button>
      </div>
    </div>
    <transition-group name="characterList" tag="div" class="grid grid-cols-3 gap-2">
      <div
        v-for="(character, index) in charactersValid"
        :key="index"
        class="relative min-w-0 flex flex-col items-center"
      >
        <button
          type="button"
          class="cp-remove cp-member-remove absolute right-0 top-0 z-1"
          :aria-label="'移除角色 ' + character.name"
          @click="deleteCharacter(index)"
        >
          <icon-uil-times />
        </button>
        <div class="w-full max-w-24 px-2">
          <div class="character-image w-full aspect-ratio-1/1 rounded-xl overflow-hidden">
            <img class="w-full h-full object-contain" :src="character.image ? character.image : characterImages" />
          </div>
        </div>
        <div class="w-full px-1 py-1 text-center text-xs md:text-sm truncate" :title="character.name">
          {{ character.name }}
        </div>
        <button
          type="button"
          class="cp-toggle w-full max-w-32 mt-auto text-xs md:text-sm"
          :aria-pressed="couple.seme === index"
          :aria-label="couple.seme === index ? '撤销主动 ' + character.name : '选为主动 ' + character.name"
          @click="chooseAsSeme(index)"
        >
          {{ couple.seme === index ? '主动（撤销）' : '选为主动' }}
        </button>
      </div>
      <button
        v-if="moreCharacterCanBeSelected"
        key="add"
        type="button"
        class="cp-add rounded-lg min-w-0 flex flex-col items-center justify-center gap-1 py-4 text-sm"
        @click="emit('select-members')"
      >
        <icon-uil-plus class="text-2xl" />
        <span>添加角色</span>
      </button>
    </transition-group>
    <input
      v-model="couple.reason"
      placeholder="点此填写理由（可选）"
      aria-label="投票理由（可选）"
      class="cp-reason rounded-md px-2 py-1.5 w-full text-sm mt-auto"
      type="text"
    />
  </div>
</template>

<script lang="ts" setup>
import type { PropType } from 'vue'
import { computed } from 'vue'
import { useVModel } from '@vueuse/core'
import { Couple } from '@/vote-couple/lib/couple'
import { couples } from '@/vote-couple/lib/voteData'
import { canAddCoupleMember } from '@/vote-couple/lib/memberSelection'
import { Character, character0 } from '@/vote-character/lib/character'
import characterImages from '@/vote-character/assets/defaultCharacterImage.png?url'

const props = defineProps({
  indexOfCouple: {
    type: Number,
    default: 0,
  },
  couple: {
    type: Object as PropType<Couple>,
    required: true,
    default: function () {
      return new Couple()
    },
  },
})
const emit = defineEmits<{
  (event: 'update:couple', value: Couple): void
  (event: 'select-members'): void
}>()
const couple = useVModel(props, 'couple', emit)

const charactersValid = computed<Character[]>(() =>
  couple.value.characters.filter((character) => character.id != character0.id)
)
const moreCharacterCanBeSelected = computed(() =>
  canAddCoupleMember(charactersValid.value.map((character) => character.id))
)

function chooseAsSeme(index: number): void {
  couple.value.seme === index ? (couple.value.seme = -1) : (couple.value.seme = index)
}

function chooseAsHonmei() {
  if (couple.value.honmei) {
    couples.value.map((item) => (item.honmei = false))
  } else {
    couples.value.map((item) => (item.honmei = false))
    couple.value.honmei = true
  }
}

function deleteCharacter(index: number): void {
  if (couple.value.seme === index) couple.value.seme = -1
  else if (couple.value.seme > index) couple.value.seme--
  const characterIndex = couple.value.characters
    .map((character, slot) => ({ character, slot }))
    .filter(({ character }) => character.id !== character0.id)[index].slot
  couple.value.characters.splice(characterIndex, 1)
  couple.value.characters.push(new Character())
}

function closeCard(): void {
  couples.value.splice(props.indexOfCouple, 1)
  couples.value.push(new Couple())
}
</script>

<style lang="postcss" scoped>
.couple-card.is-honmei {
  border-color: var(--color-accent-500);
}
.character-image {
  background: var(--color-surface);
  border: 1px solid var(--color-accent-600);
}
.cp-toggle,
.cp-remove,
.cp-add {
  background: transparent;
  color: var(--color-text);
  box-shadow: none;
  opacity: 1;
  transition: background-color 150ms, color 150ms, border-color 150ms;
}
.cp-toggle {
  min-height: 32px;
  border: 1px solid var(--color-accent-300);
  border-radius: 6px;
}
.cp-toggle:hover,
.cp-remove:hover,
.cp-add:hover {
  background: var(--color-accent-100);
  color: var(--color-accent-800);
}
.cp-toggle[aria-pressed='true'] {
  background: var(--color-accent-200);
  color: var(--color-accent-800);
  border-color: var(--color-accent-500);
  font-weight: 500;
}
.cp-remove {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
}
.cp-member-remove {
  background: var(--color-surface);
}
.cp-add {
  border: 1px dashed var(--color-accent-300);
  min-height: 100px;
}
.cp-reason {
  background: var(--color-surface);
  border: 1px solid var(--color-accent-300);
  color: var(--color-text);
}
.cp-reason::placeholder {
  color: var(--color-text-muted);
}
.cp-toggle:focus-visible,
.cp-remove:focus-visible,
.cp-add:focus-visible,
.cp-reason:focus-visible {
  outline: 2px solid var(--color-accent-600);
  outline-offset: 2px;
}
.characterList-enter-active,
.characterList-leave-active {
  @apply transition transition-all duration-200;
}

.characterList-enter-from,
.characterList-leave-to {
  @apply opacity-0  translate-y-2;
}
</style>
