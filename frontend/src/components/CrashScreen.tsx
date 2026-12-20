import { Component } from 'react'
import type { ReactNode } from 'react'
import dog from '../assets/dog.svg'
import { Booth } from './Booth'

// 화면을 그리다 예상하지 못한 오류가 나도 빈 화면 대신 안내를 보여준다.
export class CrashScreen extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false }
  static getDerivedStateFromError = () => ({ crashed: true })

  render() {
    if (!this.state.crashed) return this.props.children
    return <Booth title="화면이 멈췄어요" say="앗, 걸려 넘어졌어요" image={dog}>
      <p role="alert">화면을 보여주다가 문제가 생겼어요. 먼저 다시 열어보고, 계속 안 되면 처음부터 시작해주세요.</p>
      <button type="button" className="button primary" onClick={() => this.setState({ crashed: false })}>화면 다시 열기</button>
      <a className="line-link" href="/">처음으로 가기</a>
    </Booth>
  }
}
