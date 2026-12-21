import { useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'

// 휴대폰 폭이면 한 줄에 2장, 넓은 화면이면 6장을 건다.
const phone = window.matchMedia('(max-width: 759px)')
const subscribePhone = (notify: () => void) => {
  phone.addEventListener('change', notify)
  return () => phone.removeEventListener('change', notify)
}
// 사진마다 조금씩 다르게 기울여 빨랫줄에 건 느낌을 낸다.
const tilts = [-2, 1.5, -1, 2, -1.5, 1]

// 줄에 사진을 매단다. children은 한 장을 그리고, 매달 요소에 hanging 클래스와 style을 붙인다.
export function PhotoLines<T extends { id: string }>({ items, children }: {
  items: T[]
  children: (item: T, style: CSSProperties) => ReactNode
}) {
  const perLine = useSyncExternalStore(subscribePhone, () => phone.matches) ? 2 : 6
  const lines = Array.from({ length: Math.ceil(items.length / perLine) },
    (_, index) => items.slice(index * perLine, (index + 1) * perLine))

  return lines.map((line) => <div key={line[0].id} className="album-line">
    <svg aria-hidden="true" viewBox="0 0 1000 40" preserveAspectRatio="none">
      <path d="M0 4 Q500 44 1000 4" fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
    <ul>
      {line.map((item, index) => <li key={item.id}>{children(item, { rotate: tilts[index % tilts.length] + 'deg' })}</li>)}
    </ul>
  </div>)
}
