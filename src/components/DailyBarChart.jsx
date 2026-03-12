import { useRef, useEffect } from 'react'
import { calculateTotalDuration, formatDuration } from '../utils/time'
import './DailyBarChart.css'

/**
 * DailyBarChart - Simple SVG-based bar chart for daily activity
 * @param {Object} dailyData - Object with dates as keys and intervals arrays as values
 * @param {Date} startDate - Start of date range
 * @param {Date} endDate - End of date range
 * @param {number} maxDuration - Maximum duration in ms (for scaling)
 */
function DailyBarChart({ dailyData, startDate, endDate, maxDuration }) {
  const svgRef = useRef(null)
  const chartHeight = 200
  const chartPadding = { top: 20, right: 20, bottom: 40, left: 60 }
  const barWidth = 30
  const barGap = 5

  useEffect(() => {
    if (!svgRef.current || !dailyData || maxDuration === 0) return

    const svg = svgRef.current
    const chartWidth = svg.clientWidth || 800
    const plotWidth = chartWidth - chartPadding.left - chartPadding.right
    const plotHeight = chartHeight - chartPadding.top - chartPadding.bottom

    // Clear previous content
    svg.innerHTML = ''

    // Create dates array for the range
    const dates = []
    const current = new Date(startDate)
    current.setHours(0, 0, 0, 0)
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    while (current <= end) {
      dates.push(new Date(current))
      current.setDate(current.getDate() + 1)
    }

    // Calculate bar positions
    const totalBarWidth = dates.length * (barWidth + barGap) - barGap
    const startX = chartPadding.left + (plotWidth - totalBarWidth) / 2

    // Draw bars
    dates.forEach((date, index) => {
      const dateKey = date.toISOString().split('T')[0]
      const intervals = dailyData[dateKey] || []
      const duration = calculateTotalDuration(intervals)
      const barHeight = maxDuration > 0 ? (duration / maxDuration) * plotHeight : 0
      const x = startX + index * (barWidth + barGap)
      const y = chartPadding.top + plotHeight - barHeight

      // Draw bar
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      rect.setAttribute('x', x)
      rect.setAttribute('y', y)
      rect.setAttribute('width', barWidth)
      rect.setAttribute('height', Math.max(barHeight, 1))
      rect.setAttribute('fill', 'var(--accent-color)')
      rect.setAttribute('class', 'chart-bar')
      rect.setAttribute('data-duration', duration)
      svg.appendChild(rect)

      // Draw label
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
      text.setAttribute('x', x + barWidth / 2)
      text.setAttribute('y', chartHeight - chartPadding.bottom + 15)
      text.setAttribute('text-anchor', 'middle')
      text.setAttribute('font-size', '10')
      text.setAttribute('fill', 'var(--text-secondary)')
      text.textContent = `${date.getMonth() + 1}/${date.getDate()}`
      svg.appendChild(text)

      // Draw value on hover (tooltip on hover)
      const title = document.createElementNS('http://www.w3.org/2000/svg', 'title')
      title.textContent = `${date.toLocaleDateString()}: ${formatDuration(duration)}`
      rect.appendChild(title)
    })

    // Draw Y-axis labels
    const ySteps = 5
    for (let i = 0; i <= ySteps; i++) {
      const value = (maxDuration / ySteps) * (ySteps - i)
      const y = chartPadding.top + (plotHeight / ySteps) * i

      // Draw tick
      const tick = document.createElementNS('http://www.w3.org/2000/svg', 'line')
      tick.setAttribute('x1', chartPadding.left - 5)
      tick.setAttribute('y1', y)
      tick.setAttribute('x2', chartPadding.left)
      tick.setAttribute('y2', y)
      tick.setAttribute('stroke', 'var(--border-color)')
      tick.setAttribute('stroke-width', '1')
      svg.appendChild(tick)

      // Draw label
      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text')
      label.setAttribute('x', chartPadding.left - 10)
      label.setAttribute('y', y + 4)
      label.setAttribute('text-anchor', 'end')
      label.setAttribute('font-size', '10')
      label.setAttribute('fill', 'var(--text-secondary)')
      label.textContent = formatDuration(value)
      svg.appendChild(label)
    }

    // Draw axes
    const xAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    xAxis.setAttribute('x1', chartPadding.left)
    xAxis.setAttribute('y1', chartPadding.top + plotHeight)
    xAxis.setAttribute('x2', chartWidth - chartPadding.right)
    xAxis.setAttribute('y2', chartPadding.top + plotHeight)
    xAxis.setAttribute('stroke', 'var(--border-color)')
    xAxis.setAttribute('stroke-width', '2')
    svg.appendChild(xAxis)

    const yAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    yAxis.setAttribute('x1', chartPadding.left)
    yAxis.setAttribute('y1', chartPadding.top)
    yAxis.setAttribute('x2', chartPadding.left)
    yAxis.setAttribute('y2', chartPadding.top + plotHeight)
    yAxis.setAttribute('stroke', 'var(--border-color)')
    yAxis.setAttribute('stroke-width', '2')
    svg.appendChild(yAxis)
  }, [dailyData, startDate, endDate, maxDuration])

  if (!dailyData || Object.keys(dailyData).length === 0) {
    return (
      <div className="daily-bar-chart">
        <p className="chart-empty">No data available for the selected range.</p>
      </div>
    )
  }

  return (
    <div className="daily-bar-chart">
      <svg
        ref={svgRef}
        width="100%"
        height={chartHeight}
        className="chart-svg"
      />
    </div>
  )
}

export default DailyBarChart

