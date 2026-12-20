import { useQuery } from '@tanstack/react-query'
import { photoImageQuery } from '../api/photos'
import { useObjectUrl } from '../lib/useObjectUrl'

export function MemberPhoto({ id, alt = '' }: { id: string; alt?: string }) {
  const image = useQuery(photoImageQuery(id))
  const url = useObjectUrl(image.data)
  return <span className="member-photo">
    {url ? <img src={url} alt={alt} /> : image.isError && <span className="image-missing">사진을 불러오지<br />못했어요</span>}
  </span>
}
