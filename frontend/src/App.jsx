import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import NavBar from './components/NavBar'
import Home from './pages/Home'
import Browse from './pages/Browse'
import Search from './pages/Search'
import Title from './pages/Title'
import Watchlist from './pages/Watchlist'
import AuthForm from './pages/AuthForm'
import { AuthProvider } from './auth'
import { WatchlistProvider } from './watchlist'

export default function App() {
  const { pathname } = useLocation()
  // Braces matter: newer Chrome returns a Promise from scrollTo, and an effect must not.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <AuthProvider>
      <WatchlistProvider>
        <NavBar />
        <main className="pb-5">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/movies" element={<Browse key="movie" media="movie" />} />
            <Route path="/series" element={<Browse key="tv" media="tv" />} />
            <Route path="/search" element={<Search />} />
            <Route path="/title/:media/:id" element={<Title />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/login" element={<AuthForm key="login" mode="login" />} />
            <Route path="/signup" element={<AuthForm key="signup" mode="signup" />} />
            <Route path="*" element={<p className="container page">Page not found.</p>} />
          </Routes>
        </main>
        <footer className="container py-4 border-top small text-secondary">
          This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming
          availability data is provided by JustWatch.
        </footer>
      </WatchlistProvider>
    </AuthProvider>
  )
}
