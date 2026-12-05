import { computed } from 'vue'
import { character0 } from './character'
import { characters } from './voteData'
import { characterWorkFilter } from './workList'
import { characterListFromBackend } from '@/common/lib/voteObjectsDataSource'
import { useCharacterCandidateBrowser } from '@/common/lib/useCharacterCandidateBrowser'

export const characterList = characterListFromBackend

export const characterListLeft = computed(() => {
  const votedIds = new Set(characters.value.map((character) => character.id))
  return characterList.value.filter((character) => !votedIds.has(character.id))
})

export const charactersVoted = computed(() => characters.value.filter((chara) => chara.id != character0.id))
export const charactersVotedWithoutHonmei = computed(() => {
  return charactersVoted.value.filter((chara) => !chara.honmei)
})

const browser = useCharacterCandidateBrowser(characterListLeft, characterWorkFilter)
export const {
  keyword,
  order,
  orderOptions,
  loading: characterSearchLoading,
  error: characterSearchError,
  filtered: characterListLeftWithFilter,
} = browser
