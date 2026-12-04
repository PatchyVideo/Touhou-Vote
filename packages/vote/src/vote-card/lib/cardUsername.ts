import { graphemeSegments } from 'unicode-segmenter/grapheme'
import { displayNickname } from '../../home/lib/nickname'
export function truncateUsername(value: string): string {
  return Array.from(graphemeSegments(value))
    .slice(0, 20)
    .map(({ segment }) => segment)
    .join('')
}
export function customUsername(value: string): string | undefined {
  const result = truncateUsername(value)
  return result.trim() ? result : undefined
}
export function defaultUsername(profile: {
  username?: string | null
  phone?: string | null
  email?: string | null
}): string {
  return truncateUsername(displayNickname(profile))
}
