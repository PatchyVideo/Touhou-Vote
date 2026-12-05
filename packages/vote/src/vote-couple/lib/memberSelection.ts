// A repeated character is valid only for a two-member combination.
export function canAddCoupleMember(selectedIds: readonly string[], candidateId?: string): boolean {
  if (selectedIds.length >= 3) return false
  if (selectedIds.length < 2) return true
  if (selectedIds[0] === selectedIds[1]) return false
  return candidateId === undefined || !selectedIds.includes(candidateId)
}
