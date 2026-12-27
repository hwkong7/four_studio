import { Link } from 'react-router'

const steps = [
  { path: '/studio', label: '사진 찍기' },
  { path: '/studio/pick', label: '사진 고르기' },
  { path: '/studio/edit', label: '사진 다듬기' },
  { path: '/studio/frames', label: '프레임 고르기' },
  { path: '/studio/decorate', label: '꾸미기' },
  { path: '/studio/result', label: '저장하기' },
]

// 지금 어느 단계인지 보여주고, 지나온 단계로 돌아갈 수 있다.
export function Progress({ pathname }: { pathname: string }) {
  const current = steps.findIndex(({ path }) => path === pathname.replace(/\/$/, ''))
  if (current < 0) return null
  return <nav className="progress" aria-label="진행 단계">
    <ol>
      {steps.map(({ path, label }, index) => {
        const content = <><i aria-hidden="true">{index < current ? '✓' : index + 1}</i><span>{label}</span></>
        return <li key={path} className={index < current ? 'done' : undefined} aria-current={index === current ? 'step' : undefined}>
          {index < current ? <Link to={path}>{content}</Link> : <div>{content}</div>}
        </li>
      })}
    </ol>
  </nav>
}
