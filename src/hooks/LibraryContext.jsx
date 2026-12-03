import { createContext, useContext, useEffect, useState } from "react";
import axios from 'axios';
import { useAuth } from './AuthContext';

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const [library, setLibrary] = useState([]);
  const [isLibraryLoading, setIsLibraryLoading] = useState(true);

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

    // is user isnt signed in, open the modal so they may login/register.
    if (!user) {
      openAuthModal();
      return;
    }

    const existsinBacklog = library.some((item) => item.id === game.id);

    try {
      if (existsinBacklog) {
        // if game exists already in backlog, remove it
        await removeGame(game.id);
      } else {
        // if game does not exist in backlog, add it
        const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/backlog`, {game_id: game.id}, {withCredentials: true});

        setLibrary((prevLibrary) => [...prevLibrary, response.data.item]);
      }
    } catch (error) {
      console.error('Backlog toggle error:', error.response?.data?.message || error.message);
    }
  }


  const updateGameStatus = async (gameId, status) => {
    if (!user || isAuthLoading || isLibraryLoading) return;

    try {
      const response = await axios.patch(`${import.meta.env.VITE_API_URL}/api/backlog/${gameId}`, {status}, {withCredentials: true});

      setLibrary((prevLibrary) => prevLibrary.map((item) => {
        return item.id === gameId ? {...item, status: response.data.item.status} : item
      }));

    } catch (error) {
      console.error('Backlog status update error', error.response?.data?.message || error.message);
    }
  }


  const removeGame = async (gameId) => {
    if (!user || isAuthLoading || isLibraryLoading) return;

    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/backlog/${gameId}`, {withCredentials: true});
      setLibrary((prevLibrary) => prevLibrary.filter((item) => item.id !== gameId));
    } catch (error) {
      console.error('Backlog removal error', error.response?.data?.message || error.message);
    }
  }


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


  const isInBacklogCheck = (id) => library.some((item) => item.id === id);

  
  const value = {
    library,
    toggleBacklog,
    isInBacklogCheck,
    isLibraryLoading,
    updateGameStatus,
    removeGame,
    clearShelf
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