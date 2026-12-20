import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { framesQuery } from '../api/catalog'
import { SampleStrip } from '../components/Strip'

// 커튼에 걸어 두는 네컷. 폰에서는 앞의 세 장만 보인다.
const hung = ['Cherry Pop', 'Film Archive', 'Gingham', "Santa's Gift"]

export function HomePage() {
  const navigate = useNavigate()
  const frames = useQuery(framesQuery)
  const [open, setOpen] = useState(false)

  // 커튼이 다 열린 뒤에 다음 화면으로 넘어간다.
  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => void navigate('/studio'), 800)
    return () => window.clearTimeout(id)
  }, [open, navigate])

  function enter() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) void navigate('/studio')
    else setOpen(true)
  }

  return (
    <div className={'door' + (open ? ' open' : '')}>
      <div className="curtain left" />
      <div className="curtain right" />
      {!open && <>
        {hung.map((name, index) => {
          const frame = frames.data?.find((item) => item.name === name)
          return frame && <div key={name} className={'hung hung-' + index} aria-hidden="true">
            <div className="strip"><SampleStrip frame={frame} /></div>
          </div>
        })}
        <div className="door-title">
          <h1>네컷공방</h1>
          <button type="button" className="button" onClick={enter}>들어가기</button>
        </div>
      </>}
    </div>
  )
}
