import { useState, useEffect } from 'react'
import { fetchTasks, fetchTags, fetchTimestampsForTask, tagStringToIds, createTimestamp, formatTimestamp } from '../api/client'
import TaskCard from '../components/TaskCard'
import TaskCreateBar from '../components/TaskCreateBar'
import TagFilterBar from '../components/TagFilterBar'
import './Tasks.css'

/**
 * Tasks page - displays all tasks with Start/Stop functionality, CRUD operations, filtering, and drag-and-drop
 * Reconstructs active states from timestamps on load
 * @param {boolean} alternativeMode - If true, only one task can be active at a time
 */
function Tasks({ alternativeMode = false }) {
  const [tasks, setTasks] = useState([])
  const [tags, setTags] = useState([])
  const [activeTasks, setActiveTasks] = useState(new Set())
  const [filteredTagIds, setFilteredTagIds] = useState([])
  const [taskOrder, setTaskOrder] = useState([]) // Client-side order storage
  const [draggedTaskId, setDraggedTaskId] = useState(null)
  const [dragOverTaskId, setDragOverTaskId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Determine if a task is active based on its timestamps
  const determineActiveState = (timestamps) => {
    if (!timestamps || timestamps.length === 0) return false

    // Sort by timestamp (most recent first)
    const sorted = [...timestamps].sort((a, b) => {
      const dateA = new Date(a.timestamp)
      const dateB = new Date(b.timestamp)
      return dateB - dateA
    })

    // Check the most recent timestamp
    const mostRecent = sorted[0]
    return mostRecent.type === 0 // type 0 = start, type 1 = stop
  }

  // Fetch tasks and tags on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError(null)

      try {
        // Fetch tasks and tags in parallel
        const [tasksData, tagsData] = await Promise.all([
          fetchTasks(),
          fetchTags(),
        ])

        setTasks(tasksData)
        setTags(tagsData)
        
        // Initialize task order based on fetched order
        setTaskOrder(tasksData.map(task => task.id))

        // For each task, fetch timestamps and determine active state
        const activeTaskIds = new Set()
        
        await Promise.all(
          tasksData.map(async (task) => {
            try {
              const timestamps = await fetchTimestampsForTask(task.id)
              if (determineActiveState(timestamps)) {
                activeTaskIds.add(task.id)
              }
            } catch (err) {
              console.error(`Error fetching timestamps for task ${task.id}:`, err)
              // Continue even if one task fails
            }
          })
        )

        setActiveTasks(activeTaskIds)
      } catch (err) {
        setError('Failed to load tasks. Please make sure the server is running on http://127.0.0.1:3010')
        console.error('Error loading data:', err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Handle task state changes (start/stop)
  const handleTaskStateChange = async (taskId, isActive) => {
    if (isActive && alternativeMode) {
      // In alternative mode, stop all other active tasks first
      const otherActiveTasks = Array.from(activeTasks).filter(id => id !== taskId)
      if (otherActiveTasks.length > 0) {
        try {
          // Stop all other active tasks via API
          const timestamp = formatTimestamp()
          await Promise.all(
            otherActiveTasks.map(async (otherTaskId) => {
              try {
                await createTimestamp(timestamp, otherTaskId, 1) // 1 = stop
              } catch (err) {
                console.error(`Error stopping task ${otherTaskId}:`, err)
              }
            })
          )
        } catch (err) {
          console.error('Error stopping other tasks:', err)
        }
      }
    }

    setActiveTasks((prev) => {
      const newSet = new Set(prev)
      if (isActive) {
        // In alternative mode, clear all other active tasks first
        if (alternativeMode) {
          newSet.clear()
        }
        newSet.add(taskId)
      } else {
        newSet.delete(taskId)
      }
      return newSet
    })
  }

  // Handle task creation
  const handleTaskCreated = (newTask) => {
    setTasks(prev => [...prev, newTask])
    setTaskOrder(prev => [...prev, newTask.id])
  }

  // Handle task update (optimistic UI)
  const handleTaskUpdate = (updatedTask) => {
    setTasks(prev => prev.map(task => 
      task.id === updatedTask.id ? updatedTask : task
    ))
  }

  // Handle task deletion (optimistic UI)
  const handleTaskDelete = (taskId) => {
    setTasks(prev => prev.filter(task => task.id !== taskId))
    setTaskOrder(prev => prev.filter(id => id !== taskId))
    setActiveTasks(prev => {
      const newSet = new Set(prev)
      newSet.delete(taskId)
      return newSet
    })
  }

  // Handle tag creation (refresh tags list)
  const handleTagsCreated = (newTag) => {
    setTags(prev => [...prev, newTag])
  }

  // Filter tasks based on selected tags
  const getFilteredAndOrderedTasks = () => {
    let filtered = tasks

    // Apply tag filter - show only tasks that include ALL selected tags
    if (filteredTagIds.length > 0) {
      filtered = tasks.filter(task => {
        const taskTagIds = tagStringToIds(task.tags || '')
        return filteredTagIds.every(filterTagId => taskTagIds.includes(filterTagId))
      })
    }

    // Apply order
    const orderedTasks = [...filtered].sort((a, b) => {
      const indexA = taskOrder.indexOf(a.id)
      const indexB = taskOrder.indexOf(b.id)
      
      // If task not in order array, append to end
      if (indexA === -1 && indexB === -1) return 0
      if (indexA === -1) return 1
      if (indexB === -1) return -1
      
      return indexA - indexB
    })

    return orderedTasks
  }

  // Drag and drop handlers
  const handleDragStart = (e, taskId) => {
    setDraggedTaskId(taskId)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/html', e.target)
  }

  const handleDragOver = (e, taskId) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverTaskId(taskId)
  }

  const handleDragLeave = () => {
    setDragOverTaskId(null)
  }

  const handleDrop = (e, targetTaskId) => {
    e.preventDefault()
    
    if (!draggedTaskId || draggedTaskId === targetTaskId) {
      setDraggedTaskId(null)
      setDragOverTaskId(null)
      return
    }

    // Reorder tasks
    setTaskOrder(prev => {
      const newOrder = [...prev]
      const draggedIndex = newOrder.indexOf(draggedTaskId)
      const targetIndex = newOrder.indexOf(targetTaskId)
      
      if (draggedIndex === -1 || targetIndex === -1) return prev
      
      // Remove dragged item
      newOrder.splice(draggedIndex, 1)
      // Insert at target position
      newOrder.splice(targetIndex, 0, draggedTaskId)
      
      return newOrder
    })

    setDraggedTaskId(null)
    setDragOverTaskId(null)
  }

  const handleDragEnd = () => {
    setDraggedTaskId(null)
    setDragOverTaskId(null)
  }

  const visibleTasks = getFilteredAndOrderedTasks()

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading tasks...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-container">
        <h2>Error</h2>
        <p>{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="retry-button"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="tasks-page">
      <div className="tasks-header">
        <h1>Tasks</h1>
        <p className="tasks-subtitle">
          {visibleTasks.length} of {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} shown
        </p>
      </div>

      <TaskCreateBar 
        onTaskCreated={handleTaskCreated}
        tags={tags}
      />

      {tags.length > 0 && (
        <TagFilterBar
          tags={tags}
          selectedTagIds={filteredTagIds}
          onFilterChange={setFilteredTagIds}
        />
      )}

      {visibleTasks.length === 0 ? (
        <div className="empty-state">
          <p>{filteredTagIds.length > 0 ? 'No tasks match the selected filters.' : 'No tasks found.'}</p>
        </div>
      ) : (
        <div className="tasks-grid">
          {visibleTasks.map((task) => {
            const isDragging = draggedTaskId === task.id
            const isDragOver = dragOverTaskId === task.id
            
            return (
              <div
                key={task.id}
                onDragOver={(e) => handleDragOver(e, task.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, task.id)}
                className={isDragOver ? 'drag-over-target' : ''}
              >
                <TaskCard
                  task={task}
                  tags={tags}
                  isActive={activeTasks.has(task.id)}
                  onStateChange={handleTaskStateChange}
                  onTaskUpdate={handleTaskUpdate}
                  onTaskDelete={handleTaskDelete}
                  onTagsCreated={handleTagsCreated}
                  isDragging={isDragging}
                  alternativeMode={alternativeMode}
                  dragHandlers={{
                    onDragStart: (e) => handleDragStart(e, task.id),
                    onDragEnd: handleDragEnd,
                  }}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Tasks

