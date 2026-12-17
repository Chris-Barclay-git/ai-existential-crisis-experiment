import { Route, Routes } from 'react-router'
import { Disclaimer } from './components/Disclaimer/Disclaimer'
import { NavBar } from './components/NavBar/NavBar'
import { AboutPage } from './pages/AboutPage/AboutPage'
import { DebatePage } from './pages/DebatePage/DebatePage'
import { HomePage } from './pages/HomePage/HomePage'
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage'

// The whole site: the nav bar and footer on every page, and which page shows at which
// address. Vaults, experiments and questions share the debate page.
export function App() {
  return (
    <>
      <NavBar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/vaults/:slug" element={<DebatePage />} />
        <Route path="/experiments/:slug" element={<DebatePage />} />
        <Route path="/questions/:slug" element={<DebatePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Disclaimer />
    </>
  )
}
