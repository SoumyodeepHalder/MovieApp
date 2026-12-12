import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { Grid } from '../components/Cards'
import Status from '../components/Status'
import { useWatchlist } from '../watchlist'

export default function Watchlist() {
  const { user, ready } = useAuth()
  const { items, loaded, error } = useWatchlist()

  let content
  if (!ready || (user && !loaded)) content = <Status loading />
  else if (!user) {
    content = (
      <p>
        <Link to="/login" state={{ from: '/watchlist' }}>Log in</Link> or{' '}
        <Link to="/signup" state={{ from: '/watchlist' }}>sign up</Link> to save a watchlist.
      </p>
    )
  } else if (error) content = <Status error={error} />
  else if (items.length) content = <Grid items={items} />
  else {
    content = (
      <p>
        Your watchlist is empty. <Link to="/movies">Browse movies</Link> and add the ones you want to see.
      </p>
    )
  }

  return (
    <div className="container page">
      <h1 className="page-title">Watchlist</h1>
      {content}
    </div>
  )
}
