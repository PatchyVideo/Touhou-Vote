import { createCandidateWorkFilter } from '@/common/lib/candidateWorkFilter'
import { musicFilterMeta } from '@/common/lib/voteObjectsDataSource'

const MUSIC_KIND_LABELS: Record<string, string> = {
  old: '游戏旧作',
  new: '游戏OST',
  CD: 'CD',
  book: '出版物',
  others: '其他',
}

export const musicWorkFilter = createCandidateWorkFilter(musicFilterMeta, MUSIC_KIND_LABELS)
export const {
  kinds,
  filterForKind,
  workSelected: albumSelected,
  worksListAfterFilter: albumsListAfterFilter,
} = musicWorkFilter
