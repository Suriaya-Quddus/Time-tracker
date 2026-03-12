import { useState, useEffect, useRef } from 'react'
import { createTimestamp, formatTimestamp, updateTask, deleteTask, tagStringToIds, tagIdsToString } from '../api/client'
import TagPicker from './TagPicker'
import './TaskCard.css'

/**
 * TaskCard component displays a task with its name, tags, and Start/Stop controls
 * @param {Object} task - The task object from the API
 * @param {Array} tags - Array of all tags to resolve tag IDs
 * @param {boolean} isActive - Whether this task is currently active
 * @param {Function} onStateChange - Callback when task state changes
 * @param {Function} onTaskUpdate - Callback when task is updated (for optimistic UI)
 * @param {Function} onTaskDelete - Callback when task is deleted
 * @param {Function} onTagsCreated - Callback when new tags are created
 * @param {boolean} isDragging - Whether this card is being dragged (for drag-and-drop)
 * @param {boolean} alternativeMode - If true, only one task can be active at a time
 * @param {Object} dragHandlers - Drag event handlers
 */
function TaskCard({ 
  task, 
  tags, 
  isActive, 
  onStateChange, 
  onTaskUpdate,
  onTaskDelete,
  onTagsCreated,
  isDragging = false,
  alternativeMode = false,
  dragHandlers = {}
}) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isEditingName, setIsEditingName] = useState(false)
  const [editedName, setEditedName] = useState(task.name)
  const [originalName, setOriginalName] = useState(task.name)
  const [taskTagIds, setTaskTagIds] = useState(() => tagStringToIds(task.tags || ''))
  const debounceTimerRef = useRef(null)
  const nameInputRef = useRef(null)

  // Update local state when task prop changes (e.g., after API refresh)
  useEffect(() => {
    setEditedName(task.name)
    setOriginalName(task.name)
    setTaskTagIds(tagStringToIds(task.tags || ''))
  }, [task.id, task.name, task.tags])

  // Focus input when editing starts
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus()
      nameInputRef.current.select()
    }
  }, [isEditingName])

  // Debounced save function for task name
  useEffect(() => {
    if (!isEditingName) return

    // Clear previous timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    // Don't save if name hasn't changed
    if (editedName === originalName) return

    // Validate non-empty
    if (!editedName.trim()) {
      return
    }

    // Set new timer
    debounceTimerRef.current = setTimeout(async () => {
      await saveTaskName(editedName.trim())
    }, 500) // 500ms debounce

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [editedName, isEditingName, originalName])

  const saveTaskName = async (newName) => {
    if (!newName.trim()) {
      setEditedName(originalName) // Revert if empty
      setIsEditingName(false)
      return
    }

    const previousName = editedName
    setError(null)

    // Optimistic update
    const optimisticTask = { ...task, name: newName }
    onTaskUpdate(optimisticTask)

    try {
      await updateTask(task.id, { name: newName, tags: task.tags || '' })
      setOriginalName(newName)
    } catch (err) {
      // Rollback on error
      setEditedName(previousName)
      const rolledBackTask = { ...task, name: previousName }
      onTaskUpdate(rolledBackTask)
      setError('Failed to save task name. Please try again.')
      console.error('Error updating task name:', err)
    }
  }

  const handleNameBlur = () => {
    if (!editedName.trim()) {
      setEditedName(originalName)
      setIsEditingName(false)
      return
    }
    if (editedName.trim() !== originalName) {
      saveTaskName(editedName.trim())
    }
    setIsEditingName(false)
  }

  const handleNameKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (editedName.trim()) {
        saveTaskName(editedName.trim())
        setIsEditingName(false)
      }
    } else if (e.key === 'Escape') {
      setEditedName(originalName)
      setIsEditingName(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${task.name}"?`)) {
      return
    }

    setIsLoading(true)
    setError(null)

    // Optimistic update
    onTaskDelete(task.id)

    try {
      await deleteTask(task.id)
    } catch (err) {
      // Rollback - restore task
      onTaskUpdate(task)
      setError('Failed to delete task. Please try again.')
      console.error('Error deleting task:', err)
      setIsLoading(false)
    }
  }

  const handleTagsChange = async (newTagIds) => {
    const previousTagIds = [...taskTagIds]
    setTaskTagIds(newTagIds)
    setError(null)

    // Optimistic update
    const tagsString = tagIdsToString(newTagIds)
    const optimisticTask = { ...task, tags: tagsString }
    onTaskUpdate(optimisticTask)

    try {
      await updateTask(task.id, { name: task.name, tags: tagsString })
    } catch (err) {
      // Rollback on error
      setTaskTagIds(previousTagIds)
      const rolledBackTask = { ...task, tags: tagIdsToString(previousTagIds) }
      onTaskUpdate(rolledBackTask)
      setError('Failed to update tags. Please try again.')
      console.error('Error updating task tags:', err)
    }
  }

  const handleStart = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const timestamp = formatTimestamp()
      await createTimestamp(timestamp, task.id, 0) // 0 = start
      onStateChange(task.id, true)
    } catch (err) {
      setError('Failed to start task. Please try again.')
      console.error('Error starting task:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleStop = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const timestamp = formatTimestamp()
      await createTimestamp(timestamp, task.id, 1) // 1 = stop
      onStateChange(task.id, false)
    } catch (err) {
      setError('Failed to stop task. Please try again.')
      console.error('Error stopping task:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div 
      className={`task-card ${isActive ? 'active' : ''} ${isDragging ? 'dragging' : ''}`}
      draggable={!isEditingName}
      {...dragHandlers}
    >
      <div className="task-card-header">
        {isEditingName ? (
          <input
            ref={nameInputRef}
            type="text"
            value={editedName}
            onChange={(e) => setEditedName(e.target.value)}
            onBlur={handleNameBlur}
            onKeyDown={handleNameKeyDown}
            className="task-name-input"
            placeholder="Task name"
          />
        ) : (
          <h3 
            className="task-name editable" 
            title={task.name}
            onClick={() => setIsEditingName(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setIsEditingName(true)
              }
            }}
            tabIndex={0}
            role="button"
            aria-label={`Edit task name: ${task.name}`}
          >
            {task.name}
          </h3>
        )}
        <div className="task-header-right">
          {isActive && <span className="active-badge">Active</span>}
          <button
            onClick={handleDelete}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleDelete()
              }
            }}
            disabled={isLoading}
            className="delete-task-button"
            title="Delete task"
            aria-label={`Delete task ${task.name}`}
          >
            ×
          </button>
        </div>
      </div>

      <div className="task-tags-section">
        <TagPicker
          availableTags={tags}
          selectedTagIds={taskTagIds}
          onTagsChange={handleTagsChange}
          onTagsCreated={onTagsCreated}
        />
      </div>

      {error && (
        <div className="task-error">
          {error}
        </div>
      )}

      <div className="task-actions">
        <button
          onClick={handleStart}
          disabled={isActive || isLoading}
          className="task-button start-button"
        >
          {isLoading && !isActive ? 'Starting...' : 'Start'}
        </button>
        <button
          onClick={handleStop}
          disabled={!isActive || isLoading}
          className="task-button stop-button"
        >
          {isLoading && isActive ? 'Stopping...' : 'Stop'}
        </button>
      </div>
    </div>
  )
}

export default TaskCard

