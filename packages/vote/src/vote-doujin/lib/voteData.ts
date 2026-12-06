import { ref, watch } from 'vue'
import { draftRevision } from '@/vote-card/lib/voteDraftBridge'
import { Doujin, Doujin0, getDoujinTypeData } from '@/vote-doujin/lib/doujin'
import type { DojinSubmit } from '@/graphql/__generated__/graphql'

export const doujins = ref<Doujin[]>(new Array(5).fill(null).map(() => new Doujin()))

watch(doujins, setVoteDataDoujins, { deep: true })
function setVoteDataDoujins(): void {
  localStorage.setItem('doujins', JSON.stringify(doujins.value))
  draftRevision.value++
}

export function updateVoteDataDoujins(doujinVoteData: DojinSubmit[]): void {
  const doujinsDatalocal: Doujin[] = JSON.parse(localStorage.getItem('doujins') || '[]')
  if (JSON.stringify(doujinsDatalocal) != '[]') {
    doujins.value = doujinsDatalocal
  } else if (doujinVoteData.length) {
    for (let i = 0; i < doujinVoteData.length; i++) {
      const doujinData = new Doujin()
      doujinData.author = doujinVoteData[i].author
      doujinData.dojinType = getDoujinTypeData(doujinVoteData[i].dojinType).value
      doujinData.imageUrl = doujinVoteData[i].imageUrl || Doujin0.imageUrl
      doujinData.reason = doujinVoteData[i].reason
      doujinData.title = doujinVoteData[i].title
      doujinData.url = doujinVoteData[i].url
      doujins.value[i] = doujinData
    }
  }
}
