export function filterCharactersByMeta<T extends { kind: string[]; work: string[] }>(
  list: T[],
  kinds?: string[],
  workName?: string
): T[] {
  let result = list
  if (kinds && kinds.length) {
    result = result.filter((chara) => chara.kind.some((k) => kinds.includes(k)))
  }
  if (workName) {
    result = result.filter((chara) => chara.work.some((w) => w === workName))
  }
  return result
}
