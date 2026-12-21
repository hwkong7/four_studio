import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router'
import { framesQuery } from '../api/catalog'
import { useSeasonCollection } from '../components/SeasonNotice'
import { SampleStrip } from '../components/Strip'
import { availabilityLabel, collectionName, framesIn, priceLabel } from '../lib/catalog'

// 쇼윈도에 걸어 두는 네컷
const shown = ['Cherry Pop', 'Film Archive', 'Gingham', 'Blue Hour']

// 첫 화면: 사진 기계(포토박스)와 포스터, '촬영하기' 버튼
export function HomePage() {
  const navigate = useNavigate()
  const { data: frames = [] } = useQuery(framesQuery)
  const season = useSeasonCollection()
  const [leaving, setLeaving] = useState(false)

  // 커튼을 걷고 들어가는 짧은 전환 뒤에 촬영 화면으로 넘어간다.
  useEffect(() => {
    if (!leaving) return
    const id = window.setTimeout(() => void navigate('/studio'), 900)
    return () => window.clearTimeout(id)
  }, [leaving, navigate])

  function enter() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) void navigate('/studio')
    else setLeaving(true)
  }

  const seasonFrames = season ? framesIn(frames, season.id) : []

    return (
    <div className="shop">
      <div className={'photobox' + (leaving ? ' open' : '')}>
        <div className="photobox-top"><h1>네컷공방</h1><span>PHOTO BOOTH</span></div>
        <div className="photobox-body">
          <div className="photobox-side">
            {season ? <aside className="poster" aria-label="기간 한정 프레임 안내">
              <div className="poster-text">
                <span className="poster-when">{availabilityLabel(season)} 한정</span>
                <h2>{collectionName(season)}<br />프레임 {seasonFrames.length}종</h2>
                <p>{seasonFrames.length}종 모두 {priceLabel(season.price)}</p>
              </div>
              <div className="poster-strips" aria-hidden="true">
                {seasonFrames.slice(0, 4).map((frame, index) => <div key={frame.id} className="strip" style={{ '--i': index } as CSSProperties}><SampleStrip frame={frame} /></div>)}
              </div>
            </aside> : frames.length > 0 && <div className="photobox-sample" aria-hidden="true">
              {shown.slice(0, 2).map((name) => {
                const frame = frames.find((item) => item.name === name)
                return frame && <div key={name} className="strip"><SampleStrip frame={frame} /></div>
              })}
            </div>}
            <div className="side-bottom">
              <button type="button" className="start-button" disabled={leaving} onClick={enter}>
                <span className="start-cap" aria-hidden="true" />
                <b>촬영하기</b>
              </button>
              <div className="outlet"><span>사진 출구</span><i /></div>
            </div>
          </div>
          <div className="doorway">
            <div className="rod" aria-hidden="true" />
            <div className="stool" aria-hidden="true" />
            <div className="booth-curtain" aria-hidden="true" />
            <span className="vacant"><i aria-hidden="true" />비어 있음</span>
          </div>
        </div>
        <div className="wheels" aria-hidden="true"><i /><i /></div>
      </div>
      {leaving && <div className="shop-enter" aria-hidden="true" />}
    </div>
  )
}
