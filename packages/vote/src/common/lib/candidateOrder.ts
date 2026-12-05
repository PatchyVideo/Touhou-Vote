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
