import { useState, useEffect } from 'react'
import { fetchOptions, updateOptions } from '../api/client'
import './Settings.css'

/**
 * Settings page - Theme and alternative mode configuration
 */
function Settings() {
  const [theme, setTheme] = useState('light')
  const [alternativeMode, setAlternativeMode] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const options = await fetchOptions()
        setTheme(options.theme || 'light')
        setAlternativeMode(options.alternative === 1)
        
        // Apply theme immediately
        document.documentElement.setAttribute('data-theme', options.theme || 'light')
      } catch (err) {
        console.error('Error loading settings:', err)
        setError('Failed to load settings')
      } finally {
        setLoading(false)
      }
    }
    loadSettings()
  }, [])

  const handleThemeChange = async (newTheme) => {
    setTheme(newTheme)
    document.documentElement.setAttribute('data-theme', newTheme)
    
    setSaving(true)
    try {
      await updateOptions({
        theme: newTheme,
        alternative: alternativeMode ? 1 : 0,
      })
    } catch (err) {
      console.error('Error saving theme:', err)
      setError('Failed to save theme')
      // Revert on error
      const previousTheme = theme === 'light' ? 'dark' : 'light'
      setTheme(previousTheme)
      document.documentElement.setAttribute('data-theme', previousTheme)
    } finally {
      setSaving(false)
    }
  }

  const handleAlternativeModeChange = async (enabled) => {
    setAlternativeMode(enabled)
    
    setSaving(true)
    try {
      await updateOptions({
        theme: theme,
        alternative: enabled ? 1 : 0,
      })
      
      // Trigger a custom event to notify other components
      window.dispatchEvent(new CustomEvent('alternativeModeChanged', { detail: enabled }))
    } catch (err) {
      console.error('Error saving alternative mode:', err)
      setError('Failed to save alternative mode')
      // Revert on error
      setAlternativeMode(!enabled)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="settings-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="settings-page">
      <h1>Settings</h1>
      
      {error && (
        <div className="settings-error" role="alert">
          {error}
        </div>
      )}

      <section className="settings-section" aria-labelledby="theme-heading">
        <h2 id="theme-heading">Theme</h2>
        <p className="setting-description">
          Choose between light and dark theme. Changes apply immediately.
        </p>
        <div className="theme-options" role="radiogroup" aria-labelledby="theme-heading">
          <label className="theme-option">
            <input
              type="radio"
              name="theme"
              value="light"
              checked={theme === 'light'}
              onChange={() => handleThemeChange('light')}
              disabled={saving}
              aria-label="Light theme"
            />
            <span className="theme-label">
              <span className="theme-icon">☀️</span>
              Light
            </span>
          </label>
          <label className="theme-option">
            <input
              type="radio"
              name="theme"
              value="dark"
              checked={theme === 'dark'}
              onChange={() => handleThemeChange('dark')}
              disabled={saving}
              aria-label="Dark theme"
            />
            <span className="theme-label">
              <span className="theme-icon">🌙</span>
              Dark
            </span>
          </label>
        </div>
        {saving && <p className="saving-indicator">Saving...</p>}
      </section>

      <section className="settings-section" aria-labelledby="mode-heading">
        <h2 id="mode-heading">Alternative Mode</h2>
        <p className="setting-description">
          When enabled, only one task can be active at a time. Activating a task will automatically deactivate all others.
        </p>
        <label className="toggle-setting">
          <input
            type="checkbox"
            checked={alternativeMode}
            onChange={(e) => handleAlternativeModeChange(e.target.checked)}
            disabled={saving}
            aria-label="Alternative mode: allow only one active task"
          />
          <span className="toggle-label">
            {alternativeMode ? 'Enabled' : 'Disabled'}
          </span>
        </label>
        {saving && <p className="saving-indicator">Saving...</p>}
      </section>
    </div>
  )
}

export default Settings

