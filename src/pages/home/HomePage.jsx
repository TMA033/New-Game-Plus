import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Header } from "../../components/Header";
import { GameGrid } from './GameGrid';
import './HomePage.css';


export function HomePage() {
  const [games, setGames] = useState([]);
  const [searchParams] = useSearchParams();
  const search = searchParams.get('search');


  useEffect(() => {
    async function fetchGames() {
      try {
        const endpoint = search
          ? `${import.meta.env.VITE_API_URL}/api/games/search?q=${encodeURIComponent(search)}`
          : `${import.meta.env.VITE_API_URL}/api/games/popular`;

        const response = await fetch(endpoint);

        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`);
        }

        const data = await response.json();

        setGames(data);
      } catch (error) {
        console.error('Error fetching games:', error);
      }
    }

    fetchGames();
  }, [search]);

  return (
    <>
      <Header />

      
      <div className="homepage-container">
        <div className="sidebar"></div>

        <div className="main-content">
          <div className="content-header">
            <h1>{search ? `(${games.length}) Results for "${search}"` : 'Popular Games'}</h1>

            {/*
            <div className="filter-bar">
              <div className="filters">
                <div className="dropdown">
                  Order by: <strong>Popularity</strong>
                </div>
                <div className="dropdown">Platforms</div>
              </div>
            </div>
            */}
          </div>

          <GameGrid games={games}/>
        </div>
      </div>
    </>
  );
}
