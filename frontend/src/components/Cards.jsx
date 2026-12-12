import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { image } from '../api'

export function PosterCard({ item }) {
  return (
    <Link className="poster-card" to={`/title/${item.media}/${item.id}`}>
      <div className="poster">
        {item.poster ? (
          <img src={image(item.poster)} alt="" loading="lazy" />
        ) : (
          <span className="poster-empty">{item.title}</span>
        )}
        {item.rating > 0 && <span className="rating">★ {item.rating.toFixed(1)}</span>}
      </div>
      <div className="text-truncate fw-semibold mt-2">{item.title}</div>
      <div className="small text-secondary">
        {[item.year, item.media === 'tv' ? 'Series' : 'Movie'].filter(Boolean).join(' · ')}
      </div>
    </Link>
  )
}

export function Row({ title, items }) {
  const track = useRef(null)
  const scroll = (direction) =>
    track.current.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: 'smooth' })

  if (!items.length) return null
  return (
    <section className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h2 className="section-title">{title}</h2>
        <div className="d-none d-md-flex gap-2">
          <button className="btn btn-sm btn-outline-light" onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`}>‹</button>
          <button className="btn btn-sm btn-outline-light" onClick={() => scroll(1)} aria-label={`Scroll ${title} right`}>›</button>
        </div>
      </div>
      <div className="track" ref={track}>
        {items.map((item) => (
          <PosterCard key={`${item.media}-${item.id}`} item={item} />
        ))}
      </div>
    </section>
  )
}

export function Grid({ items }) {
  return (
    <div className="row row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-lg-6 g-3">
      {items.map((item) => (
        <div className="col" key={`${item.media}-${item.id}`}>
          <PosterCard item={item} />
        </div>
      ))}
    </div>
  )
}
