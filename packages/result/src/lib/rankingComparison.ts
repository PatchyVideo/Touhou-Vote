import { toPercentageString } from './numberFormat'

export function editionLabel(year: number): string {
  return `第${year >= 1 && year <= 20 ? String.fromCodePoint(0x2460 + year - 1) : year}届`
}

export function comparisonCell(key: string, value: string | number): string | number {
  if (typeof value !== 'number') return value
  if (value < 0) return '-'
  return key.includes('Percentage') ? toPercentageString(value) : value
}

export function compareRankValues(left: number, right: number, descending: boolean): number {
  if (left < 0 || right < 0) return Number(left < 0) - Number(right < 0)
  return descending ? right - left : left - right
}

type RankMetric = 'voteCount' | 'firstVoteCount' | 'firstVotePercentage'
type ComparableRow = Record<RankMetric | 'displayRankLast1' | 'displayRankLast2', number>

export function compareRankingRows(
  left: ComparableRow,
  right: ComparableRow,
  key: RankMetric,
  descending: boolean
): number {
  const leftMissing = left.displayRankLast1 < 0 && left.displayRankLast2 < 0
  const rightMissing = right.displayRankLast1 < 0 && right.displayRankLast2 < 0
  return (
    Number(leftMissing) - Number(rightMissing) ||
    compareRankValues(left[key], right[key], descending) ||
    compareRankValues(left.firstVoteCount, right.firstVoteCount, descending)
  )
}
