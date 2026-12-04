import { useState, useEffect, useRef } from 'react';
import { useParams } from "react-router-dom";
import { useLibraryContext } from "../../hooks/LibraryContext";
import { Header } from '../../components/Header';
import { ReleaseCountdown } from './ReleaseCountdown';
import leftArrow from '../../assets/left-arrow-svgrepo-com.svg';
import rightArrow from '../../assets/right-arrow-svgrepo-com.svg';
import './GameDetails.css';


export function GameDetails() {
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0); // This is the index of the currently focused media
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { toggleBacklog, isInBacklogCheck, isGamePending } = useLibraryContext();


  const inBacklog = Boolean(game && isInBacklogCheck(game.id));
  const isPending = Boolean(game && isGamePending(game.id));
  
  const { slug } = useParams();


  const scrollRef = useRef(null);
  const activeThumbRef = useRef(null);



  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function fetchGameDetails() {
      try {
        setLoading(true);
        setGame(null);
        setError(null);

        const res =  await fetch(`${import.meta.env.VITE_API_URL}/api/games/${slug}`, {signal: controller.signal});

        if (res.status === 400) {
          setError('Invalid Game URL');
          return
        }

        if (res.status === 404) {
          setError('Game Not Found');
          return
        }

        if (!res.ok) {
          throw new Error(`Error: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        if (!cancelled) {
          setGame(data);
        }
        

      } catch (err) {
        if (err.name === 'AbortError' || cancelled) {
          return;
        }
        
        console.error('Failed to load game:', err);
        setError('Unable to load game details. Please try again.');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (slug) {
      fetchGameDetails();
    }

    return () => {
      cancelled = true;
      controller.abort();
    };

  }, [slug]);


  // useEffect for scrolling the media gallery
  useEffect(() => {
    const el = scrollRef.current;
    if(!el) return;

    const onWheel = (e) => {
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };

    el.addEventListener('wheel', onWheel, {passive: false});

    return () => {
      el.removeEventListener('wheel', onWheel);
    }
  }, [game]);

  // useEffect for shifting the view of the image gallery
  useEffect(() => {
    if (activeThumbRef.current) {
      activeThumbRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest'
      });
    }
  }, [activeMediaIndex]);


  
  // Combine videos and screenshot into a single list
  const mediaItems = game ? [
    ...(game.videos || []).map((vid) => ({
      type: 'video',
      src: vid.embedUrl,
      thumbnail: vid.thumbnail,
      videoId: vid.id,
      id: `vid-${vid.id}`
    })),
    ...(game.screenshots || []).map((shot, idx) => ({
      type: 'image',
      src: shot.full,
      thumbnail: shot.thumb,
      id: `shot-${idx}`
    }))
  ] : [];

  const activeMedia = mediaItems[activeMediaIndex];

  if (loading) return <div>Loading game details...</div>;
  if (error) return <div>{error}</div>
  if (!game) return <div>Game Not Found</div>


  return (
    <>
      <Header />

      <div className="game-details-page">
        
        <ReleaseCountdown timestamp={game.releaseTimestamp}/>

        <header>
          <h1 className="game-title">{game.name}</h1>
        </header>

        {/* Main Showcase Section */}
        <div className="showcase-container">
          <div className="media-gallery">
            <div className="spotlight-frame">
              {mediaItems.length > 0 && (
                <div className='gallery-controls'>
                  <img src={leftArrow} className='arrow-keys' onClick={() => setActiveMediaIndex((prev) => (prev > 0 ? prev - 1 : mediaItems.length - 1))}/>
                  <img src={rightArrow} className='arrow-keys' onClick={() => setActiveMediaIndex((prev) => (prev < mediaItems.length - 1 ? prev + 1 : 0))} />
              </div>
              )}

              {activeMedia?.type === 'video' ? (
                <iframe 
                  src={activeMedia.src}
                  className="spotlight-media"
                  allowFullScreen
                />
              ) : (
                <img
                  src={activeMedia?.src || game.cover?.full}
                  className="spotlight-media spotlight-media-image"
                  onClick={() => {
                    if (mediaItems.length > 0) {
                      setIsFullscreen(true);
                    }
                  }}
                />
              )}
            </div>

            <div className="thumbnail-strip" ref={scrollRef} >
              {/* Videos */}
              {/* RIGHT HERE WE WILL MAP mediaItems array*/}
              {mediaItems.map((item, idx) => {
                const isActive = activeMediaIndex === idx;

                return (
                <button
                  key={item.id}
                  ref={isActive ? activeThumbRef : null}
                  type="button"
                  className={`thumbnail-btn ${item.type === 'video' ? 'video-thumb' : ''} ${activeMediaIndex === idx ? 'active' : ''}`}
                  onClick={() => setActiveMediaIndex(idx)}
                >
                  <img src={item.thumbnail} alt={`Thumbnail ${idx + 1}`}/>
                </button>
              )})}
            </div>
          </div>


          <div className="summary-card">
            {(game.logo || game.artwork) && (
              <div className={`summary-banner ${game.logo ? 'logo-banner' : ''}`}>
                <img
                  src={game.logo || game.artwork}
                  alt={`${game.name} ${game.logo ? 'logo' : 'artwork'}`}
                />
              </div>
            )}

            <p className='summary-description'>
              {game.summary || 'No summary available for this title.'}
            </p>

            <div className='meta-details'>
              <div className='meta-row'>
                {game.rating && (
                <div>
                  <span className="meta-label">IGDB Rating: </span>
                  <span className="meta-value rating-highlight">
                    {game.rating}% ({game.ratingCount} reviews)
                  </span>
                </div>
                )}
              </div>

              <div className='meta-row'>
                <span className='meta-label'>Release Date: </span>
                <span className='meta-value'>{game.releaseDate}</span>
              </div>

              {game.developers.length > 0 && (
                <div className="meta-row">
                  <span className='meta-label'>Developers: </span>
                  <span className='meta-value link-highlight'>{game.developers.join(', ')}</span>
                </div>
              )}

              {game.publishers.length > 0 && (
                <div className='meta-row'>
                  <span className="meta-label">Publishers: </span>
                  <span className="meta-value link-highlight">{game.publishers.join(', ')}</span>
                </div>
              )}

              {game.genres.length > 0 && (
                <div className="tags-section">
                  <span className='tags-title'>Genres of this game</span>
                  <div className='tag-list'>
                    {game.genres.map((genre, idx) => (
                      <span key={idx} className="tag-badge">
                        {genre}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className={inBacklog ? 'in-backlog-button' : 'add-to-backlog-button'}
              onClick={() => toggleBacklog(game)}
              disabled={isPending}
            >
              {isPending
                ? 'Please wait...'
                : inBacklog
                  ? 'Remove From Backlog'
                  : 'Add To Backlog'}
            </button>
          </div>
        </div>
      </div>
      {isFullscreen && (
        <div className='fullscreen-media-container' onClick={() => setIsFullscreen(false)}>
          <button type="button" className='close-button' onClick={() => setIsFullscreen(false)}>x</button>
          <div className='fullscreen-wrapper' onClick={(e) => e.stopPropagation()}>
            {mediaItems.length > 0 && (
              <div className='gallery-controls-fullscreen'>
                <img src={leftArrow} className='arrow-keys-fullscreen' onClick={() => setActiveMediaIndex((prev) => (prev > 0 ? prev - 1 : mediaItems.length - 1))} />
                <img src={rightArrow} className='arrow-keys-fullscreen' onClick={() => setActiveMediaIndex((prev) => (prev < mediaItems.length - 1 ? prev + 1 : 0))} />
              </div>
            )}
            {activeMedia?.type === 'video' ? (
              <iframe src={activeMedia.src} className="fullscreen-video" allowFullScreen/>
            ) : 
              <img src={activeMedia?.src || game.cover?.full} className='fullscreen-image'/>
            }
          </div>
        </div>
      )}
    </>
  )
}