import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { useWatchlist } from '../watchlist'

export default function WatchlistButton({ item }) {
  const { user, ready } = useAuth()
  const { has, toggle, loaded } = useWatchlist()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const click = async () => {
    if (!user) {
      navigate('/login', { state: { from: pathname } })
      return
    }
    setBusy(true)
    setError('')
    try {
      await toggle(item)
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  return (
    <>
      <button className="btn btn-outline-light" onClick={click} disabled={!ready || busy || (user && !loaded)}>
        {has(item) ? 'Remove from watchlist' : 'Add to watchlist'}
      </button>
      {error && <span className="text-danger align-self-center" role="alert">{error}</span>}
    </>
  )
}
