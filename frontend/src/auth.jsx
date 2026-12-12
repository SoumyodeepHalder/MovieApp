import { createContext, useContext, useEffect, useState } from 'react'
import { send } from './api'

const Context = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  // The login lives in an HttpOnly session cookie, so ask the server who we are.
  useEffect(() => {
    send('/api/auth/me/')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true))
  }, [])

  const post = async (url, body) => {
    const data = await send(url, { method: 'POST', body })
    setUser(data.user)
  }

  const value = {
    user,
    ready,
    login: (fields) => post('/api/auth/login/', fields),
    signup: (fields) => post('/api/auth/signup/', fields),
    logout: () => post('/api/auth/logout/'),
    expire: () => setUser(null),
  }

  return <Context.Provider value={value}>{children}</Context.Provider>
}

export const useAuth = () => useContext(Context)
