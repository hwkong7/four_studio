import { Link } from 'react-router'
import dog from '../assets/dog.svg'
import { Booth } from '../components/Booth'

// 없는 주소로 들어왔을 때
export function NotFoundPage() {
  return <Booth title="없는 페이지예요" say="길을 잃었나 봐요" image={dog}>
    <p>주소가 잘못됐거나 사라진 페이지예요.</p>
    <Link className="button primary" to="/">처음으로 가기</Link>
    <Link className="line-link" to="/studio">사진 찍으러 가기</Link>
  </Booth>
}
