import { ref } from 'vue'
import { createApollo, gql } from '@/graphql'
import { draftRevision, getVoteDraftReader } from '@/vote-card/lib/voteDraftBridge'
import { type SubmissionState, type VoteSection, resolveSubmissionState, voteSnapshot } from './submissionState'

const draftKeys: Record<VoteSection, string> = { role: 'characters', music: 'musics', cp: 'couples', doujin: 'doujins' }
const contracts = {
  role: { root: 'getSubmitCharacterVote', array: 'characters', fields: 'id first reason' },
  music: { root: 'getSubmitMusicVote', array: 'music', fields: 'id first reason' },
  cp: { root: 'getSubmitCPVote', array: 'cps', fields: 'idA idB idC active first reason' },
  doujin: { root: 'getSubmitDojinVote', array: 'dojins', fields: 'dojinType url title author reason imageUrl' },
}
const owner = ref('')
const snapshots = ref<Partial<Record<VoteSection, string>>>({})
const unknown = ref<Partial<Record<VoteSection, boolean>>>({})
let client: ReturnType<typeof createApollo> | undefined

function currentToken(): string {
  return localStorage.getItem('voteToken') || ''
}

function ensureSnapshotOwner(token: string): boolean {
  if (!token || token !== currentToken()) return false
  if (owner.value !== token) {
    owner.value = token
    snapshots.value = {}
    unknown.value = {}
  }
  return true
}

export function clearVoteSubmissionStatus(): void {
  owner.value = ''
  snapshots.value = {}
  unknown.value = {}
  draftRevision.value++
}

export function recordSubmittedVote(section: VoteSection, rows: readonly unknown[], token: string): void {
  if (!ensureSnapshotOwner(token)) return
  snapshots.value[section] = voteSnapshot(section, rows, false)
  unknown.value[section] = false
}

function localSnapshot(section: VoteSection): string | null | undefined {
  try {
    const reader = section === 'doujin' ? undefined : getVoteDraftReader(section)
    const raw = reader ? reader() : localStorage.getItem(draftKeys[section])
    if (raw == null) return null
    const rows = typeof raw === 'string' ? JSON.parse(raw) : raw
    return Array.isArray(rows) ? voteSnapshot(section, rows, true) : undefined
  } catch {
    return undefined
  }
}

export function voteSubmissionState(section: VoteSection, complete: boolean): SubmissionState {
  // The existing draft bridge increments after every persisted edit.
  void draftRevision.value
  const local = localSnapshot(section)
  const current = owner.value === currentToken()
  if (local === undefined || (current && unknown.value[section])) return 'unknown'
  return resolveSubmissionState(local, current ? snapshots.value[section] : undefined, complete)
}

export function sectionsNeedingSnapshot(completed: Record<VoteSection, boolean>): VoteSection[] {
  return (Object.keys(completed) as VoteSection[]).filter(
    (section) => completed[section] && localSnapshot(section) != null
  )
}

export async function refreshVoteSubmissionSnapshots(token: string, sections: VoteSection[]): Promise<boolean> {
  if (!sections.length) return true
  if (!ensureSnapshotOwner(token)) return false
  try {
    const fields = sections.map((section) => {
      const { root, array, fields } = contracts[section]
      return `${root}(voteToken: $voteToken) { ${array} { ${fields} } }`
    })
    const result = await (client ??= createApollo()).query({
      query: gql(`query ($voteToken: String!) { ${fields.join(' ')} }`),
      variables: { voteToken: token },
      fetchPolicy: 'network-only',
    })
    if (!ensureSnapshotOwner(token)) return false
    for (const section of sections) {
      const { root, array } = contracts[section]
      const rows = result.data?.[root]?.[array]
      if (!Array.isArray(rows)) throw new Error('已提交投票响应异常')
      recordSubmittedVote(section, rows, token)
    }
    return true
  } catch {
    if (ensureSnapshotOwner(token)) {
      for (const section of sections) unknown.value[section] = true
    }
    return false
  }
}

export function hasSavedVote(section: VoteSection): boolean {
  return snapshots.value[section] != null && snapshots.value[section] !== '[]'
}
