import { useState, useEffect } from 'react'
import { fetchTasks, fetchTags, fetchTimestampsForTask, createTimestamp, formatTimestamp, tagStringToIds } from '../api/client'
import DateTimeRangePicker from '../components/DateTimeRangePicker'
import DailyBarChart from '../components/DailyBarChart'
import IntervalEditor from '../components/IntervalEditor'
import { 
  getTodayRange, 
  clip, 
  timestampsToIntervals, 
  calculateTotalDuration, 
  formatDuration,
  unionOverlaps,
  splitByDays,
  toDate
} from '../utils/time'
import './Analyze.css'

/**
 * Analyze page - Analytics with interval controllers and charts
 */
function Analyze() {
  const [tasks, setTasks] = useState([])
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)

  // Interval controllers
  const [taskObsStart, setTaskObsStart] = useState(null)
  const [taskObsEnd, setTaskObsEnd] = useState(null)
  const [tagObsStart, setTagObsStart] = useState(null)
  const [tagObsEnd, setTagObsEnd] = useState(null)
  const [taskDetailsStart, setTaskDetailsStart] = useState(null)
  const [taskDetailsEnd, setTaskDetailsEnd] = useState(null)
  const [chartStart, setChartStart] = useState(null)
  const [chartEnd, setChartEnd] = useState(null)
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [selectedTaskForDetails, setSelectedTaskForDetails] = useState(null)

  // Analytics data
  const [taskAnalytics, setTaskAnalytics] = useState([])
  const [tagAnalytics, setTagAnalytics] = useState([])
  const [taskDetailsIntervals, setTaskDetailsIntervals] = useState([])
  const [dailyChartData, setDailyChartData] = useState({})

  // Initialize date ranges
  useEffect(() => {
    const [todayStart, todayEnd] = getTodayRange()
    setTaskObsStart(todayStart)
    setTaskObsEnd(todayEnd)
    setTagObsStart(todayStart)
    setTagObsEnd(todayEnd)
    setTaskDetailsStart(todayStart)
    setTaskDetailsEnd(todayEnd)
    setChartStart(todayStart)
    setChartEnd(todayEnd)
  }, [])

  // Load tasks and tags
  useEffect(() => {
    const loadData = async () => {
      try {
        const [tasksData, tagsData] = await Promise.all([
          fetchTasks(),
          fetchTags(),
        ])
        setTasks(tasksData)
        setTags(tagsData)
        if (tasksData.length > 0 && !selectedTaskId) {
          setSelectedTaskId(tasksData[0].id)
          setSelectedTaskForDetails(tasksData[0].id)
        }
      } catch (err) {
        console.error('Error loading data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // Compute task analytics (K)
  useEffect(() => {
    if (!taskObsStart || tasks.length === 0) return

    const computeTaskAnalytics = async () => {
      const analytics = []

      for (const task of tasks) {
        try {
          const timestamps = await fetchTimestampsForTask(task.id)
          const intervals = timestampsToIntervals(timestamps)
          const window = [taskObsStart, taskObsEnd || new Date()]

          // Clip intervals to observation window
          const clippedIntervals = intervals
            .map(interval => {
              const clipped = clip([interval.start, interval.end], window)
              return clipped ? [clipped[0], clipped[1]] : null
            })
            .filter(interval => interval !== null)

          const totalDuration = calculateTotalDuration(clippedIntervals)

          if (totalDuration > 0) {
            analytics.push({
              task,
              duration: totalDuration,
              intervals: clippedIntervals,
            })
          }
        } catch (err) {
          console.error(`Error computing analytics for task ${task.id}:`, err)
        }
      }

      // Sort by duration descending
      analytics.sort((a, b) => b.duration - a.duration)
      setTaskAnalytics(analytics)
    }

    computeTaskAnalytics()
  }, [tasks, taskObsStart, taskObsEnd])

  // Compute tag analytics (L)
  useEffect(() => {
    if (!tagObsStart || tasks.length === 0 || tags.length === 0) return

    const computeTagAnalytics = async () => {
      const tagIntervalsMap = {} // Map of tag ID to all intervals for that tag

      // Collect intervals for each tag
      for (const task of tasks) {
        const taskTagIds = tagStringToIds(task.tags || '')
        
        if (taskTagIds.length === 0) continue

        try {
          const timestamps = await fetchTimestampsForTask(task.id)
          const intervals = timestampsToIntervals(timestamps)
          const window = [tagObsStart, tagObsEnd || new Date()]

          // Clip intervals to observation window
          const clippedIntervals = intervals
            .map(interval => {
              const clipped = clip([interval.start, interval.end], window)
              return clipped ? [clipped[0], clipped[1]] : null
            })
            .filter(interval => interval !== null)

          // Add these intervals to all tags associated with this task
          taskTagIds.forEach(tagId => {
            if (!tagIntervalsMap[tagId]) {
              tagIntervalsMap[tagId] = []
            }
            tagIntervalsMap[tagId].push(...clippedIntervals)
          })
        } catch (err) {
          console.error(`Error processing task ${task.id} for tag analytics:`, err)
        }
      }

      // Union overlaps for each tag (no double counting)
      const analytics = []
      for (const tag of tags) {
        const intervals = tagIntervalsMap[tag.id] || []
        const merged = unionOverlaps(intervals)
        const totalDuration = calculateTotalDuration(merged)

        if (totalDuration > 0) {
          analytics.push({
            tag,
            duration: totalDuration,
            intervals: merged,
          })
        }
      }

      // Sort by duration descending
      analytics.sort((a, b) => b.duration - a.duration)
      setTagAnalytics(analytics)
    }

    computeTagAnalytics()
  }, [tasks, tags, tagObsStart, tagObsEnd])

  // Compute task details intervals (M)
  useEffect(() => {
    if (!selectedTaskForDetails || !taskDetailsStart) return

    const computeTaskDetails = async () => {
      try {
        const timestamps = await fetchTimestampsForTask(selectedTaskForDetails)
        const intervals = timestampsToIntervals(timestamps)
        const window = [taskDetailsStart, taskDetailsEnd || new Date()]

        // Clip and filter intervals
        const clippedIntervals = intervals
          .map((interval) => {
            const clipped = clip([interval.start, interval.end], window)
            if (!clipped) return null
            
            // Check if this is an ongoing interval that includes 'now'
            const [start, end] = clipped
            const now = new Date()
            const isOngoing = end === null || (toDate(end) && toDate(end) > now)
            const includesNow = window[1] === null || (toDate(window[1]) && toDate(window[1]) > now)
            
            return {
              id: interval.startId || interval.endId || Math.random(), // Use timestamp IDs
              start: start,
              end: (isOngoing && includesNow) ? null : end,
              startId: interval.startId,
              endId: interval.endId,
              originalStart: interval.start,
              originalEnd: interval.end,
            }
          })
          .filter(interval => interval !== null)
          .sort((a, b) => {
            const timeA = toDate(a.start)?.getTime() || 0
            const timeB = toDate(b.start)?.getTime() || 0
            return timeA - timeB
          })

        setTaskDetailsIntervals(clippedIntervals)
      } catch (err) {
        console.error('Error computing task details:', err)
        setTaskDetailsIntervals([])
      }
    }

    computeTaskDetails()
  }, [selectedTaskForDetails, taskDetailsStart, taskDetailsEnd])

  // Compute daily chart data (O)
  useEffect(() => {
    if (!selectedTaskId || !chartStart || !chartEnd) return

    const computeChartData = async () => {
      try {
        const timestamps = await fetchTimestampsForTask(selectedTaskId)
        const intervals = timestampsToIntervals(timestamps)
        const window = [chartStart, chartEnd || new Date()]

        // Clip intervals to chart window
        const clippedIntervals = intervals
          .map(interval => {
            const clipped = clip([interval.start, interval.end], window)
            return clipped ? [clipped[0], clipped[1]] : null
          })
          .filter(interval => interval !== null)

        // Split by days
        const dailyData = splitByDays(clippedIntervals)
        setDailyChartData(dailyData)
      } catch (err) {
        console.error('Error computing chart data:', err)
        setDailyChartData({})
      }
    }

    computeChartData()
  }, [selectedTaskId, chartStart, chartEnd])

  const handleIntervalUpdate = async () => {
    // Trigger refresh of task details
    if (selectedTaskForDetails) {
      try {
        const timestamps = await fetchTimestampsForTask(selectedTaskForDetails)
        const intervals = timestampsToIntervals(timestamps)
        const window = [taskDetailsStart, taskDetailsEnd || new Date()]

        const clippedIntervals = intervals
          .map((interval) => {
            const clipped = clip([interval.start, interval.end], window)
            if (!clipped) return null
            
            const [start, end] = clipped
            const now = new Date()
            const isOngoing = end === null || (toDate(end) && toDate(end) > now)
            const includesNow = window[1] === null || (toDate(window[1]) && toDate(window[1]) > now)
            
            return {
              id: interval.startId || interval.endId || Math.random(),
              start: start,
              end: (isOngoing && includesNow) ? null : end,
              startId: interval.startId,
              endId: interval.endId,
              originalStart: interval.start,
              originalEnd: interval.end,
            }
          })
          .filter(interval => interval !== null)
          .sort((a, b) => {
            const timeA = toDate(a.start)?.getTime() || 0
            const timeB = toDate(b.start)?.getTime() || 0
            return timeA - timeB
          })

        setTaskDetailsIntervals(clippedIntervals)
      } catch (err) {
        console.error('Error refreshing intervals:', err)
      }
    }
  }

  const handleIntervalDelete = async () => {
    // Refresh after delete
    await handleIntervalUpdate()
  }

  const maxChartDuration = Object.values(dailyChartData).reduce((max, intervals) => {
    const duration = calculateTotalDuration(intervals)
    return Math.max(max, duration)
  }, 0)

  const selectedTask = tasks.find(t => t.id === selectedTaskId)

  if (loading) {
    return (
      <div className="analyze-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading analytics...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="analyze-page">
      <h1>Analytics</h1>

      {/* Task Observation Interval (K) */}
      <section className="analytics-section">
        <h2>K: Task Activity Analysis</h2>
        <DateTimeRangePicker
          label="Task Observation Interval"
          startDate={taskObsStart}
          endDate={taskObsEnd}
          onChange={(start, end) => {
            setTaskObsStart(start)
            setTaskObsEnd(end)
          }}
        />
        <div className="analytics-results">
          {taskAnalytics.length === 0 ? (
            <p className="no-data">No task activity found in the selected interval.</p>
          ) : (
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Total Active Time</th>
                  <th>Intervals</th>
                </tr>
              </thead>
              <tbody>
                {taskAnalytics.map(({ task, duration, intervals }) => (
                  <tr key={task.id}>
                    <td>{task.name}</td>
                    <td>{formatDuration(duration)}</td>
                    <td>{intervals.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Tag Observation Interval (L) */}
      <section className="analytics-section">
        <h2>L: Tag Activity Analysis</h2>
        <DateTimeRangePicker
          label="Tag Observation Interval"
          startDate={tagObsStart}
          endDate={tagObsEnd}
          onChange={(start, end) => {
            setTagObsStart(start)
            setTagObsEnd(end)
          }}
        />
        <div className="analytics-results">
          {tagAnalytics.length === 0 ? (
            <p className="no-data">No tag activity found in the selected interval.</p>
          ) : (
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Tag</th>
                  <th>Total Active Time</th>
                  <th>Intervals (merged)</th>
                </tr>
              </thead>
              <tbody>
                {tagAnalytics.map(({ tag, duration, intervals }) => (
                  <tr key={tag.id}>
                    <td>{tag.name}</td>
                    <td>{formatDuration(duration)}</td>
                    <td>{intervals.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Task Details Interval (M & N) */}
      <section className="analytics-section">
        <h2>M: Task Interval Details</h2>
        <DateTimeRangePicker
          label="Task Details Interval"
          startDate={taskDetailsStart}
          endDate={taskDetailsEnd}
          onChange={(start, end) => {
            setTaskDetailsStart(start)
            setTaskDetailsEnd(end)
          }}
        />
        <div className="task-selector">
          <label>Select Task:</label>
          <select
            value={selectedTaskForDetails || ''}
            onChange={(e) => setSelectedTaskForDetails(Number(e.target.value))}
            className="task-select"
          >
            <option value="">-- Select a task --</option>
            {tasks.map(task => (
              <option key={task.id} value={task.id}>{task.name}</option>
            ))}
          </select>
        </div>
        {selectedTaskForDetails && (
          <div className="intervals-list">
            <div className="intervals-header">
              <h3>Active Intervals (chronological)</h3>
              <button
                onClick={async () => {
                  const now = new Date()
                  try {
                    await createTimestamp(formatTimestamp(now), selectedTaskForDetails, 0)
                    await handleIntervalUpdate()
                  } catch (err) {
                    console.error('Error creating new interval:', err)
                    alert('Failed to create new interval. Please try again.')
                  }
                }}
                className="add-interval-button"
              >
                + Add New Interval
              </button>
            </div>
            {taskDetailsIntervals.length === 0 ? (
              <p className="no-data">No intervals found in the selected range.</p>
            ) : (
              taskDetailsIntervals.map((interval, index) => (
                <IntervalEditor
                  key={interval.id || index}
                  interval={interval}
                  allIntervals={taskDetailsIntervals}
                  onUpdate={handleIntervalUpdate}
                  onDelete={handleIntervalDelete}
                  taskId={selectedTaskForDetails}
                  isOngoing={interval.end === null}
                />
              ))
            )}
          </div>
        )}
      </section>

      {/* Daily Bar Chart (O) */}
      <section className="analytics-section">
        <h2>O: Daily Activity Chart</h2>
        <div className="task-selector">
          <label>Select Task:</label>
          <select
            value={selectedTaskId || ''}
            onChange={(e) => setSelectedTaskId(Number(e.target.value))}
            className="task-select"
          >
            <option value="">-- Select a task --</option>
            {tasks.map(task => (
              <option key={task.id} value={task.id}>{task.name}</option>
            ))}
          </select>
        </div>
        <DateTimeRangePicker
          label="Chart Date Range"
          startDate={chartStart}
          endDate={chartEnd}
          onChange={(start, end) => {
            setChartStart(start)
            setChartEnd(end)
          }}
        />
        {selectedTaskId && chartStart && chartEnd && (
          <div className="chart-section">
            <h3>{selectedTask?.name} - Daily Activity</h3>
            <DailyBarChart
              dailyData={dailyChartData}
              startDate={chartStart}
              endDate={chartEnd}
              maxDuration={maxChartDuration}
            />
          </div>
        )}
      </section>
    </div>
  )
}

export default Analyze
