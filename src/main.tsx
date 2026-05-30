import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

window.onerror = (msg, url, line, _col, error) => {
  console.error('[GLOBAL ERROR]:', msg, 'at', url, 'line', line, 'error:', error)
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
