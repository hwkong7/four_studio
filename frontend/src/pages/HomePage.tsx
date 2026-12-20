import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { collectionsQuery, framesQuery } from '../api/catalog'
import { Arrow, CatalogImage, CollectionCard, ErrorState, LoadingState } from '../components/Catalog'
import { coverFrame } from '../lib/catalog'

export function HomePage() {
  const collections = useQuery(collectionsQuery)
  const frames = useQuery(framesQuery)
  const data = collections.data ?? []
  const catalogFrames = frames.data ?? []
  const heroFrames = data.filter((item) => item.price === 0)
    .map((item) => coverFrame(catalogFrames, item.id))
    .filter((frame) => frame !== undefined)
    .slice(0, 2)

  return (
    <div className="shell home">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span /> 네컷공방</p>
          <h1>소중한 순간을,<br />나만의 <em>네컷으로.</em></h1>
          <p className="hero-description">오늘의 기분에 어울리는 프레임을 골라보세요.<br className="desktop-break" /> 가족과 함께, 반려동물과 함께, 혼자서도 좋아요.</p>
          <Link to="/collections" className="button primary">프레임 고르기 <Arrow /></Link>
        </div>
        <div className="hero-art">
          <div className="hero-grid" aria-hidden="true" />
          <span className="hero-index" aria-hidden="true">01 — 04</span>
          <div className="hero-strips" aria-hidden="true">
            {heroFrames.map((frame) => <CatalogImage key={frame.id} className="hero-strip" value={frame.imageUrl} alt="" eager />)}
          </div>
          <span className="hero-caption" aria-hidden="true">FOUR STUDIO</span>
        </div>
      </section>
      <section className="catalog-section" aria-labelledby="home-collections">
        <div className="section-heading">
          <div><p className="eyebrow">컬렉션</p><h2 id="home-collections">오늘의 프레임</h2></div>
          <Link to="/collections" className="text-link">전체 보기 <Arrow /></Link>
        </div>
        {collections.isPending && <LoadingState />}
        {collections.isError && <ErrorState message="컬렉션을 불러오지 못했어요." retry={() => void collections.refetch()} />}
        {collections.isSuccess && data.length === 0 && <p className="state-panel">등록된 컬렉션이 없어요.</p>}
        {data.length > 0 && <div className="collection-grid">
          {data.slice(0, 4).map((collection) => <CollectionCard key={collection.id} collection={collection}
            cover={coverFrame(catalogFrames, collection.id)} />)}
        </div>}
      </section>
    </div>
  )
}
