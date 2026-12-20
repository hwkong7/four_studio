import { useQuery } from '@tanstack/react-query'
import { framesQuery } from '../api/catalog'
import { currentFrame } from '../lib/catalog'
import { sampleCuts } from '../lib/studio/samples'
import { useStudioStore } from '../store/studio'
import { SampleStrip } from './Strip'

// 회원가입 부스 창. 프레임을 불러오기 전이나 못 불러온 때에도 예시 사진이 보인다.
export function SampleCuts() {
  const { data: frames = [] } = useQuery(framesQuery)
  const frame = currentFrame(frames, useStudioStore((state) => state.frameId))
  return <div className="sample-cuts" aria-hidden="true">
    <div className="printer-slot" />
    <div className="strip">
      {frame ? <SampleStrip frame={frame} />
        : <div className="sample-plain">{[0, 1, 2, 3].map((index) => <i key={index} style={{
          backgroundImage: `url(${sampleCuts})`, backgroundPosition: `${index % 2 * 100}% ${Math.floor(index / 2) / 3 * 100}%`,
        }} />)}</div>}
    </div>
  </div>
}
