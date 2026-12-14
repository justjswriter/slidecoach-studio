import { useEffect, useMemo, type ReactNode } from 'react'
import { storageKeys } from '@/shared/config/storageKeys'
import { useLocalStorage } from '@/shared/hooks'
import { defaultSettings, SettingsContext } from '../model/settingsContext'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, updateSettings] = useLocalStorage(storageKeys.settings, defaultSettings)
  const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings])

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

  return <SettingsContext value={value}>{children}</SettingsContext>
}
