'use client'

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'

const AppConfigContext = createContext<boolean | null>(null)

export function AppConfigProvider({ children }: { children: ReactNode }) {
  const [useLiveApi, setUseLiveApi] = useState<boolean | null>(null)

  useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then((d: { useLiveApi: boolean }) => setUseLiveApi(d.useLiveApi))
      .catch(() => setUseLiveApi(false))
  }, [])

  return (
    <AppConfigContext.Provider value={useLiveApi}>
      {children}
    </AppConfigContext.Provider>
  )
}

export function useAppConfig(): boolean | null {
  return useContext(AppConfigContext)
}
