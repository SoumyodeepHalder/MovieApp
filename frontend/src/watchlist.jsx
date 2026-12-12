import { createContext, useContext, useEffect, useState } from 'react'
import { send } from './api'
import { useAuth } from './auth'

const OLD_KEY = 'reelnook.watchlist' // where the list lived before accounts existed
const Context = createContext(null)
const same = (a, b) => a.id === b.id && a.media === b.media

/** Move a list saved in this browser into the account, once. */
async function importOldList() {
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(OLD_KEY))
  } catch {
    return
  }
  if (!Array.isArray(saved)) return
  for (const item of [...saved].reverse()) {
    await send('/api/watchlist/', { method: 'POST', body: item })
  }
  localStorage.removeItem(OLD_KEY)
}

export function WatchlistProvider({ children }) {
  const { user, expire } = useAuth()
  const userId = user?.id
  // Remember whose list this is, so one account never sees another's.
  const [list, setList] = useState({ owner: null, items: [], error: '' })

  useEffect(() => {
    if (!userId) {
      setList({ owner: null, items: [], error: '' })
      return
    }
    let cancelled = false
    importOldList()
      .catch(() => {}) // keep the old copy and try again next time
      .then(() => send('/api/watchlist/'))
      .then((data) => {
        if (!cancelled) setList({ owner: userId, items: data.results, error: '' })
      })
      .catch((error) => {
        if (!cancelled) setList({ owner: userId, items: [], error: error.message })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const loaded = Boolean(userId) && list.owner === userId
  const items = loaded ? list.items : []
  const has = (item) => items.some((i) => same(i, item))

  const toggle = async ({ id, media, title, year, rating, poster }) => {
    const item = { id, media, title, year, rating, poster }
    const removing = has(item)
    try {
      if (removing) {
        await send(`/api/watchlist/${media}/${id}/`, { method: 'DELETE' })
      } else {
        await send('/api/watchlist/', { method: 'POST', body: item })
      }
    } catch (error) {
      if (error.status === 401) expire()
      throw error
    }
    setList((current) => {
      if (current.owner !== userId) return current
      const others = current.items.filter((i) => !same(i, item))
      return { ...current, items: removing ? others : [item, ...others] }
    })
  }

  return (
    <Context.Provider value={{ items, has, toggle, loaded, error: loaded ? list.error : '' }}>
      {children}
    </Context.Provider>
  )
}

export const useWatchlist = () => useContext(Context)
