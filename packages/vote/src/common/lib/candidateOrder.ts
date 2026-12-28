import type { Character } from '@touhou-vote/shared/model/character'

const nameCollator = new Intl.Collator('zh-Hans-CN-u-co-pinyin', { numeric: true, sensitivity: 'base' })

export function candidateOrderOptions(dateLabel: '出场' | '发布') {
  return [
    { name: dateLabel + '正序', value: 'date-asc' },
    { name: dateLabel + '倒序', value: 'date-desc' },
    { name: '名称正序', value: 'name-asc' },
  ]
}

export function sortCandidatesByOrder<T extends { name: string; date: number }>(list: T[], order: string): T[] {
  if (order === 'name-asc') return list.sort((a, b) => nameCollator.compare(a.name, b.name))
  if (order === 'date-desc') return list.sort((a, b) => b.date - a.date)
  return list.sort((a, b) => a.date - b.date)
}

type CharacterCandidate = Pick<Character, 'id' | 'name' | 'date' | 'workIds' | 'appearanceOrder'>

export function sortCharactersByOrder<T extends CharacterCandidate>(list: T[], order: string): T[] {
  if (order === 'name-asc' || !list.some((item) => item.appearanceOrder != null)) {
    return sortCandidatesByOrder(list, order)
  }

  // 同日的不同作品沿用接口分组顺序，避免各作的相同序号交错。
  const workIndex = new Map<number | undefined, number>()
  for (const item of list) {
    const work = item.workIds[0]
    if (!workIndex.has(work)) workIndex.set(work, workIndex.size)
  }
  const direction = order === 'date-desc' ? -1 : 1
  return list.sort((a, b) => {
    if (a.date !== b.date) return direction * (a.date - b.date)
    const work = a.workIds[0]
    if (work !== b.workIds[0]) return workIndex.get(work)! - workIndex.get(b.workIds[0])!
    if (work == null) return 0
    // 未设置的始终排在本组末尾，彼此保留原顺序。已设置且同序号时按候选 ID 兜底。
    if (a.appearanceOrder == null) return b.appearanceOrder == null ? 0 : 1
    if (b.appearanceOrder == null) return -1
    return direction * (a.appearanceOrder - b.appearanceOrder) || Number(a.id) - Number(b.id)
  })
}
