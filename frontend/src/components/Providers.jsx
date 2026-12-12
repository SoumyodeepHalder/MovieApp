import { image, useApi } from '../api'

export default function Providers({ media, selected, onSelect }) {
  const { data } = useApi(`/api/providers/${media}/`)
  if (!data?.results.length) return null

  return (
    <div className="track providers" role="group" aria-label="Filter by streaming service">
      {data.results.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`provider ${selected === String(p.id) ? 'active' : ''}`}
          aria-pressed={selected === String(p.id)}
          onClick={() => onSelect(selected === String(p.id) ? '' : String(p.id))}
        >
          {p.logo && <img src={image(p.logo, 'w92')} alt="" />}
          <span>{p.name}</span>
        </button>
      ))}
    </div>
  )
}
