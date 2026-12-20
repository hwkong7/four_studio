import type { ReactNode } from 'react'
import dog from '../assets/dog.svg'

export function Booth({ title, say, children }: { title: string; say: string; children: ReactNode }) {
  return <div className="booth-page">
    <div className="booth-wrap">
      <h1>{title}</h1>
      <div className="booth">
        <div className="booth-window">
          <span className="booth-say">{say}</span>
          <img src={dog} alt="" />
        </div>
        <section className="booth-panel">{children}</section>
      </div>
    </div>
    <div className="booth-floor" aria-hidden="true" />
  </div>
}
