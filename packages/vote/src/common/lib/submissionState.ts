export type SubmissionState = 'not-started' | 'draft' | 'submitted' | 'changed' | 'partial' | 'unknown'
export type VoteSection = 'role' | 'music' | 'cp' | 'doujin'

type VoteRow = Record<string, unknown>
const object = (value: unknown): VoteRow => (value && typeof value === 'object' ? (value as VoteRow) : {})
const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const id = (value: unknown): string => {
  const result = text(value)
  return result === '00000000' || result === '0' ? '' : result
}

// Compare only submitted vote fields, never cached candidate names, images or other metadata.
export function voteSnapshot(section: VoteSection, rows: readonly unknown[], local: boolean): string {
  const normalized = rows.map(object)
  if (section === 'doujin') {
    return JSON.stringify(
      normalized
        .filter((row) => row.dojinType)
        .map((row) => ({
          type: text(row.dojinType),
          url: text(row.url),
          title: text(row.title),
          author: text(row.author),
          reason: text(row.reason),
          image: text(row.imageUrl).replace(/^https:\/\/asset\.lilywhite\.cc\/thvote\/imgs\/Cover@100px\.png$/, ''),
        }))
    )
  }
  if (section === 'cp') {
    return JSON.stringify(
      normalized
        .filter((row) => !local || row.valid)
        .map((row) => {
          const members = local && Array.isArray(row.characters) ? row.characters.map((c) => id(object(c).id)) : []
          return {
            ids: local ? members.filter(Boolean) : [id(row.idA), id(row.idB), id(row.idC)].filter(Boolean),
            active: local ? members[Number(row.seme)] || '' : id(row.active),
            first: Boolean(local ? row.honmei : row.first),
            reason: text(row.reason),
          }
        })
    )
  }
  return JSON.stringify(
    normalized
      .filter((row) => id(row.id))
      .map((row) => ({
        id: id(row.id),
        first: Boolean(local ? row.honmei : row.first),
        reason: text(row.reason),
      }))
  )
}

export function resolveSubmissionState(
  local: string | null,
  saved: string | undefined,
  submitted: boolean | undefined
): SubmissionState {
  if (submitted === undefined) return 'unknown'
  if (!submitted) return local && local !== '[]' ? 'draft' : 'not-started'
  if (local === null) return 'submitted'
  if (saved === undefined) return 'unknown'
  return local === saved ? 'submitted' : 'changed'
}

export function aggregateSubmissionState(states: SubmissionState[], allSubmitted: boolean): SubmissionState {
  if (states.includes('changed') || (states.includes('draft') && states.includes('submitted'))) return 'changed'
  if (states.includes('unknown')) return 'unknown'
  if (states.includes('draft')) return 'draft'
  if (allSubmitted) return 'submitted'
  if (states.includes('submitted')) return 'partial'
  return 'not-started'
}
