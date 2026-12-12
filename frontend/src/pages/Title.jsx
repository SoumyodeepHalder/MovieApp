import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { image, useApi } from '../api'
import { Row } from '../components/Cards'
import Status from '../components/Status'
import WatchlistButton from '../components/WatchlistButton'

const WATCH_LABELS = { flatrate: 'Stream', free: 'Free', ads: 'Free with ads', rent: 'Rent', buy: 'Buy' }

function WhereToWatch({ data }) {
  const groups = Object.entries(WATCH_LABELS).filter(([key]) => data.watch[key].length)
  return (
    <section className="mt-4">
      <h2 className="section-title">Where to watch ({data.region})</h2>
      {!groups.length && <p className="text-secondary">No services are listed for your region yet.</p>}
      {groups.map(([key, label]) => (
        <div className="d-flex align-items-center flex-wrap gap-2 mb-2" key={key}>
          <span className="watch-label">{label}</span>
          {data.watch[key].map((p) => (
            <a key={p.id} className="provider" href={data.watch_link} target="_blank" rel="noreferrer">
              {p.logo && <img src={image(p.logo, 'w92')} alt="" />}
              <span>{p.name}</span>
            </a>
          ))}
        </div>
      ))}
    </section>
  )
}

function Episodes({ id, seasons }) {
  const first = seasons.find((s) => s.number > 0) ?? seasons[0]
  const [number, setNumber] = useState(first.number)
  const { data, loading, error } = useApi(`/api/tv/${id}/season/${number}/`)

  return (
    <section className="mt-4">
      <h2 className="section-title">Episodes</h2>
      <select className="form-select w-auto mb-3" aria-label="Season" value={number} onChange={(e) => setNumber(Number(e.target.value))}>
        {seasons.map((s) => (
          <option key={s.number} value={s.number}>{s.name} ({s.episodes} episodes)</option>
        ))}
      </select>
      <Status loading={loading} error={error} />
      <ul className="list-group episodes">
        {data?.episodes.map((e) => (
          <li className="list-group-item d-flex gap-3" key={e.number}>
            {e.still && <img className="still d-none d-sm-block" src={image(e.still, 'w300')} alt="" loading="lazy" />}
            <div>
              <div className="fw-semibold">{e.number}. {e.name}</div>
              <div className="small text-secondary">{e.date}</div>
              <div className="small">{e.overview}</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Details({ data }) {
  const [playing, setPlaying] = useState(false)
  const facts = [
    data.year,
    data.runtime && `${data.runtime} min`,
    data.rating > 0 && `★ ${data.rating.toFixed(1)}`,
    data.genres.map((g) => g.name).join(', '),
  ].filter(Boolean)

  return (
    <>
      <header
        className="hero hero-detail"
        style={data.backdrop && { '--backdrop': `url(${image(data.backdrop, 'w1280')})` }}
      >
        <div className="container d-flex gap-4 align-items-end">
          {data.poster && <img className="detail-poster d-none d-md-block" src={image(data.poster)} alt="" />}
          <div>
            <h1 className="hero-title">{data.title}</h1>
            <p className="text-secondary mb-2">{facts.join(' · ')}</p>
            {data.tagline && <p className="fst-italic mb-2">{data.tagline}</p>}
            <p className="hero-overview unclamped">{data.overview}</p>
            <div className="d-flex gap-2 flex-wrap">
              {data.trailer && (
                <button className="btn btn-accent" onClick={() => setPlaying(!playing)}>
                  {playing ? 'Close trailer' : 'Play trailer'}
                </button>
              )}
              <WatchlistButton item={data} />
            </div>
          </div>
        </div>
      </header>

      <div className="container">
        {playing && (
          <div className="ratio ratio-16x9 mt-4">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${data.trailer}?autoplay=1`}
              title={`${data.title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        )}
        <WhereToWatch data={data} />
        {data.cast.length > 0 && (
          <section className="mt-4">
            <h2 className="section-title">Cast</h2>
            <div className="track">
              {data.cast.map((c) => (
                <div className="cast" key={c.id}>
                  <div className="avatar">{c.photo && <img src={image(c.photo, 'w185')} alt="" loading="lazy" />}</div>
                  <div className="small fw-semibold">{c.name}</div>
                  <div className="small text-secondary">{c.role}</div>
                </div>
              ))}
            </div>
          </section>
        )}
        {data.media === 'tv' && data.seasons.length > 0 && <Episodes id={data.id} seasons={data.seasons} />}
      </div>
      <Row title="You might also like" items={data.similar} />
    </>
  )
}

export default function Title() {
  const { media, id } = useParams()
  const { data, loading, error } = useApi(`/api/title/${media}/${id}/`)

  if (!data) return <div className="container page"><Status loading={loading} error={error} /></div>
  // The key resets the trailer and season picker when moving between titles.
  return <Details key={`${media}-${id}`} data={data} />
}
