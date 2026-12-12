import { useSearchParams } from 'react-router-dom'
import { useApi } from '../api'
import { Grid } from '../components/Cards'
import Providers from '../components/Providers'
import Status, { Pagination } from '../components/Status'

const YEARS = Array.from({ length: 50 }, (_, i) => String(new Date().getFullYear() - i))

export default function Browse({ media }) {
  const [params, setParams] = useSearchParams()
  const genres = useApi(`/api/genres/${media}/`).data?.results ?? []
  const { data, loading, error } = useApi(`/api/browse/${media}/?${params}`)
  const page = Number(params.get('page')) || 1

  // Filters live in the URL so results can be bookmarked and Back works.
  const set = (name, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name !== 'page') next.delete('page')
    setParams(next)
    window.scrollTo(0, 0)
  }

  const select = (name, label, options) => (
    <div className="col-12 col-sm-4 col-md-3">
      <select
        className="form-select"
        aria-label={label}
        value={params.get(name) ?? ''}
        onChange={(e) => set(name, e.target.value)}
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>{text}</option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="container page">
      <h1 className="page-title">{media === 'movie' ? 'Movies' : 'Series'}</h1>
      <Providers media={media} selected={params.get('provider') ?? ''} onSelect={(id) => set('provider', id)} />
      <div className="row g-2 my-3">
        {select('genre', 'Genre', [['', 'All genres'], ...genres.map((g) => [g.id, g.name])])}
        {select('year', 'Year', [['', 'Any year'], ...YEARS.map((y) => [y, y])])}
        {select('sort', 'Sort by', [['', 'Most popular'], ['rating', 'Highest rated'], ['newest', 'Newest']])}
      </div>
      <Status loading={loading} error={error} />
      {data && (
        <>
          {data.results.length ? <Grid items={data.results} /> : <p>No titles match these filters.</p>}
          <Pagination page={page} total={data.total_pages} onChange={(p) => set('page', String(p))} />
        </>
      )}
    </div>
  )
}
