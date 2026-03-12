import './Info.css'

/**
 * Info/About page - Application information and disclosures
 */
function Info() {
  return (
    <div className="info-page">
      <h1>About Time Tracker</h1>

      <section className="info-section" aria-labelledby="author-heading">
        <h2 id="author-heading">Author</h2>
        <p>Suriaya Quddus </p>
      </section>

      <section className="info-section" aria-labelledby="usage-heading">
        <h2 id="usage-heading">Usage Instructions</h2>
        <p>
          Time Tracker is designed to be intuitive and straightforward:
        </p>
        <ul>
          <li><strong>Tasks Page:</strong> Create, edit, and manage tasks. Click Start to begin tracking time, and Stop to end tracking. You can filter tasks by tags and reorder them by dragging.</li>
          <li><strong>Analyze Page:</strong> View analytics for task and tag activity. Adjust the observation intervals to analyze different time periods. Edit intervals directly from the task details view.</li>
          <li><strong>Settings:</strong> Customize the theme and enable alternative mode (single active task only).</li>
        </ul>
        <p>
          All data is automatically saved to the backend server. No manual save is required.
        </p>
      </section>

      <section className="info-section" aria-labelledby="media-heading">
        <h2 id="media-heading">Media License & Ownership</h2>
        <p>
          This application uses no external media assets (images, icons, fonts beyond system defaults).
          All visual elements are created using CSS styling. The application code and design are the
          property of the author, Suriaya Quddus.
        </p>
        <p>
          Icons used in the interface (🌙, ☀️) are Unicode emoji characters and are freely available
          as part of the Unicode standard.
        </p>
      </section>

      <section className="info-section" aria-labelledby="ai-disclosure-heading">
        <h2 id="ai-disclosure-heading">AI Use Disclosure</h2>
        <p>
          <strong>AI Tools Used:</strong> This application was developed by Suriaya Quddus with the
          assistance of ChatGPT in some cases, specially how to fetch the database, api endpoint and vite.
        </p>
        <p>
          <strong>How AI Was Used:</strong>
        </p>
        <ul>
          <li>Implementation of features across all phases</li>
          <li>Code refactoring and optimization suggestions</li>
          <li>Debugging and error resolution</li>
          <li>Accessibility and responsive design improvements</li>
        </ul>
        <p>
          <strong>Purpose:</strong> AI tools were used to accelerate development, ensure code quality,
          and implement best practices for React development. All code is reviewed and refined to meet
          project requirements without the help of AI tool.
        </p>
      </section>

      <section className="info-section" aria-labelledby="tech-heading">
        <h2 id="tech-heading">Technology Stack</h2>
        <ul>
          <li><strong>Frontend:</strong> React 18 + Vite 5</li>
          <li><strong>Routing:</strong> React Router 6</li>
          <li><strong>Backend API:</strong> REST API on Node.js/Express</li>
          <li><strong>Database:</strong> SQLite (file-based)</li>
        </ul>
      </section>
    </div>
  )
}

export default Info
