import { draftRevision } from '@/vote-card/lib/voteDraftBridge'
import { draftKeys, restoreVoteDraft, toVoteDraft, type VoteDraft } from '@/common/lib/voteDraft'
import { computed, ref, watch } from 'vue'
import { Character } from './character'
import { characterListFromBackend as characterList } from '@/common/lib/voteObjectsDataSource'
import type { CharacterSubmitQuery } from '@/graphql/__generated__/graphql'

export const CHARACTERVOTENUM = 8

// Honmei data, as New Character if no data
// READONLY
export const characterHonmei = computed<Character>(
  () => characters.value.find((character) => character.honmei) || new Character()
)
// Vote data, including blank ticket seat (as New Character)
export const characters = ref<Character[]>(new Array(CHARACTERVOTENUM).fill(null).map(() => new Character()))

let draftRestored = false
let stopPersistence = watch(characters, setVoteDataCharacters, { deep: true })
function setVoteDataCharacters(): void {
  localStorage.setItem(draftKeys.role, JSON.stringify(characters.value.map(toVoteDraft)))
  draftRevision.value++
}

export function updateVoteCharacters(newVoteData: CharacterSubmitQuery[]): void {
  draftRestored = true
  const charactersDataLocal: VoteDraft[] = JSON.parse(localStorage.getItem(draftKeys.role) || '[]')
  if (JSON.stringify(charactersDataLocal) != '[]') {
    characters.value = charactersDataLocal.map((draft) => restoreVoteDraft(draft, characterList.value, () => new Character()))
  } else if (newVoteData.length) {
    characters.value = new Array(CHARACTERVOTENUM).fill(null).map(() => new Character())
    for (let i = 0; i < newVoteData.length; i++) {
      characters.value[i] = restoreVoteDraft(
        { id: newVoteData[i].id, honmei: newVoteData[i].first || false, reason: newVoteData[i].reason || '' },
        characterList.value,
        () => new Character(),
      )
    }
  }
}

watch(characterList, () => {
  // Loading the catalog must not overwrite a draft before its page restores it.
  if (!draftRestored) return
  characters.value = characters.value.map((draft) => restoreVoteDraft(draft, characterList.value, () => new Character()))
})

export function resetCharacterDraftMemory(): void {
  draftRestored = false
  stopPersistence()
  characters.value = new Array(CHARACTERVOTENUM).fill(null).map(() => new Character())
  stopPersistence = watch(characters, setVoteDataCharacters, { deep: true })
}
