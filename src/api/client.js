/**
 * Centralized API client for communicating with the backend server
 * Base URL: http://127.0.0.1:3010
 */

const API_BASE_URL = 'http://127.0.0.1:3010'

/**
 * Generic fetch wrapper that handles errors and JSON parsing
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  }

  try {
    const response = await fetch(url, defaultOptions)
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`)
    }

    // Handle empty responses (e.g., DELETE requests)
    const contentType = response.headers.get('content-type')
    if (contentType && contentType.includes('application/json')) {
      return await response.json()
    }
    
    return null
  } catch (error) {
    console.error('API request error:', error)
    throw error
  }
}

/**
 * GET request helper
 */
export async function get(endpoint) {
  return apiRequest(endpoint, { method: 'GET' })
}

/**
 * POST request helper
 */
export async function post(endpoint, data) {
  return apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * PUT request helper
 */
export async function put(endpoint, data) {
  return apiRequest(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

/**
 * PATCH request helper
 */
export async function patch(endpoint, data) {
  return apiRequest(endpoint, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

/**
 * DELETE request helper
 */
export async function del(endpoint) {
  return apiRequest(endpoint, { method: 'DELETE' })
}

// Specific API endpoints

/**
 * Fetch all tasks
 */
export async function fetchTasks() {
  return get('/tasks')
}

/**
 * Fetch all tags
 */
export async function fetchTags() {
  return get('/tags')
}

/**
 * Fetch timestamps for a specific task
 * @param {number} taskId - The ID of the task
 * @param {number|null} type - Optional: 0 for start times, 1 for end times, null for all
 */
export async function fetchTimestampsForTask(taskId, type = null) {
  const endpoint = type !== null 
    ? `/timesfortask/${taskId}/${type}`
    : `/timesfortask/${taskId}`
  return get(endpoint)
}

/**
 * Create a new timestamp
 * @param {string} timestamp - ISO format timestamp string
 * @param {number} taskId - The ID of the task
 * @param {number} type - 0 for start, 1 for stop
 */
export async function createTimestamp(timestamp, taskId, type) {
  return post('/timestamps', {
    timestamp,
    task: taskId,
    type,
  })
}

/**
 * Delete a timestamp
 * @param {number} timestampId - The ID of the timestamp to delete
 */
export async function deleteTimestamp(timestampId) {
  return del(`/timestamps/${timestampId}`)
}

/**
 * Format current date/time for API
 */
export function formatTimestamp(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  const milliseconds = String(date.getMilliseconds()).padStart(3, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds}`
}

// Task CRUD operations

/**
 * Create a new task
 * @param {string} name - Task name
 * @param {string} tags - Comma-separated string of tag IDs (e.g., "1,2,3")
 * @param {string} additionalData - Optional additional data
 */
export async function createTask(name, tags = '', additionalData = '') {
  return post('/tasks', {
    name,
    tags,
    additional_data: additionalData,
  })
}

/**
 * Update a task
 * @param {number} taskId - The ID of the task
 * @param {Object} updates - Object with name, tags, and/or additional_data
 */
export async function updateTask(taskId, updates) {
  return put(`/tasks/${taskId}`, {
    name: updates.name,
    tags: updates.tags || '',
    additional_data: updates.additional_data || '',
  })
}

/**
 * Partially update a task (PATCH)
 * @param {number} taskId - The ID of the task
 * @param {Object} updates - Partial update object
 */
export async function patchTask(taskId, updates) {
  return patch(`/tasks/${taskId}`, updates)
}

/**
 * Delete a task
 * @param {number} taskId - The ID of the task to delete
 */
export async function deleteTask(taskId) {
  return del(`/tasks/${taskId}`)
}

// Tag CRUD operations

/**
 * Create a new tag
 * @param {string} name - Tag name
 * @param {string} additionalData - Optional additional data
 */
export async function createTag(name, additionalData = '') {
  return post('/tags', {
    name,
    additional_data: additionalData,
  })
}

/**
 * Update a tag
 * @param {number} tagId - The ID of the tag
 * @param {string} name - Tag name
 * @param {string} additionalData - Optional additional data
 */
export async function updateTag(tagId, name, additionalData = '') {
  return put(`/tags/${tagId}`, {
    name,
    additional_data: additionalData,
  })
}

/**
 * Delete a tag
 * @param {number} tagId - The ID of the tag to delete
 */
export async function deleteTag(tagId) {
  return del(`/tags/${tagId}`)
}

/**
 * Convert array of tag IDs to comma-separated string
 * @param {number[]} tagIds - Array of tag IDs
 * @returns {string} Comma-separated string of tag IDs
 */
export function tagIdsToString(tagIds) {
  return tagIds.map(id => String(id)).join(',')
}

/**
 * Convert comma-separated string to array of tag IDs
 * @param {string} tagString - Comma-separated string of tag IDs
 * @returns {number[]} Array of tag IDs
 */
export function tagStringToIds(tagString) {
  if (!tagString || tagString.trim() === '') return []
  return tagString
    .split(',')
    .map(id => parseInt(id.trim()))
    .filter(id => !isNaN(id))
}

// Options operations

/**
 * Fetch options (ID 1)
 */
export async function fetchOptions() {
  try {
    const result = await get('/options/1')
    // Validate result has expected structure
    return {
      theme: result?.theme || 'light',
      alternative: result?.alternative || 0,
      own_textual_data: result?.own_textual_data || ''
    }
  } catch (err) {
    // If options don't exist or server is down, return defaults
    console.warn('Could not fetch options, using defaults:', err.message)
    return { theme: 'light', alternative: 0, own_textual_data: '' }
  }
}

/**
 * Update options (ID 1)
 * @param {Object} options - Options object with theme, alternative, own_textual_data
 */
export async function updateOptions(options) {
  return put('/options/1', {
    theme: options.theme || 'light',
    alternative: options.alternative || 0,
    own_textual_data: options.own_textual_data || '',
  })
}

/**
 * Partially update options (PATCH)
 * @param {Object} options - Partial options object
 */
export async function patchOptions(options) {
  return patch('/options/1', options)
}

