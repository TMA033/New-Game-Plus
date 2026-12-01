import { createContext, useContext, useEffect, useState } from "react";
import axios from 'axios';
import { useAuth } from './AuthContext';

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const [library, setLibrary] = useState([]);
  const [isLibraryLoading, setIsLibraryLoading] = useState(true);

  const { user, isAuthLoading } = useAuth();

  useEffect(() => {
    if (isAuthLoading) return;

    if (!user) {
      setLibrary([]);
      setIsLibraryLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchLibrary() {
      setIsLibraryLoading(true);

      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/backlog`, { withCredentials: true });

        if (!cancelled) {
          console.log(response.data.items);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Library fetch error:', error);
        }
      } finally {
        if (!cancelled) {
          setIsLibraryLoading(false);
        }
      }
    }

    setLibrary([]);
    fetchLibrary();

    return () => {
      cancelled = true;
    };
  }, [user, isAuthLoading]);

  const toggleBacklog = (game) => {
    setLibrary((prev) => {
      const exists = prev.some((item) => item.id === game.id);

      if (exists) {
        return prev.filter((item) => item.id !== game.id);
      }

      return [
        ...prev,
        {
          id: game.id,
          title: game.name || game.title,
          slug: game.slug,
          score: game.rating ? Math.round(game.rating) : "N/A",
          genres: game.genres,
          image: game.cover?.full || game.coverUrl || game.image,
          release: game.releaseDate || game.release || "TBA",
          status: "Want to Play",
          addedAt: Date.now(),
        },
      ];
    });
  };

  const isInBacklogCheck = (id) =>
    library.some((item) => item.id === id);

  const value = {
    library,
    setLibrary,
    toggleBacklog,
    isInBacklogCheck,
    isLibraryLoading,
  };

  return (
    <LibraryContext.Provider value={value}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibraryContext() {
  const context = useContext(LibraryContext);

  if (context === null) {
    throw new Error(
      "useLibraryContext must be used within a LibraryProvider"
    );
  }

  return context;
}