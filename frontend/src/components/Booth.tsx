import type { ReactNode } from 'react'

// 로그인·회원가입 화면의 사진 부스 틀 (왼쪽 창 + 오른쪽 입력 영역)
export function Booth({ title, window, say, image, wide = false, children }: {
  title: string
  window?: ReactNode
  say?: string
  image?: string
  wide?: boolean
  children: ReactNode
}) {
  return <div className="booth-page">
    <div className="booth-wrap">
      <h1>{title}</h1>
      <div className="booth">
        <div className="booth-window">
          {say && <span className="booth-say">{say}</span>}
          {image && <img src={image} alt="" className={wide ? 'wide' : undefined} />}
          {window}
        </div>
        <section className="booth-panel">{children}</section>
      </div>
    </div>
    <div className="booth-floor" aria-hidden="true" />
  </div>
}
