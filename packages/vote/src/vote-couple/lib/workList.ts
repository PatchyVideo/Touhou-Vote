import { createCandidateWorkFilter } from '@/common/lib/candidateWorkFilter'
import { characterFilterMeta } from '@/common/lib/voteObjectsDataSource'

export const characterWorkFilter = createCandidateWorkFilter(characterFilterMeta)
export const { kinds, filterForKind, worksListAfterFilter, toggleKind, resetFilter } = characterWorkFilter
