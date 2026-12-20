const day = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' })

export function dateLabel(time: number | string) {
  const date = new Date(time)
  return date.toDateString() === new Date().toDateString() ? '오늘' : day.format(date)
}
