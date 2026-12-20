import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { framesQuery } from '../api/catalog'
import dog from '../assets/dog.svg'
import { PhotoLines } from './PhotoLines'
import { SampleStrip } from './Strip'

const names = ['Cherry Pop', 'Blue Hour', 'Film Archive', 'Gingham', 'Pure White', 'Milk Pink']
const places = names.map((id) => ({ id }))

// 빈 앨범에는 예시 네컷을 흐리게 걸어 어떤 곳인지 보여준다.
export function EmptyAlbum({ title, children }: { title: string; children: ReactNode }) {
  const { data: frames = [] } = useQuery(framesQuery)
  return <div className="empty-album">
    <div className="empty-samples" aria-hidden="true">
      <PhotoLines items={places}>
        {({ id }, style) => {
          const frame = frames.find(({ name }) => name === id)
          return <div className="hanging" style={style}><div className="strip">{frame && <SampleStrip frame={frame} />}</div></div>
        }}
      </PhotoLines>
    </div>
    <div className="empty-card">
      <img src={dog} alt="" />
      <h2>{title}</h2>
      {children}
    </div>
  </div>
}
