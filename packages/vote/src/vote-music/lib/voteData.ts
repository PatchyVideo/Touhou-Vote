import { draftRevision } from '@/vote-card/lib/voteDraftBridge'
import { draftKeys, restoreVoteDraft, toVoteDraft, type VoteDraft } from '@/common/lib/voteDraft'
import { computed, ref, watch } from 'vue'
import { Music } from '@/vote-music/lib/music'
import { musicListFromBackend as musicList } from '@/common/lib/voteObjectsDataSource'
import type { MusicSubmitQuery } from '@/graphql/__generated__/graphql'

export const MUSICVOTENUM = 12

// Honmei data, as New Music if no data
// READONLY
export const musicHonmei = computed<Music>(() => musics.value.find((music) => music.honmei) || new Music())

// Vote data, including blank ticket seat (as New Music)
export const musics = ref<Music[]>(new Array(MUSICVOTENUM).fill(null).map(() => new Music()))

let draftRestored = false
let stopPersistence = watch(musics, setVoteDataMusics, { deep: true })
function setVoteDataMusics(): void {
  localStorage.setItem(draftKeys.music, JSON.stringify(musics.value.map(toVoteDraft)))
  draftRevision.value++
}

export function updateVoteMusics(newVoteData: MusicSubmitQuery[]): void {
  draftRestored = true
  const musicsDataLocal: VoteDraft[] = JSON.parse(localStorage.getItem(draftKeys.music) || '[]')
  if (JSON.stringify(musicsDataLocal) != '[]') {
    musics.value = musicsDataLocal.map((draft) => restoreVoteDraft(draft, musicList.value, () => new Music()))
  } else if (newVoteData.length) {
    musics.value = new Array(MUSICVOTENUM).fill(null).map(() => new Music())
    for (let i = 0; i < newVoteData.length; i++) {
      musics.value[i] = restoreVoteDraft(
        { id: newVoteData[i].id, honmei: newVoteData[i].first || false, reason: newVoteData[i].reason || '' },
        musicList.value,
        () => new Music(),
      )
    }
  }
}

watch(musicList, () => {
  // Loading the catalog must not overwrite a draft before its page restores it.
  if (!draftRestored) return
  musics.value = musics.value.map((draft) => restoreVoteDraft(draft, musicList.value, () => new Music()))
})

export function resetMusicDraftMemory(): void {
  draftRestored = false
  stopPersistence()
  musics.value = new Array(MUSICVOTENUM).fill(null).map(() => new Music())
  stopPersistence = watch(musics, setVoteDataMusics, { deep: true })
}
