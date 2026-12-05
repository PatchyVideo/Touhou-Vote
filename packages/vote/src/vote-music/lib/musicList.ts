import { computed, ref } from 'vue'
import { music0 } from '@/vote-music/lib/music'
import { musicHonmei, musics } from '@/vote-music/lib/voteData'
import { albumSelected, filterForKind, kinds } from '@/vote-music/lib/albumList'
import { useCandidateSearch } from '@/common/lib/useCandidateSearch'
import { candidateOrderOptions, sortCandidatesByOrder } from '@/common/lib/candidateOrder'
import type { Music } from '@touhou-vote/shared/model/music'
import { musicListFromBackend } from '@/common/lib/voteObjectsDataSource'

export const musicList = musicListFromBackend

export const musicListLeft = computed<Music[]>(() => {
  let list = musicList.value.filter((music) => {
    let musicInMusics = false
    for (let i = 0; i < musics.value.length; i++) {
      if (musics.value[i].id === music.id) musicInMusics = true
    }
    return music.id != musicHonmei.value.id && !musicInMusics
  })

  if (kinds.value.length && !filterForKind.value.length) return []
  if (filterForKind.value.length) {
    list = list.filter((music) => filterForKind.value.find((k1) => music.kind.find((k2) => k2 === k1.value)))
  }

  if (albumSelected.value.name !== '') {
    list = list.filter(
      (music) => music.album === albumSelected.value.name || music.include.includes(albumSelected.value.name)
    )
  }
  return list
})

export const musicsVoted = computed<Music[]>(() => musics.value.filter((mus) => mus.id != music0.id))
export const musicsVotedWithoutHonmei = computed<Music[]>(() => musicsVoted.value.filter((mus) => !mus.honmei))

export const orderOptions = candidateOrderOptions('发布')

export const order = ref(orderOptions[0])
export const keyword = ref('')

const candidateSearch = useCandidateSearch('music', keyword)
export const musicSearchLoading = candidateSearch.loading
export const musicSearchError = candidateSearch.error

export const musicListLeftWithFilter = computed<Music[]>(() => {
  const res = keyword.value.trim()
    ? musicListLeft.value.filter((item) => candidateSearch.matchedIds.value.has(item.id))
    : [...musicListLeft.value]

  return sortCandidatesByOrder(res, order.value.value)
})
