import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { image, useApi } from '../api'
import { Row } from '../components/Cards'
import Providers from '../components/Providers'
import Status from '../components/Status'
import WatchlistButton from '../components/WatchlistButton'

function Hero({ items }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still || items.length < 2) return
    const timer = setTimeout(() => setIndex((i) => (i + 1) % items.length), 7000)
    return () => clearTimeout(timer)
  }, [index, items.length])

  const item = items[index]
  if (!item) return null

  return (
    <header className="hero" style={{ '--backdrop': `url(${image(item.backdrop, 'w1280')})` }}>
      <div className="container">
        <h1 className="hero-title">{item.title}</h1>
        <p className="text-secondary mb-2">
          {[item.year, item.rating > 0 && `★ ${item.rating.toFixed(1)}`].filter(Boolean).join(' · ')}
        </p>
        <p className="hero-overview">{item.overview}</p>
        <div className="d-flex gap-2 flex-wrap">
          <Link className="btn btn-accent" to={`/title/${item.media}/${item.id}`}>
            Trailer and details
          </Link>
          <WatchlistButton key={`${item.media}-${item.id}`} item={item} />
        </div>
        <div className="d-flex gap-2 mt-4">
          {items.map((entry, i) => (
            <button
              key={entry.id}
              className={`dot ${i === index ? 'active' : ''}`}
              aria-label={`Show ${entry.title}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      </div>
    </header>
  )
}

export default function Home() {
  const { data, loading, error } = useApi('/api/home/')
  const navigate = useNavigate()

  if (!data) return <div className="container page"><Status loading={loading} error={error} /></div>

  return (
    <>
      <Hero items={data.hero} />
      <section className="container mt-4">
        <h2 className="section-title mb-2">Browse by provider</h2>
        <Providers media="movie" selected="" onSelect={(id) => navigate(`/movies?provider=${id}`)} />
      </section>
      {data.rows.map((row) => (
        <Row key={row.title} {...row} />
      ))}
    </>
  )
}
