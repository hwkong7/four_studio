import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { framesQuery } from '../api/catalog'
import dog from '../assets/dog.svg'
import { SeasonNotice, useSeasonCollection } from '../components/SeasonNotice'
import { SampleStrip } from '../components/Strip'

// 사진관 벽에 걸어 두는 네컷
const hung = ['Cherry Pop', 'Film Archive', 'Gingham', "Santa's Gift"]
const hiddenKey = 'four-studio-notice-hidden'
const today = () => new Date().toDateString()
let noticeSeen = false // 한 번 닫으면 새로 열기 전까지 다시 띄우지 않는다.

function SoftBox({ side }: { side: 'left' | 'right' }) {
  return <svg className={'softbox ' + side} viewBox="0 0 220 520" aria-hidden="true">
    <path d="M112 190 V470 M112 400 L62 512 M112 400 L162 512 M112 400 V512" stroke="#221c26" strokeWidth="8" strokeLinecap="round" fill="none" />
    <g transform="rotate(-10 112 120)">
      <path d="M96 150 H128 V206 H96Z" fill="#221c26" />
      <rect x="22" y="20" width="180" height="146" rx="16" fill="#221c26" />
      <rect x="34" y="32" width="156" height="122" rx="8" fill="#fffdf4" />
      <path d="M112 32 V154 M34 93 H190" stroke="#eee3c4" strokeWidth="3" />
    </g>
  </svg>
}

export function HomePage() {
  const navigate = useNavigate()
  const frames = useQuery(framesQuery)
  const season = useSeasonCollection()
  const [flash, setFlash] = useState(false)
  const [notice, setNotice] = useState(() => !noticeSeen && localStorage.getItem(hiddenKey) !== today())

  // 플래시가 터진 뒤에 다음 화면으로 넘어간다.
  useEffect(() => {
    if (!flash) return
    const id = window.setTimeout(() => void navigate('/studio'), 450)
    return () => window.clearTimeout(id)
  }, [flash, navigate])

  function enter() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) void navigate('/studio')
    else setFlash(true)
  }

  function closeNotice() {
    noticeSeen = true
    setNotice(false)
  }

  return (
    <div className="shop">
      {hung.map((name, index) => {
        const frame = frames.data?.find((item) => item.name === name)
        return frame && <div key={name} className={'hung hung-' + index} aria-hidden="true">
          <div className="strip"><SampleStrip frame={frame} /></div>
        </div>
      })}
      <div className="shop-floor" aria-hidden="true" />
      <div className="backdrop">
        <h1>네컷공방</h1>
        <p>소중한 순간을, 나만의 네컷으로.</p>
        <button type="button" className="button" disabled={flash} onClick={enter}>사진 찍으러 들어가기</button>
        <img src={dog} alt="" />
      </div>
      <SoftBox side="left" />
      <SoftBox side="right" />
      {flash && <div className="shop-flash" aria-hidden="true" />}
      {notice && season && !flash && <SeasonNotice collection={season} onClose={closeNotice} onHideToday={() => {
        localStorage.setItem(hiddenKey, today())
        closeNotice()
      }} />}
    </div>
  )
}
