import { Routes, Route } from 'react-router-dom';
import { Register } from './pages/Auth/Register';
import { HomePage } from './pages/home/HomePage';
import { GameDetails } from './pages/game details page/GameDetails';
import { EventsPage } from './pages/Events/EventsPage'
import { Library } from './pages/Library Page/Library';
import { AuthProvider } from './hooks/AuthContext';
import { LibraryProvider } from './hooks/LibraryContext';


function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<Register />}></Route>
          <Route path="games/:slug" element={<GameDetails />} />
          <Route path="/events" element={<EventsPage />}/>
          <Route path="/library" element={<Library />}/>
        </Routes>
      </LibraryProvider>
    </AuthProvider>
  )
}

export default App