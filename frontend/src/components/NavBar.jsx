import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { useWatchlist } from '../watchlist'

export default function NavBar() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { items } = useWatchlist()
  const { user, ready, logout } = useAuth()
  const close = () => setOpen(false)

  const signOut = async () => {
    close()
    try {
      await logout()
      navigate('/')
    } catch (error) {
      window.alert(error.message)
    }
  }

  const submit = (event) => {
    event.preventDefault()
    if (!query.trim()) return
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
    close()
  }

  return (
    <nav className="navbar navbar-expand-lg fixed-top site-nav">
      <div className="container">
        <Link className="navbar-brand brand" to="/" onClick={close}>
          Movie<span>App</span>
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
          <ul className="navbar-nav me-auto">
            {[
              ['/', 'Home'],
              ['/movies', 'Movies'],
              ['/series', 'Series'],
              ['/watchlist', `Watchlist${items.length ? ` (${items.length})` : ''}`],
            ].map(([to, label]) => (
              <li className="nav-item" key={to}>
                <NavLink className="nav-link" to={to} end={to === '/'} onClick={close}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <form className="d-flex gap-2 py-2 py-lg-0" role="search" onSubmit={submit}>
            <input
              className="form-control"
              type="search"
              placeholder="Search movies and series"
              aria-label="Search movies and series"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="btn btn-accent" type="submit">
              Search
            </button>
          </form>
          {ready && (
            <div className="d-flex align-items-center gap-2 ms-lg-3 pb-2 pb-lg-0">
              {user ? (
                <>
                  <span className="username text-truncate" title={user.username}>{user.username}</span>
                  <button className="btn btn-sm btn-outline-light text-nowrap" onClick={signOut}>Log out</button>
                </>
              ) : (
                <>
                  <Link className="btn btn-sm btn-outline-light text-nowrap" to="/login" onClick={close}>Log in</Link>
                  <Link className="btn btn-sm btn-accent text-nowrap" to="/signup" onClick={close}>Sign up</Link>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
