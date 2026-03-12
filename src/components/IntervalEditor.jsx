import { useState, useEffect } from 'react'
import { formatDateTimeLocal, parseDateTimeLocal, intervalsOverlap, toDate } from '../utils/time'
import { createTimestamp, deleteTimestamp, formatTimestamp } from '../api/client'
import './IntervalEditor.css'

/**
 * IntervalEditor - Component for editing intervals (timestamps) for a task
 * @param {Object} interval - Interval object with start, end, and id
 * @param {Array} allIntervals - All intervals for overlap detection
 * @param {Function} onUpdate - Callback when interval is updated
 * @param {Function} onDelete - Callback when interval is deleted
 * @param {number} taskId - Task ID
 * @param {boolean} isOngoing - Whether this is an ongoing interval (no end time)
 */
function IntervalEditor({ interval, allIntervals, onUpdate, onDelete, taskId, isOngoing }) {
  const [isEditing, setIsEditing] = useState(false)
  const [start, setStart] = useState(interval.start ? formatDateTimeLocal(toDate(interval.start)) : '')
  const [end, setEnd] = useState(interval.end ? formatDateTimeLocal(toDate(interval.end)) : '')
  const [useNow, setUseNow] = useState(isOngoing)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)

  // Check for overlaps
  const hasOverlap = allIntervals
    .filter(other => other.id !== interval.id)
    .some(other => {
      const otherStart = toDate(other.start)
      const otherEnd = other.end ? toDate(other.end) : null
      const currentStart = toDate(interval.start)
      const currentEnd = interval.end ? toDate(interval.end) : null
      
      return intervalsOverlap(
        [otherStart, otherEnd],
        [currentStart, currentEnd]
      )
    })

  const handleSave = async () => {
    setError(null)
    setIsSaving(true)

    try {
      const startDate = parseDateTimeLocal(start)
      const endDate = useNow ? null : parseDateTimeLocal(end)

      if (!startDate) {
        setError('Start time is required')
        setIsSaving(false)
        return
      }

      if (!useNow && !endDate) {
        setError('End time is required when not using "now"')
        setIsSaving(false)
        return
      }

      if (!useNow && endDate < startDate) {
        setError('End time must be after start time')
        setIsSaving(false)
        return
      }

      // Delete old timestamps if they exist, then create new ones
      if (interval.startId) {
        try {
          await deleteTimestamp(interval.startId)
        } catch (err) {
          console.error('Error deleting start timestamp:', err)
        }
      }
      
      if (interval.endId) {
        try {
          await deleteTimestamp(interval.endId)
        } catch (err) {
          console.error('Error deleting end timestamp:', err)
        }
      }
      
      // Create new start timestamp
      const startTimestamp = formatTimestamp(startDate)
      await createTimestamp(startTimestamp, taskId, 0)
      
      // Create new end timestamp if not ongoing
      if (!useNow && endDate) {
        const endTimestamp = formatTimestamp(endDate)
        await createTimestamp(endTimestamp, taskId, 1)
      }

      // Refresh the intervals list
      onUpdate()
      setIsEditing(false)
    } catch (err) {
      setError('Failed to save interval. Please try again.')
      console.error('Error saving interval:', err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this interval?')) {
      return
    }

    setError(null)
    setIsSaving(true)

    try {
      // Delete both start and end timestamps
      if (interval.startId) {
        await deleteTimestamp(interval.startId)
      }
      if (interval.endId) {
        await deleteTimestamp(interval.endId)
      }
      
      // Refresh the intervals list
      onUpdate()
    } catch (err) {
      setError('Failed to delete interval. Please try again.')
      console.error('Error deleting interval:', err)
      setIsSaving(false)
    }
  }

  const formatIntervalTime = (timestamp) => {
    if (!timestamp) return 'Now (ongoing)'
    const date = toDate(timestamp)
    return date ? date.toLocaleString() : timestamp
  }

  if (isEditing) {
    return (
      <div className={`interval-editor editing ${hasOverlap ? 'has-overlap' : ''}`}>
        <div className="interval-editor-form">
          <div className="interval-field">
            <label>Start:</label>
            <input
              type="datetime-local"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="datetime-input"
            />
          </div>
          <div className="interval-field">
            <label>End:</label>
            <input
              type="datetime-local"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              disabled={useNow}
              className="datetime-input"
            />
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={useNow}
                onChange={(e) => setUseNow(e.target.checked)}
              />
              Ongoing (no end)
            </label>
          </div>
        </div>
        {error && <div className="interval-error">{error}</div>}
        <div className="interval-actions">
          <button onClick={handleSave} disabled={isSaving} className="save-button">
            {isSaving ? 'Saving...' : 'Save'}
          </button>
          <button onClick={() => setIsEditing(false)} disabled={isSaving} className="cancel-button">
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`interval-editor ${hasOverlap ? 'has-overlap' : ''}`}>
      <div className="interval-display">
        <span className="interval-time">
          {formatIntervalTime(interval.start)} → {formatIntervalTime(interval.end)}
        </span>
        {hasOverlap && <span className="overlap-badge">Overlap</span>}
      </div>
      <div className="interval-actions">
        <button onClick={() => setIsEditing(true)} className="edit-button">
          Edit
        </button>
        <button onClick={handleDelete} disabled={isSaving} className="delete-button">
          Delete
        </button>
      </div>
    </div>
  )
}

export default IntervalEditor

