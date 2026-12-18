import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { reloadOnce } from './chunkReload'

// Vite fires this when a page's files can't be preloaded (usually after a deploy
// replaced them). Reload once to pick up the new files; if that already happened,
// let the error through so the page's error message shows instead.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnce()) event.preventDefault()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
