import { createContext, useContext, useEffect, useState, useRef } from "react";
import axios from 'axios';
import { useAuth } from './AuthContext';

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const { user } = useAuth();

  return (
    <LibraryProviderContent key={user?.user_id ?? 'guest'}>
      {children}
    </LibraryProviderContent> 
  )
}

function LibraryProviderContent({ children }) {
  const [library, setLibrary] = useState([]);
  const [isLibraryLoading, setIsLibraryLoading] = useState(true);
  const pendingGameIdsRef = useRef(new Set());
  const [pendingGameIds, setPendingGameIds] = useState(new Set());

  const { user, isAuthLoading, openAuthModal } = useAuth();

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
          setLibrary(response.data.items);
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


  const toggleBacklog = async (game) => {
    if (isAuthLoading || isLibraryLoading) return;

    if (!user) {
      openAuthModal();
      return;
    }

    const existsInBacklog = library.some((item) => item.id === game.id);

    if (existsInBacklog) {
      await removeGame(game.id);
      return;
    }

    if (!startGameRequest(game.id)) return;

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/backlog`,
        { game_id: game.id },
        { withCredentials: true },
      );

      setLibrary((prevLibrary) => [...prevLibrary, response.data.item]);
    } catch (error) {
      console.error(
        "Backlog toggle error:",
        error.response?.data?.message || error.message,
      );
    } finally {
      finishGameRequest(game.id);
    }
  };


  const updateGameStatus = async (gameId, status) => {
    if (!user || isAuthLoading || isLibraryLoading) return;

    if (!startGameRequest(gameId)) return;

    try {
      const response = await axios.patch(
        `${import.meta.env.VITE_API_URL}/api/backlog/${gameId}`,
        { status },
        { withCredentials: true },
      );

      setLibrary((prevLibrary) =>
        prevLibrary.map((item) =>
          item.id === gameId
            ? { ...item, status: response.data.item.status }
            : item,
        ),
      );
    } catch (error) {
      console.error(
        "Backlog status update error:",
        error.response?.data?.message || error.message,
      );
    } finally {
      finishGameRequest(gameId);
    }
  };


  const removeGame = async (gameId) => {
    if (!user || isAuthLoading || isLibraryLoading) return;

    if (!startGameRequest(gameId)) return;

    try {
      await axios.delete(
        `${import.meta.env.VITE_API_URL}/api/backlog/${gameId}`,
        { withCredentials: true },
      );

      setLibrary((prevLibrary) =>
        prevLibrary.filter((item) => item.id !== gameId),
      );
    } catch (error) {
      console.error(
        "Backlog removal error:",
        error.response?.data?.message || error.message,
      );
    } finally {
      finishGameRequest(gameId);
    }
  };


  const clearShelf = async (status) => {
    if (!user || isAuthLoading || isLibraryLoading) return;

    const encodedStatus = encodeURIComponent(status);

    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/backlog/shelf/${encodedStatus}`, {withCredentials: true});
      setLibrary((prevLibrary) => prevLibrary.filter((item) => item.status !== status));
    } catch (error) {
      console.error('Backlog shelf removal error', error.response?.data?.message || error.message);
    }
  }

  const isGamePending = (gameId) => {
    return pendingGameIds.has(gameId);
  }

  const startGameRequest = (gameId) => {
    if (pendingGameIdsRef.current.has(gameId)) {
      return false;
    }

    pendingGameIdsRef.current.add(gameId);
    setPendingGameIds(new Set(pendingGameIdsRef.current));

    return true;
  }

  const finishGameRequest = (gameId) => {
    pendingGameIdsRef.current.delete(gameId);
    setPendingGameIds(new Set(pendingGameIdsRef.current));
  }


  const isInBacklogCheck = (id) => library.some((item) => item.id === id);

  
  const value = {
    library,
    toggleBacklog,
    isInBacklogCheck,
    isLibraryLoading,
    updateGameStatus,
    removeGame,
    clearShelf,
    isGamePending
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