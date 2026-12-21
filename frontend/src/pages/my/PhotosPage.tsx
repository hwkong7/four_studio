import { useDisplayName } from '../../store/auth'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { framesQuery } from '../../api/catalog'
import { errorMessage } from '../../api/client'
import { photosQuery } from '../../api/photos'
import { AlbumHeading } from '../../components/AlbumHeading'
import { ErrorState, LoadingState } from '../../components/Catalog'
import { EmptyAlbum } from '../../components/EmptyAlbum'
import { MemberPhoto } from '../../components/MemberPhoto'
import { PhotoLines } from '../../components/PhotoLines'
import { dateLabel } from '../../lib/date'

// 나의 네컷: 계정에 보관한 사진 목록
export function PhotosPage() {
  const name = useDisplayName()
  const photos = useQuery(photosQuery)
  const { data: frames = [] } = useQuery(framesQuery)

  return <>
    <AlbumHeading title={name ? `${name}님의 네컷` : '나의 네컷'} description="내 계정에 보관한 네컷이에요. 다른 기기에서도 볼 수 있어요.">
      {!!photos.data?.length && <Link className="button primary" to="/studio">네컷 찍기</Link>}
    </AlbumHeading>
    {photos.isPending && <LoadingState label="네컷을 가져오는 중이에요." />}
    {photos.isError && <ErrorState message={errorMessage(photos.error, '네컷을 가져오지 못했어요.')} retry={() => photos.refetch()} />}
    {photos.data?.length === 0 && <EmptyAlbum title="첫 네컷을 보관해볼까요?">
      <p>네컷을 완성하고 ‘나의 네컷에 보관하기’를 누르면 이 줄에 걸려요.</p>
      <Link className="button primary" to="/studio">첫 네컷 찍기</Link>
    </EmptyAlbum>}
    {photos.data && <PhotoLines items={photos.data}>
      {(photo, style) => {
        const label = `${frames.find(({ id }) => id === photo.frameId)?.name ?? '네컷'}, ${dateLabel(photo.createdAt)}`
        return <>
          <Link className="hanging" style={style} to={'/mypage/photos/' + photo.id} aria-label={label + ' 크게 보기'}><MemberPhoto id={photo.id} /></Link>
          <span>{label}</span>
        </>
      }}
    </PhotoLines>}
  </>
}
