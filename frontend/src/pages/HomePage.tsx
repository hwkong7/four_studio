import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { framesQuery } from '../api/catalog'
import { SampleStrip } from '../components/Strip'
import { defaultFrameName } from '../lib/theme'
import { useStudioStore } from '../store/studio'

const showcase = [defaultFrameName, 'Cherry Pop', 'Film Archive']
const colors = [
  { name: defaultFrameName, color: '#8EA6BE' },
  { name: 'Gingham', color: '#E8B8C3' },
  { name: "Santa's Gift", color: '#AA3843' },
  { name: 'Christmas Tree', color: '#285B46' },
  { name: 'Teddy Club', color: '#D7B99E' },
]

function Legs() {
  return <svg className="booth-legs" aria-hidden="true" viewBox="0 0 300 90">
    <path d="M52 0 V70 M84 0 V70" stroke="#5C7FB0" strokeWidth="22" />
    <path d="M36 90 Q34 68 52 68 Q66 68 64 90Z M70 90 Q70 68 84 68 Q102 68 100 90Z" fill="#FFFFFF" />
    <path d="M134 90 V30 Q134 8 150 8 Q166 8 166 30 V90Z" fill="#FFF8EE" />
    <path d="M150 52 V90" stroke="#E7D8C4" strokeWidth="2" />
    <path d="M166 70 Q184 66 182 48" stroke="#FFF8EE" strokeWidth="8" strokeLinecap="round" fill="none" />
    <path d="M216 0 V50 M248 0 V50" stroke="#F8D3B8" strokeWidth="15" />
    <path d="M216 42 V74 M248 42 V74" stroke="#D8505C" strokeWidth="17" />
    <path d="M198 90 Q197 70 216 70 Q230 70 228 90Z M236 90 Q234 70 248 70 Q267 70 266 90Z" fill="#4A3430" />
  </svg>
}

export function HomePage() {
  const navigate = useNavigate()
  const frames = useQuery(framesQuery)
  const { frameId, selectFrame } = useStudioStore()
  const [open, setOpen] = useState(false)
  const find = (name: string) => frames.data?.find((frame) => frame.name === name)
  const current = frames.data?.find((frame) => frame.id === frameId)?.name ?? defaultFrameName
  const shown = showcase.includes(current) ? showcase : [current, ...showcase.slice(1)]
  const gingham = find('Gingham')

  // 커튼이 다 열린 뒤에 다음 화면으로 넘어간다.
  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => void navigate('/collections'), 800)
    return () => window.clearTimeout(id)
  }, [open, navigate])

  function enter() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) void navigate('/collections')
    else setOpen(true)
  }

  return (
    <div className="door">
      <div className="booth-wrap">
        <h1>네컷공방</h1>
        <div className="booth">
          <div className={'booth-door' + (open ? ' open' : '')}>
            <Legs />
            <div className="curtain left" />
            <div className="curtain right" />
            <div className="curtain-rail" />
            {!open && <div className="booth-enter"><button type="button" className="button" onClick={enter}>들어가기</button></div>}
          </div>
          <div className="booth-panel">
            <div className="booth-strips">
              {shown.map((name) => {
                const frame = find(name)
                return <button key={name} type="button" className={'strip' + (name === current ? ' current' : '')}
                  aria-label={name + ' 프레임으로 바꾸기'} disabled={!frame} onClick={() => frame && selectFrame(frame.id)}>
                  {frame && <SampleStrip frame={frame} />}
                </button>
              })}
            </div>
            <div className="booth-dots">
              {colors.map(({ name, color }) => {
                const frame = find(name)
                return <button key={name} type="button" style={{ background: color }} aria-label={name + ' 색으로 바꾸기'}
                  aria-pressed={name === current} disabled={!frame} onClick={() => frame && selectFrame(frame.id)} />
              })}
            </div>
            <div className="booth-outlet" aria-hidden="true">
              <span>사진 나오는 곳</span>
              <div className="outlet-slot" />
              <div className="outlet-paper">{gingham && <div className="strip"><SampleStrip frame={gingham} /></div>}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="door-floor">
        <p>프레임 고르고, 네 번 찍고, 내 사진으로 가져가요</p>
        {frames.isError
          ? <p role="alert">서버에 연결하지 못해 프레임을 불러오지 못했어요. <button type="button" className="line-link" onClick={() => void frames.refetch()}>다시 시도</button></p>
          : <p>로그인 없이 바로 찍을 수 있어요</p>}
      </div>
    </div>
  )
}
