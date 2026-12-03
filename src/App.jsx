import { Routes, Route } from 'react-router-dom';
import { HomePage } from './pages/home/HomePage';
import { GameDetails } from './pages/game details page/GameDetails';
import { EventsPage } from './pages/Events/EventsPage'
import { Library } from './pages/Library Page/Library';
import { AuthProvider } from './hooks/AuthContext';
import { LibraryProvider } from './hooks/LibraryContext';
import { ProtectedRoute } from './components/Auth/ProtectedRoute';


function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="games/:slug" element={<GameDetails />} />
          <Route path="/events" element={<EventsPage />}/>
          <Route path="/library" element={<ProtectedRoute> <Library /> </ProtectedRoute>}/>
        </Routes>
      </LibraryProvider>
    </AuthProvider>
  )
}

export default App