import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'

// Starts the React app inside the page's #root element.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
