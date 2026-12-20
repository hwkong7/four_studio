import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { framesQuery } from '../../api/catalog'
import { errorMessage } from '../../api/client'
import { photosQuery } from '../../api/photos'
import { AlbumHeading } from '../../components/AlbumHeading'
import { ErrorState, LoadingState } from '../../components/Catalog'
import { MemberPhoto } from '../../components/MemberPhoto'
import { PhotoLines } from '../../components/PhotoLines'
import { dateLabel } from '../../lib/date'

export function PhotosPage() {
  const photos = useQuery(photosQuery)
  const { data: frames = [] } = useQuery(framesQuery)

  return <>
    <AlbumHeading title="나의 네컷" description="내 계정에 보관한 네컷이에요. 다른 기기에서도 볼 수 있어요.">
      <Link className="button primary" to="/studio">네컷 찍기</Link>
    </AlbumHeading>
    {photos.isPending && <LoadingState label="네컷을 가져오는 중이에요." />}
    {photos.isError && <ErrorState message={errorMessage(photos.error, '네컷을 가져오지 못했어요.')} retry={() => void photos.refetch()} />}
    {photos.data?.length === 0 && <p className="album-empty">아직 보관한 네컷이 없어요. 사진이 나오면 ‘나의 네컷에 보관하기’를 눌러보세요.</p>}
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
