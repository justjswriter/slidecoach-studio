import { useSettings, type Settings } from '../model/settingsContext'
import styles from './settings.module.css'

export function SettingsForm() {
  const { settings, updateSettings } = useSettings()

  return (
    <div className={styles.list}>
      <Toggle
        label="Тёмная тема"
        hint="Сохраняется в этом браузере"
        checked={settings.theme === 'dark'}
        patch={(checked) => ({ theme: checked ? 'dark' : 'light' })}
        onChange={updateSettings}
      />
      <Toggle
        label="Всплывающие уведомления"
        hint="Если выключить, события останутся только в списке"
        checked={settings.showToasts}
        patch={(showToasts) => ({ showToasts })}
        onChange={updateSettings}
      />
      <Toggle
        label="Имитация ошибок сервера"
        hint="Mock API начнёт отвечать кодом 500, чтобы показать обработку ошибок"
        checked={settings.simulateErrors}
        patch={(simulateErrors) => ({ simulateErrors })}
        onChange={updateSettings}
      />
    </div>
  )
}

interface ToggleProps {
  label: string
  hint: string
  checked: boolean
  patch: (checked: boolean) => Partial<Settings>
  onChange: (patch: Partial<Settings>) => void
}

function Toggle({ label, hint, checked, patch, onChange }: ToggleProps) {
  return (
    <label className={styles.toggle}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(patch(event.target.checked))} />
      <span>
        {label}
        <small>{hint}</small>
      </span>
    </label>
  )
}
