import { useState, useEffect } from 'react'
import { formatDateTimeLocal, parseDateTimeLocal, getTodayRange } from '../utils/time'
import './DateTimeRangePicker.css'

/**
 * DateTimeRangePicker - Component for selecting a datetime range
 * @param {Date|null} startDate - Initial start date
 * @param {Date|null} endDate - Initial end date (null means "now")
 * @param {Function} onChange - Callback when range changes (start, end)
 * @param {string} label - Label for this picker
 */
function DateTimeRangePicker({ startDate, endDate, onChange, label }) {
  const [start, setStart] = useState(startDate ? formatDateTimeLocal(startDate) : '')
  const [end, setEnd] = useState(endDate ? formatDateTimeLocal(endDate) : '')
  const [useNow, setUseNow] = useState(!endDate)

  // Update when props change
  useEffect(() => {
    setStart(startDate ? formatDateTimeLocal(startDate) : '')
    setEnd(endDate ? formatDateTimeLocal(endDate) : '')
    setUseNow(!endDate)
  }, [startDate, endDate])

  const handleStartChange = (e) => {
    const value = e.target.value
    setStart(value)
    const startDateObj = parseDateTimeLocal(value)
    const endDateObj = useNow ? null : parseDateTimeLocal(end)
    onChange(startDateObj, endDateObj)
  }

  const handleEndChange = (e) => {
    const value = e.target.value
    setEnd(value)
    const startDateObj = parseDateTimeLocal(start)
    const endDateObj = parseDateTimeLocal(value)
    onChange(startDateObj, endDateObj)
  }

  const handleUseNowChange = (e) => {
    const checked = e.target.checked
    setUseNow(checked)
    const startDateObj = parseDateTimeLocal(start)
    const endDateObj = checked ? null : parseDateTimeLocal(end)
    onChange(startDateObj, endDateObj)
  }

  const handleSetToday = () => {
    const [todayStart, todayEnd] = getTodayRange()
    setStart(formatDateTimeLocal(todayStart))
    setEnd(formatDateTimeLocal(todayEnd))
    setUseNow(false)
    onChange(todayStart, todayEnd)
  }

  return (
    <div className="datetime-range-picker">
      <label className="picker-label">{label}</label>
      <div className="picker-controls">
        <div className="picker-group">
          <label className="picker-field-label">Start:</label>
          <input
            type="datetime-local"
            value={start}
            onChange={handleStartChange}
            className="datetime-input"
          />
        </div>
        <div className="picker-group">
          <label className="picker-field-label">End:</label>
          <input
            type="datetime-local"
            value={end}
            onChange={handleEndChange}
            disabled={useNow}
            className="datetime-input"
          />
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={useNow}
              onChange={handleUseNowChange}
              className="checkbox-input"
            />
            Use now
          </label>
        </div>
        <button
          onClick={handleSetToday}
          className="quick-set-button"
          type="button"
        >
          Today 00:00 → Now
        </button>
      </div>
    </div>
  )
}

export default DateTimeRangePicker

