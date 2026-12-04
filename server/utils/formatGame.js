

function getIgdbUrl(imageId, size = 'cover_big') {
  return imageId
    ? `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg`
    : null;
}


export function formatGameSummary(rawGame) {
  const releaseTimestamp = rawGame.first_release_date
    ? rawGame.first_release_date * 1000
    : null;

  const releaseDate = releaseTimestamp
    ? new Date(releaseTimestamp).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'TBA';

  return {
    id: rawGame.id,
    title: rawGame.name,
    slug: rawGame.slug,
    score: rawGame.rating != null ? Math.round(rawGame.rating) : 'N/A',
    genres: (rawGame.genres || []).map((genre) => genre.name),
    image: getIgdbUrl(rawGame.cover?.image_id),
    release: releaseDate,
    releaseTimestamp,
  };
}




export function formatGameDetails(rawGame, logos = []) {
  const getIgdbUrl = (imageId, size = '1080p') =>
    imageId ? `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg` : null;

  const selectedLogo =
    logos.find((logo) => logo.alpha_channel && logo.image_id) ||
    logos.find((logo) => logo.image_id);

  return {
    id: rawGame.id,
    slug: rawGame.slug,
    name: rawGame.name,
    summary: rawGame.summary || '',
    storyline: rawGame.storyline || '',
    rating: rawGame.rating ? Math.round(rawGame.rating) : null,
    ratingCount: rawGame.rating_count || 0,
    releaseDate: rawGame.first_release_date
      ? new Date(rawGame.first_release_date * 1000).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'TBA',
    releaseTimestamp: rawGame.first_release_date ? rawGame.first_release_date * 1000 : null,
    cover: {
      thumbnail: getIgdbUrl(rawGame.cover?.image_id, 'cover_big'),
      full: getIgdbUrl(rawGame.cover?.image_id, '1080p'),
    },
    screenshots: (rawGame.screenshots || []).map((s) => ({
      thumb: getIgdbUrl(s.image_id, 'thumb'),
      full: getIgdbUrl(s.image_id, '1080p'),
    })),
    videos: (rawGame.videos || []).map((v) => ({
      id: v.video_id,
      embedUrl: `https://www.youtube.com/embed/${v.video_id}`,
      thumbnail: `https://img.youtube.com/vi/${v.video_id}/mqdefault.jpg`,
    })),
    genres: (rawGame.genres || []).map((g) => g.name),
    platforms: (rawGame.platforms || []).map((p) => p.abbreviation || p.name),
    developers: (rawGame.involved_companies || [])
      .filter((c) => c.developer)
      .map((c) => c.company?.name)
      .filter(Boolean),
    publishers: (rawGame.involved_companies || [])
      .filter((c) => c.publisher)
      .map((c) => c.company?.name)
      .filter(Boolean),
    similarGames: (rawGame.similar_games || []).map((sim) => ({
      name: sim.name,
      slug: sim.slug,
      cover: sim.cover?.url ? `https:${sim.cover.url}` : null,
    })),
    logo: selectedLogo
      ? `https://images.igdb.com/igdb/image/upload/t_original/${selectedLogo.image_id}.png`
      : null,
    artwork: getIgdbUrl(rawGame.artworks?.[0]?.image_id, '1080p'),
  };
}


export function formatBacklogItem(item) {
  const releaseTimestamp = item.release_timestamp != null
    ? Number(item.release_timestamp)
    : null;

  const releaseDate = releaseTimestamp != null
    ? new Date(releaseTimestamp).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'TBA';

  return {
    id: Number(item.game_id),
    title: item.title,
    slug: item.slug,
    score: item.rating ?? 'N/A',
    image: item.image,
    genres: item.genres,
    release: releaseDate,
    releaseTimestamp,
    status: item.status,
    addedAt: new Date(item.added_at).getTime(),
  };
}