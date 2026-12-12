import { useSearchParams } from 'react-router-dom'
import { useApi } from '../api'
import { Grid } from '../components/Cards'
import Status, { Pagination } from '../components/Status'

export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const page = Number(params.get('page')) || 1
  const { data, loading, error } = useApi(`/api/search/?${params}`)

  return (
    <div className="container page">
      <h1 className="page-title">Results for “{q}”</h1>
      <Status loading={loading} error={error} />
      {data && (
        <>
          {data.results.length ? (
            <Grid items={data.results} />
          ) : (
            <p>Nothing found on this page. Try a different spelling or a shorter title.</p>
          )}
          <Pagination
            page={page}
            total={data.total_pages}
            onChange={(p) => {
              setParams({ q, page: String(p) })
              window.scrollTo(0, 0)
            }}
          />
        </>
      )}
    </div>
  )
}
