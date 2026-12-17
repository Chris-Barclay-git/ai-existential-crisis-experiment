import { Route, Routes } from 'react-router'
import { DebatePage } from './pages/DebatePage/DebatePage'
import { HomePage } from './pages/HomePage/HomePage'
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage'

// The whole site: which page shows at which address.
export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/vaults/:slug" element={<DebatePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
