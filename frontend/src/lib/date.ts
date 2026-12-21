const day = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' })

// 오늘이면 '오늘', 아니면 '12월 21일' 형식
export function dateLabel(time: number | string) {
  const date = new Date(time)
  return date.toDateString() === new Date().toDateString() ? '오늘' : day.format(date)
}
