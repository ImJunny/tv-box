import { Hono } from 'hono'
import { serveStatic } from 'hono/bun'
import { genres } from '../shared/catalog'
import type { Catalog, Movie, Shelf } from '../shared/catalog'
import { previewCatalog } from '../shared/preview'

interface TmdbMovie {
  id: number
  title: string
  overview: string
  release_date?: string
  vote_average: number
  genre_ids: number[]
  backdrop_path: string | null
  poster_path: string | null
  adult: boolean
}

const token = Bun.env.TMDB_READ_TOKEN?.trim()
const region = Bun.env.TMDB_REGION?.trim().toUpperCase() || 'US'
const app = new Hono()
let cache: { catalog: Catalog; expiresAt: number } | undefined
let pending: Promise<Catalog> | undefined

async function tmdbShelf(id: string, title: string, path: string, params: Record<string, string> = {}): Promise<Shelf> {
  const query = new URLSearchParams({ language: 'en-US', ...params })
  const response = await fetch(`https://api.themoviedb.org/3/${path}?${query}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error(`TMDB HTTP ${response.status}`)
  const data = await response.json() as { results: TmdbMovie[] }
  const movies: Movie[] = data.results.filter((movie) => !movie.adult).map((movie) => ({
    id: movie.id,
    title: movie.title,
    overview: movie.overview,
    date: movie.release_date ?? '',
    rating: movie.vote_average,
    genres: movie.genre_ids,
    backdrop: movie.backdrop_path,
    poster: movie.poster_path,
  }))
  return { id, title, movies }
}

async function loadCatalog(): Promise<Catalog> {
  const results = await Promise.allSettled([
    tmdbShelf('trending', 'Trending this week', 'trending/movie/week'),
    tmdbShelf('new', 'New releases', 'movie/now_playing', { region }),
    ...genres.map(([id, title]) => tmdbShelf(String(id), title, 'discover/movie', {
      with_genres: String(id), sort_by: 'popularity.desc', include_adult: 'false',
      'primary_release_date.lte': new Date().toISOString().slice(0, 10),
    })),
  ])
  const shelves = results.flatMap((result) =>
    result.status === 'fulfilled' && result.value.movies.length ? [result.value] : [])
  if (!shelves.length) {
    const failure = results.find((result) => result.status === 'rejected')
    const unauthorized = failure?.status === 'rejected' && /HTTP (401|403)/.test(String(failure.reason))
    return {
      ...previewCatalog,
      notice: unauthorized ? 'TMDB rejected the configured token. Showing the sample catalog.' :
        'TMDB is currently unavailable. Showing the sample catalog.',
    }
  }
  const partial = results.some((result) => result.status === 'rejected')
  const catalog: Catalog = { mode: 'live', shelves, notice: partial ? 'Some TMDB categories are unavailable.' : undefined }
  cache = { catalog, expiresAt: Date.now() + (partial ? 30_000 : 300_000) }
  return catalog
}

app.get('/api/catalog', async (context) => {
  if (!token) return context.json(previewCatalog)
  if (cache && cache.expiresAt > Date.now()) return context.json(cache.catalog)
  pending ??= loadCatalog().finally(() => { pending = undefined })
  return context.json(await pending)
})

app.get('/api/search', async (context) => {
  const query = context.req.query('q')?.trim() ?? ''
  if (query.length > 100) return context.json({ error: 'Use 100 characters or fewer.' }, 400)
  if (!query) return context.json({ movies: [] })
  if (token) {
    try {
      const { movies } = await tmdbShelf('search', 'Results', 'search/movie', { query, include_adult: 'false' })
      return context.json({ movies })
    } catch {
      return context.json({
        movies: searchPreview(query),
        notice: 'TMDB search is unavailable. Showing matches from the sample catalog.',
      })
    }
  }
  return context.json({ movies: searchPreview(query), notice: 'Searching the sample catalog.' })
})

function searchPreview(query: string) {
  const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const words = normalize(query).split(' ').filter(Boolean)
  const movies = new Map(previewCatalog.shelves.flatMap(({ movies }) => movies.map((movie) => [movie.id, movie] as const)))
  return words.length ? [...movies.values()].filter((movie) => {
    const title = normalize(movie.title)
    return words.every((word) => title.includes(word))
  }) : []
}

app.get('/api/*', (context) => context.json({ error: 'Unknown endpoint' }, 404))
app.get('/assets/frame-sample.webm', async (context) => {
  const file = Bun.file('./dist/assets/frame-sample.webm')
  if (!await file.exists()) return context.notFound()
  const headers = { 'Content-Type': 'video/webm', 'Accept-Ranges': 'bytes' }
  const range = context.req.header('Range')?.match(/^bytes=(\d*)-(\d*)$/)
  if (!range || (!range[1] && !range[2])) return new Response(file, { headers })

  const start = range[1] ? Number(range[1]) : Math.max(0, file.size - Number(range[2]))
  const end = range[1] && range[2] ? Math.min(Number(range[2]), file.size - 1) : file.size - 1
  if (start >= file.size || end < start) {
    return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${file.size}` } })
  }
  return new Response(file.slice(start, end + 1), {
    status: 206,
    headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${file.size}` },
  })
})
app.use('/assets/*', serveStatic({
  root: './dist',
  mimes: {
    m3u8: 'application/vnd.apple.mpegurl',
    m4s: 'video/iso.segment',
    vtt: 'text/vtt; charset=utf-8',
  },
}))
app.get('/', serveStatic({ path: './dist/index.html' }))

if (import.meta.main) {
  const server = Bun.serve({ hostname: '127.0.0.1', port: 3000, fetch: app.fetch })
  console.log(`Frame server at ${server.url}`)
}

export { app }
