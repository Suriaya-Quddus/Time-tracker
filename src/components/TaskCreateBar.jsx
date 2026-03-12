import { useState } from 'react'
import { createTask } from '../api/client'
import './TaskCreateBar.css'

/**
 * TaskCreateBar component - inline control for creating new tasks
 * @param {Function} onTaskCreated - Callback when task is successfully created
 * @param {Array} tags - Array of all available tags
 */
function TaskCreateBar({ onTaskCreated, tags = [] }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [taskName, setTaskName] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState([])
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState(null)

  const handleCreate = async () => {
    if (!taskName.trim()) {
      setError('Task name cannot be empty')
      return
    }

    setIsCreating(true)
    setError(null)

    try {
      const tagsString = selectedTagIds.map(id => String(id)).join(',')
      const newTask = await createTask(taskName.trim(), tagsString)
      
      // Reset form
      setTaskName('')
      setSelectedTagIds([])
      setIsExpanded(false)
      
      // Notify parent
      onTaskCreated(newTask)
    } catch (err) {
      setError('Failed to create task. Please try again.')
      console.error('Error creating task:', err)
    } finally {
      setIsCreating(false)
    }
  }

  const toggleTag = (tagId) => {
    setSelectedTagIds(prev => 
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    )
  }

  const selectedTags = tags.filter(tag => selectedTagIds.includes(tag.id))

  if (!isExpanded) {
    return (
      <div className="task-create-bar collapsed">
        <button
          onClick={() => setIsExpanded(true)}
          className="new-task-button"
        >
          + New Task
        </button>
      </div>
    )
  }

  return (
    <div className="task-create-bar expanded">
      <div className="create-bar-content">
        <input
          type="text"
          placeholder="Enter task name..."
          value={taskName}
          onChange={(e) => {
            setTaskName(e.target.value)
            setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleCreate()
            } else if (e.key === 'Escape') {
              setIsExpanded(false)
              setTaskName('')
              setSelectedTagIds([])
              setError(null)
            }
          }}
          className="create-task-input"
          autoFocus
          disabled={isCreating}
        />

        {selectedTags.length > 0 && (
          <div className="create-bar-selected-tags">
            {selectedTags.map(tag => (
              <span key={tag.id} className="selected-tag">
                {tag.name}
                <button
                  onClick={() => toggleTag(tag.id)}
                  className="tag-remove-button"
                  type="button"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {error && (
          <div className="create-bar-error">{error}</div>
        )}

        <div className="create-bar-actions">
          <button
            onClick={handleCreate}
            disabled={!taskName.trim() || isCreating}
            className="create-button"
          >
            {isCreating ? 'Creating...' : 'Create'}
          </button>
          <button
            onClick={() => {
              setIsExpanded(false)
              setTaskName('')
              setSelectedTagIds([])
              setError(null)
            }}
            disabled={isCreating}
            className="cancel-button"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

export default TaskCreateBar

