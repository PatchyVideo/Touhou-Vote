import { draftRevision } from '@/vote-card/lib/voteDraftBridge'
import { draftKeys, restoreVoteDraft } from '@/common/lib/voteDraft'
import { computed, ref, watch } from 'vue'
import { Couple } from '@/vote-couple/lib/couple'
import { characterListFromBackend as characterList } from '@/common/lib/voteObjectsDataSource'
import type { CpSubmitQuery } from '@/graphql/__generated__/graphql'
import { Character } from '@/vote-character/lib/character'

// Honmei data, as New Couple if no data
// READONLY
export const CPVOTENUM = 4

// Vote data, including blank ticket seat (as New Couple)
export const coupleHonmei = computed<Couple>(() => couples.value.find((couple) => couple.honmei) || new Couple())

export const couples = ref<Couple[]>(new Array(CPVOTENUM).fill(null).map(() => new Couple()))

type CoupleDraft = Pick<Couple, 'valid' | 'seme' | 'honmei' | 'reason'> & {
  characters: { id: string }[]
}

function restoreCoupleDraft(draft: CoupleDraft): Couple {
  return new Couple(
    draft.valid,
    draft.characters.map(({ id }) => restoreVoteDraft(
      { id, honmei: false, reason: '' }, characterList.value, () => new Character(),
    )),
    draft.seme,
    draft.honmei,
    draft.reason,
  )
}

let draftRestored = false
let stopPersistence = watch(couples, setVoteDataCouples, { deep: true })
function setVoteDataCouples(): void {
  localStorage.setItem(draftKeys.cp, JSON.stringify(couples.value.map((couple) => ({
    valid: couple.valid,
    characters: couple.characters.map(({ id }) => ({ id })),
    seme: couple.seme,
    honmei: couple.honmei,
    reason: couple.reason,
  }))))
  draftRevision.value++
}

export function updateVotecouple(coupleVoteData: CpSubmitQuery[]): void {
  draftRestored = true
  const couplesDataLocal: CoupleDraft[] = JSON.parse(localStorage.getItem(draftKeys.cp) || '[]')
  if (JSON.stringify(couplesDataLocal) != '[]') {
    couples.value = couplesDataLocal.map(restoreCoupleDraft)
  } else if (coupleVoteData.length) {
    couples.value = new Array(CPVOTENUM).fill(null).map(() => new Couple())
    for (let i = 0; i < coupleVoteData.length; i++) {
      const coupleData = new Couple()
      coupleData.characters[0] =
        characterList.value.find((item) => item.id === coupleVoteData[i].idA) || new Character()
      coupleData.characters[1] =
        characterList.value.find((item) => item.id === coupleVoteData[i].idB) || new Character()
      if (coupleVoteData[i].idC)
        coupleData.characters[2] =
          characterList.value.find((item) => item.id === coupleVoteData[i].idC) || new Character()
      if (coupleVoteData[i].active)
        coupleData.seme = coupleData.characters.findIndex((item) => item.id === coupleVoteData[i].active)
      if (coupleVoteData[i].first) coupleData.honmei = true
      if (coupleVoteData[i].reason) coupleData.reason = coupleVoteData[i].reason || ''
      coupleData.valid = true
      couples.value[i] = coupleData
    }
  }
}

watch(characterList, () => {
  // Loading the catalog must not overwrite a draft before its page restores it.
  if (!draftRestored) return
  couples.value = couples.value.map(restoreCoupleDraft)
})

export function resetCoupleDraftMemory(): void {
  draftRestored = false
  stopPersistence()
  couples.value = new Array(CPVOTENUM).fill(null).map(() => new Couple())
  stopPersistence = watch(couples, setVoteDataCouples, { deep: true })
}
