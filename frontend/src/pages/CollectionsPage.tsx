import { useQuery } from '@tanstack/react-query'
import { collectionsQuery, framesQuery } from '../api/catalog'
import { CollectionCard, ErrorState, LoadingState } from '../components/Catalog'
import { coverFrame } from '../lib/catalog'

export function CollectionsPage() {
  const collections = useQuery(collectionsQuery)
  const frames = useQuery(framesQuery)
  const catalogFrames = frames.data ?? []

  return (
    <div className="shell page">
      <div className="page-heading">
        <p className="eyebrow">프레임 컬렉션</p>
        <h1>어떤 분위기로 남길까요?</h1>
        <p>마음에 드는 컬렉션을 열어 프레임을 골라보세요.</p>
      </div>
      {collections.isPending && <LoadingState />}
      {collections.isError && <ErrorState message="컬렉션을 불러오지 못했어요." retry={() => void collections.refetch()} />}
      {collections.isSuccess && collections.data.length === 0 && <p className="state-panel">등록된 컬렉션이 없어요.</p>}
      {frames.isError && collections.isSuccess &&
        <ErrorState message="프레임 미리보기를 불러오지 못했어요." retry={() => void frames.refetch()} />}
      {collections.data && <div className="collection-grid">
        {collections.data.map((collection) => <CollectionCard key={collection.id} collection={collection}
          cover={coverFrame(catalogFrames, collection.id)}
          count={frames.data?.filter((frame) => frame.collectionId === collection.id).length} />)}
      </div>}
    </div>
  )
}
