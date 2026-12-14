import { createContext, useContext } from 'react'

export interface Settings {
  theme: 'light' | 'dark'
  showToasts: boolean
  simulateErrors: boolean
}

export const defaultSettings: Settings = { theme: 'light', showToasts: true, simulateErrors: false }

interface SettingsContextValue {
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => void
}

export const SettingsContext = createContext<SettingsContextValue | null>(null)

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('useSettings работает только внутри SettingsProvider')
  return value
}
