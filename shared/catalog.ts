export interface Movie {
  id: number
  title: string
  overview: string
  date: string
  rating: number
  genres: number[]
  backdrop: string | null
  poster: string | null
}

export interface Shelf {
  id: string
  title: string
  movies: Movie[]
}

export interface Catalog {
  mode: 'live' | 'preview'
  shelves: Shelf[]
  notice?: string
}

export const genres = [
  [28, 'Action'], [12, 'Adventure'], [16, 'Animation'], [35, 'Comedy'],
  [80, 'Crime'], [99, 'Documentary'], [18, 'Drama'], [10751, 'Family'],
  [14, 'Fantasy'], [36, 'History'], [27, 'Horror'], [10402, 'Music'],
  [9648, 'Mystery'], [10749, 'Romance'], [878, 'Science Fiction'],
  [10770, 'TV Movie'], [53, 'Thriller'], [10752, 'War'], [37, 'Western'],
] as const

export function genreNames(ids: number[]) {
  return ids.map((id) => genres.find(([key]) => key === id)?.[1]).filter(Boolean)
}

export function imageUrl(path: string, size: 'w500' | 'w780' | 'w1280') {
  return `https://image.tmdb.org/t/p/${size}${path}`
}
