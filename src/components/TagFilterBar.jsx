import { useState } from 'react'
import './TagFilterBar.css'

/**
 * TagFilterBar component - multi-select tag filter with clear button
 * @param {Array} tags - Array of all available tags
 * @param {Array} selectedTagIds - Array of currently selected tag IDs for filtering
 * @param {Function} onFilterChange - Callback when filter changes (receives array of tag IDs)
 */
function TagFilterBar({ tags = [], selectedTagIds = [], onFilterChange }) {
  const [isExpanded, setIsExpanded] = useState(false)

  const toggleTag = (tagId) => {
    const newSelection = selectedTagIds.includes(tagId)
      ? selectedTagIds.filter(id => id !== tagId)
      : [...selectedTagIds, tagId]
    onFilterChange(newSelection)
  }

  const clearFilter = () => {
    onFilterChange([])
  }

  const selectedTags = tags.filter(tag => selectedTagIds.includes(tag.id))

  if (tags.length === 0) {
    return null
  }

  return (
    <div className="tag-filter-bar">
      <div className="filter-bar-header">
        <h3 className="filter-title">Filter by tags:</h3>
        {selectedTagIds.length > 0 && (
          <button
            onClick={clearFilter}
            className="clear-filter-button"
          >
            Clear filter
          </button>
        )}
      </div>

      <div className="filter-tags-container">
        {tags.map(tag => {
          const isSelected = selectedTagIds.includes(tag.id)
          return (
            <button
              key={tag.id}
              onClick={() => toggleTag(tag.id)}
              className={`filter-tag ${isSelected ? 'selected' : ''}`}
              type="button"
            >
              {tag.name}
            </button>
          )
        })}
      </div>

      {selectedTagIds.length > 0 && (
        <div className="filter-active-indicator">
          Showing tasks with {selectedTagIds.length} {selectedTagIds.length === 1 ? 'tag' : 'tags'} selected
        </div>
      )}
    </div>
  )
}

export default TagFilterBar

