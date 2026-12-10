
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "";

function buildCatalogSummary(shows = [], state = {}) {
  if (!Array.isArray(shows) || shows.length === 0) {
    return "No shows are currently loaded in the catalog state.";
  }

  const genreCounts = {};

  for (const show of shows) {
    if (Array.isArray(show.genres)) {
      for (const genre of show.genres) {
        genreCounts[genre] = (genreCounts[genre] || 0) + 1;
      }
    }
  }

  const byRating = [...shows]
    .filter(
      (show) =>
        typeof show.rating?.average === "number" ||
        typeof show.rating === "number"
    )
    .sort((a, b) => {
      const ratingA =
        typeof a.rating === "number" ? a.rating : a.rating.average;

      const ratingB =
        typeof b.rating === "number" ? b.rating : b.rating.average;

      return ratingB - ratingA;
    });

  const byNewest = [...shows].sort((a, b) => {
    const yearA =
      Number(String(a.premiered || a.year || "").slice(0, 4)) || 0;

    const yearB =
      Number(String(b.premiered || b.year || "").slice(0, 4)) || 0;

    return yearB - yearA;
  });

  const compactList = shows.slice(0, 80).map((show) => ({
    id: show.id,
    title: show.title || show.name,
    year:
      show.year ||
      String(show.premiered || "").slice(0, 4) ||
      "N/A",
    genres: Array.isArray(show.genres) ? show.genres : [],
    rating:
      typeof show.rating === "number"
        ? show.rating
        : (show.rating?.average ?? "N/A"),
    status: show.status || "N/A",
    language: show.language || "N/A",
  }));

  return JSON.stringify(
    {
      totalLoadedShows: shows.length,
      activeGenreFilter: state.selectedGenre || "All",
      activeSort: state.sortBy || "Default",
      genreCounts,

      topRatedPreview: byRating.slice(0, 5).map((show) => ({
        title: show.title || show.name,
        rating:
          typeof show.rating === "number"
            ? show.rating
            : show.rating.average,
      })),

      newestPreview: byNewest.slice(0, 5).map((show) => ({
        title: show.title || show.name,
        year:
          show.year ||
          String(show.premiered || "").slice(0, 4) ||
          "N/A",
      })),

      shows: compactList,
    },
    null,
    2
  );
}

// MAIN CHAT FUNCTION
export async function askClaudeChat(
  messagesHistory,
  catalogData = {}
) {
  if (!Array.isArray(messagesHistory) || messagesHistory.length === 0) {
    throw new Error("Please enter a message before sending.");
  }

  const catalogSnapshot = buildCatalogSummary(
    catalogData.shows,
    catalogData
  );

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messagesHistory,
      catalogData: Array.isArray(catalogData.shows)
        ? catalogData.shows
        : [],
      catalogSnapshot,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error ||
        `Marquee AI request failed (${response.status}).`
    );
  }

  return data.text || "No response received.";
}

// SINGLE SHOW INFORMATION FUNCTION
export async function askClaudeAboutShow(
  show,
  userQuestion = ""
) {
  if (!show || typeof show !== "object") {
    throw new Error("No show was selected.");
  }

  const response = await fetch(`${API_BASE_URL}/api/show-info`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      show,
      userQuestion,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error ||
        `Show information request failed (${response.status}).`
    );
  }

  return data.text || "No response received.";
}
