export default function Status({ loading, error }) {
  if (error) return <div className="alert alert-danger" role="alert">{error}</div>
  if (loading) {
    return (
      <div className="text-center py-5" role="status">
        <div className="spinner-border" />
        <span className="visually-hidden">Loading</span>
      </div>
    )
  }
  return null
}

export function Pagination({ page, total, onChange }) {
  if (total <= 1) return null
  return (
    <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
      <button className="btn btn-outline-light" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="small text-secondary">Page {page} of {total}</span>
      <button className="btn btn-outline-light" disabled={page >= total} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  )
}
