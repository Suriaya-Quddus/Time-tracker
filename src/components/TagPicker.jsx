import { useState, useRef, useEffect } from 'react'
import { createTag } from '../api/client'
import './TagPicker.css'

/**
 * TagPicker component - autocomplete tag selector with ability to create new tags
 * @param {Array} availableTags - Array of all available tags
 * @param {Array} selectedTagIds - Array of currently selected tag IDs
 * @param {Function} onTagsChange - Callback when tags selection changes (receives array of tag IDs)
 * @param {Function} onTagsCreated - Callback when new tags are created
 */
function TagPicker({ availableTags = [], selectedTagIds = [], onTagsChange, onTagsCreated }) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const inputRef = useRef(null)
  const containerRef = useRef(null)

  // Filter tags based on search query
  const filteredTags = availableTags.filter(tag => {
    const isSelected = selectedTagIds.includes(tag.id)
    const matchesQuery = tag.name.toLowerCase().includes(searchQuery.toLowerCase())
    return !isSelected && matchesQuery
  })

  // Check if search query matches a tag that can be created
  const canCreateNew = searchQuery.trim() && 
    !availableTags.some(tag => tag.name.toLowerCase() === searchQuery.toLowerCase().trim())

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleTagToggle = (tagId) => {
    const newSelection = selectedTagIds.includes(tagId)
      ? selectedTagIds.filter(id => id !== tagId)
      : [...selectedTagIds, tagId]
    onTagsChange(newSelection)
    setSearchQuery('')
  }

  const handleCreateNew = async () => {
    const tagName = searchQuery.trim()
    if (!tagName || isCreating) return

    setIsCreating(true)
    try {
      const newTag = await createTag(tagName)
      onTagsCreated(newTag)
      // Add the newly created tag to selection
      onTagsChange([...selectedTagIds, newTag.id])
      setSearchQuery('')
      setIsOpen(false)
    } catch (err) {
      console.error('Error creating tag:', err)
      alert('Failed to create tag. Please try again.')
    } finally {
      setIsCreating(false)
    }
  }

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (canCreateNew && searchQuery.trim()) {
        handleCreateNew()
      } else if (filteredTags.length > 0) {
        handleTagToggle(filteredTags[0].id)
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      setSearchQuery('')
    }
  }

  const selectedTags = availableTags.filter(tag => selectedTagIds.includes(tag.id))

  return (
    <div className="tag-picker" ref={containerRef}>
      <div className="tag-picker-selected">
        {selectedTags.map(tag => (
          <span key={tag.id} className="selected-tag-badge">
            {tag.name}
            <button
              onClick={() => handleTagToggle(tag.id)}
              className="tag-badge-remove"
              type="button"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          placeholder="Add tags..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            setIsOpen(true)
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleInputKeyDown}
          className="tag-picker-input"
        />
      </div>

      {isOpen && (filteredTags.length > 0 || canCreateNew) && (
        <div className="tag-picker-dropdown">
          {filteredTags.map(tag => (
            <button
              key={tag.id}
              onClick={() => handleTagToggle(tag.id)}
              className="tag-picker-option"
              type="button"
            >
              {tag.name}
            </button>
          ))}
          {canCreateNew && (
            <button
              onClick={handleCreateNew}
              disabled={isCreating}
              className="tag-picker-option create-tag-option"
              type="button"
            >
              {isCreating ? 'Creating...' : `+ Create "${searchQuery.trim()}"`}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default TagPicker

