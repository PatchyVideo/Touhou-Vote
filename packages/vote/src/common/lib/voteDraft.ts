import { voteYear } from '@touhou-vote/shared/data/voteYear'

export function voteDraftKeys(year: number) {
  return { role: `characters:${year}`, music: `musics:${year}`, cp: `couples:${year}` }
}

export const draftKeys = voteDraftKeys(voteYear)

export interface VoteDraft {
  id: string
  honmei: boolean
  reason: string
}

export function toVoteDraft(value: VoteDraft): VoteDraft {
  return { id: value.id, honmei: value.honmei, reason: value.reason }
}

// Legacy drafts may contain metadata; only their vote fields are restored.
export function restoreVoteDraft<T extends VoteDraft>(
  draft: VoteDraft,
  objects: readonly T[],
  createEmpty: () => T,
): T {
  return Object.assign(createEmpty(), objects.find((item) => item.id === draft.id), toVoteDraft(draft))
}
