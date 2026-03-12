/**
 * Time utility functions for interval operations and analytics
 */

/**
 * Convert a timestamp string to Date object
 * @param {string|Date|null} timestamp - Timestamp string or Date object
 * @returns {Date|null} Date object or null
 */
export function toDate(timestamp) {
  if (!timestamp) return null
  if (timestamp instanceof Date) return timestamp
  const date = new Date(timestamp)
  return isNaN(date.getTime()) ? null : date
}

/**
 * Format date to API timestamp format
 * @param {Date} date - Date object
 * @returns {string} Formatted timestamp string
 */
export function formatTimestamp(date) {
  if (!date) return null
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  const milliseconds = String(date.getMilliseconds()).padStart(3, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds}`
}

/**
 * Clip an interval to a window
 * @param {Array} interval - [start, end] where end can be null for ongoing
 * @param {Array} window - [windowStart, windowEnd] where windowEnd can be null for "now"
 * @returns {Array|null} Clipped interval [start, end] or null if no overlap
 */
export function clip(interval, window) {
  const [intervalStart, intervalEnd] = interval
  const [windowStart, windowEnd] = window
  
  const start = toDate(intervalStart)
  const end = intervalEnd ? toDate(intervalEnd) : null
  const ws = toDate(windowStart)
  const we = windowEnd ? toDate(windowEnd) : new Date() // If windowEnd is null, use now
  
  if (!start || !ws) return null
  
  // Check if there's any overlap
  const intervalEndTime = end ? end.getTime() : Infinity
  const windowEndTime = we ? we.getTime() : Infinity
  
  if (intervalEndTime < ws.getTime() || start.getTime() > windowEndTime) {
    return null // No overlap
  }
  
  // Clip to window boundaries
  const clippedStart = start.getTime() < ws.getTime() ? ws : start
  const clippedEnd = (!end || intervalEndTime > windowEndTime) 
    ? (windowEnd ? we : null) 
    : end
  
  return [clippedStart, clippedEnd]
}

/**
 * Split intervals by days, bucketing activity per day
 * @param {Array} intervals - Array of [start, end] intervals
 * @returns {Object} Object with dates as keys and arrays of intervals as values
 */
export function splitByDays(intervals) {
  const buckets = {}
  
  intervals.forEach(([start, end]) => {
    const startDate = toDate(start)
    const endDate = end ? toDate(end) : new Date()
    
    if (!startDate) return
    
    // Get all days this interval spans
    const currentDay = new Date(startDate)
    currentDay.setHours(0, 0, 0, 0)
    
    const endDay = new Date(endDate)
    endDay.setHours(0, 0, 0, 0)
    
    while (currentDay <= endDay) {
      const dayKey = currentDay.toISOString().split('T')[0]
      
      if (!buckets[dayKey]) {
        buckets[dayKey] = []
      }
      
      // Clip this interval to the current day
      const dayStart = new Date(currentDay)
      const dayEnd = new Date(currentDay)
      dayEnd.setHours(23, 59, 59, 999)
      
      const clipped = clip([start, end], [dayStart, dayEnd])
      if (clipped) {
        buckets[dayKey].push(clipped)
      }
      
      // Move to next day
      currentDay.setDate(currentDay.getDate() + 1)
    }
  })
  
  return buckets
}

/**
 * Calculate total duration of intervals in milliseconds
 * @param {Array} intervals - Array of [start, end] intervals
 * @returns {number} Total duration in milliseconds
 */
export function calculateTotalDuration(intervals) {
  return intervals.reduce((total, [start, end]) => {
    const startTime = toDate(start)?.getTime()
    const endTime = end ? toDate(end)?.getTime() : Date.now()
    
    if (!startTime || !endTime) return total
    
    return total + (endTime - startTime)
  }, 0)
}

/**
 * Merge overlapping intervals (union operation)
 * @param {Array} intervals - Array of [start, end] intervals
 * @returns {Array} Merged intervals
 */
export function unionOverlaps(intervals) {
  if (intervals.length === 0) return []
  
  // Sort by start time
  const sorted = [...intervals]
    .map(([start, end]) => [toDate(start), end ? toDate(end) : null])
    .filter(([start]) => start !== null)
    .sort((a, b) => a[0].getTime() - b[0].getTime())
  
  if (sorted.length === 0) return []
  
  const merged = []
  let current = [...sorted[0]]
  
  for (let i = 1; i < sorted.length; i++) {
    const [nextStart, nextEnd] = sorted[i]
    const [, currentEnd] = current
    const currentEndTime = currentEnd ? currentEnd.getTime() : Infinity
    const nextEndTime = nextEnd ? nextEnd.getTime() : Infinity
    
    // Check if intervals overlap or are adjacent
    if (nextStart.getTime() <= currentEndTime || 
        (currentEnd === null && nextEnd === null)) {
      // Merge intervals
      current[1] = currentEndTime > nextEndTime 
        ? currentEnd 
        : (nextEnd || null)
    } else {
      // No overlap, save current and start new
      merged.push([current[0], current[1]])
      current = [nextStart, nextEnd]
    }
  }
  
  // Add the last interval
  merged.push([current[0], current[1]])
  
  return merged
}

/**
 * Check if two intervals overlap
 * @param {Array} interval1 - [start, end]
 * @param {Array} interval2 - [start, end]
 * @returns {boolean} True if intervals overlap
 */
export function intervalsOverlap(interval1, interval2) {
  const [start1, end1] = interval1
  const [start2, end2] = interval2
  
  const s1 = toDate(start1)?.getTime()
  const e1 = end1 ? toDate(end1)?.getTime() : Infinity
  const s2 = toDate(start2)?.getTime()
  const e2 = end2 ? toDate(end2)?.getTime() : Infinity
  
  if (!s1 || !s2) return false
  
  return s1 < e2 && s2 < e1
}

/**
 * Convert milliseconds to human-readable duration
 * @param {number} ms - Milliseconds
 * @returns {string} Formatted duration (e.g., "2h 30m")
 */
export function formatDuration(ms) {
  if (ms < 0) return '0m'
  
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  
  if (days > 0) {
    return `${days}d ${hours % 24}h`
  } else if (hours > 0) {
    return `${hours}h ${minutes % 60}m`
  } else if (minutes > 0) {
    return `${minutes}m`
  } else {
    return `${seconds}s`
  }
}

/**
 * Get start and end of today
 * @returns {Array} [startOfToday, endOfToday]
 */
export function getTodayRange() {
  const now = new Date()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  return [start, now]
}

/**
 * Format date for input[type="datetime-local"]
 * @param {Date} date - Date object
 * @returns {string} Formatted string for datetime-local input
 */
export function formatDateTimeLocal(date) {
  if (!date) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

/**
 * Parse datetime-local input value to Date
 * @param {string} value - Datetime-local input value
 * @returns {Date|null} Date object or null
 */
export function parseDateTimeLocal(value) {
  if (!value) return null
  const date = new Date(value)
  return isNaN(date.getTime()) ? null : date
}

/**
 * Convert timestamp pairs (start/stop) to intervals
 * @param {Array} timestamps - Array of timestamp objects with timestamp, type, and id
 * @returns {Array} Array of interval objects {start, end, startId, endId}
 */
export function timestampsToIntervals(timestamps) {
  if (!timestamps || timestamps.length === 0) return []
  
  // Sort by timestamp
  const sorted = [...timestamps].sort((a, b) => {
    const dateA = new Date(a.timestamp)
    const dateB = new Date(b.timestamp)
    return dateA - dateB
  })
  
  const intervals = []
  let currentStart = null
  let currentStartId = null
  
  sorted.forEach(ts => {
    if (ts.type === 0) { // Start
      // If there's an unclosed start, close it first (data inconsistency)
      if (currentStart !== null) {
        intervals.push({
          start: currentStart,
          end: ts.timestamp,
          startId: currentStartId,
          endId: null // Inconsistent state
        })
      }
      currentStart = ts.timestamp
      currentStartId = ts.id
    } else if (ts.type === 1) { // Stop
      if (currentStart !== null) {
        intervals.push({
          start: currentStart,
          end: ts.timestamp,
          startId: currentStartId,
          endId: ts.id
        })
        currentStart = null
        currentStartId = null
      }
    }
  })
  
  // Handle ongoing interval (start but no stop)
  if (currentStart !== null) {
    intervals.push({
      start: currentStart,
      end: null,
      startId: currentStartId,
      endId: null
    })
  }
  
  return intervals
}

