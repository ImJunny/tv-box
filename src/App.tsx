import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, Clapperboard, CornerDownLeft, Film, Info, Move, Play, Star, X } from 'lucide-react'
import { genreNames, imageUrl } from '../shared/catalog'
import type { Catalog, Movie, Shelf } from '../shared/catalog'
import { previewCatalog } from '../shared/preview'
import { focusControl, useCommandNavigation } from './navigation'
import { MoviePlayer } from './MoviePlayer'
import { MovieSearch } from './MovieSearch'

const sections = ['Home', 'Trending', 'New releases', 'Genres', 'Search'] as const
type Section = typeof sections[number]

function Artwork({ movie, hero = false }: { movie: Movie; hero?: boolean }) {
  const [failed, setFailed] = useState(false)
  const path = movie.backdrop || movie.poster
  return (
    <div className={`artwork tone-${movie.id % 5}`} aria-hidden="true">
      {path && !failed && <img alt="" src={imageUrl(path, movie.backdrop ? (hero ? 'w1280' : 'w780') : 'w500')}
        loading={hero ? 'eager' : 'lazy'} onError={() => setFailed(true)} />}
      {(!path || failed) && !hero && <Film size={30} strokeWidth={1.2} />}
    </div>
  )
}

function Metadata({ movie }: { movie: Movie }) {
  const tags = [movie.date.slice(0, 4), ...genreNames(movie.genres).slice(0, 2)].filter(Boolean)
  return (
    <div className="metadata">
      {tags.map((tag) => <span key={tag}>{tag}</span>)}
      {movie.rating > 0 && <span className="rating"><Star size={14} fill="currentColor" /> {movie.rating.toFixed(1)}</span>}
    </div>
  )
}

function Rail({ shelf, onSelect }: { shelf: Shelf; onSelect: (movie: Movie, trigger: HTMLElement) => void }) {
  return (
    <section className="shelf" aria-labelledby={`shelf-${shelf.id}`}>
      <h2 className="shelf-heading" id={`shelf-${shelf.id}`}>{shelf.title}</h2>
      <div className="rail" data-nav-row data-paged-rail>
        {shelf.movies.map((movie) => <button key={movie.id} type="button" className="movie" data-nav
          onClick={(event) => onSelect(movie, event.currentTarget)}>
          <div className="movie-image"><Artwork key={movie.id} movie={movie} /></div>
          <span className="movie-title">{movie.title}</span>
          <span className="movie-year">{movie.date.slice(0, 4)}</span>
        </button>)}
      </div>
    </section>
  )
}

function MovieDialog({ movie, onClose, onPlay }: { movie: Movie; onClose: () => void; onPlay: (trigger: HTMLElement) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const playButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    focusControl(playButton.current)
    return () => element.close()
  }, [])
  return (
    <dialog ref={dialog} className="movie-dialog" aria-labelledby="detail-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}>
      <div className="dialog-cover"><Artwork movie={movie} hero /></div>
      <div className="dialog-close" data-nav-row>
        <button type="button" data-nav className="button secondary" onClick={onClose} aria-label="Close details"><X size={18} /></button>
      </div>
      <div className="dialog-content">
        <h2 id="detail-title">{movie.title}</h2>
        <Metadata movie={movie} />
        <p>{movie.overview || 'A synopsis is unavailable for this movie.'}</p>
        <div className="flex flex-wrap gap-3" data-nav-row>
          <button type="button" data-nav ref={playButton} className="button primary" onClick={(event) => onPlay(event.currentTarget)}>
            <Play size={18} /> Play sample
          </button>
          <a data-nav className="button secondary" href={`https://www.themoviedb.org/movie/${movie.id}/watch`}
            target="_blank" rel="noreferrer">Where to watch <ArrowUpRight size={20} /></a>
        </div>
      </div>
    </dialog>
  )
}

export function App() {
  const [catalog, setCatalog] = useState(previewCatalog)
  const [loading, setLoading] = useState(true)
  const [section, setSection] = useState<Section>('Home')
  const [genre, setGenre] = useState<string | null>(null)
  const [selected, setSelected] = useState<Movie | null>(null)
  const [playerOpen, setPlayerOpen] = useState(false)
  const [featuredIndex, setFeaturedIndex] = useState(0)
  const returnTo = useRef<HTMLElement>(null)
  const playTrigger = useRef<HTMLElement>(null)
  const home = useRef<HTMLButtonElement>(null)
  const main = useRef<HTMLElement>(null)

  useLayoutEffect(() => { home.current?.focus({ preventScroll: true }) }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/catalog', { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error('Catalog request failed')
      setCatalog(await response.json() as Catalog)
    }).catch(() => {
      if (!controller.signal.aborted) {
        setCatalog({ ...previewCatalog, notice: 'The catalog server is unavailable. Showing the sample catalog.' })
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [])

  const switchSection = useCallback((next: Section) => {
    setSection(next)
    setGenre(null)
    window.scrollTo(0, 0)
  }, [])

  const closeDetails = useCallback(() => setSelected(null), [])
  const closePlayer = useCallback(() => setPlayerOpen(false), [])
  useLayoutEffect(() => {
    if (playerOpen || !playTrigger.current) return
    focusControl(playTrigger.current)
    playTrigger.current = null
  }, [playerOpen])

  useLayoutEffect(() => {
    if (selected || !returnTo.current) return
    focusControl(returnTo.current.isConnected ? returnTo.current : home.current)
    returnTo.current = null
  }, [selected])

  const back = useCallback(() => {
    if (playerOpen) closePlayer()
    else if (selected) closeDetails()
    else if (section === 'Genres' && genre) {
      setGenre(null)
      document.querySelector<HTMLElement>('[data-current-section]')?.focus()
      window.scrollTo(0, 0)
    } else {
      switchSection('Home')
      focusControl(home.current)
    }
  }, [playerOpen, selected, section, genre, closePlayer, closeDetails, switchSection])
  useCommandNavigation(back)

  function openDetails(movie: Movie, trigger: HTMLElement) {
    returnTo.current = trigger
    setSelected(movie)
  }

  const trending = catalog.shelves.find((shelf) => shelf.id === 'trending')
  const newReleases = catalog.shelves.find((shelf) => shelf.id === 'new')
  const genreShelves = catalog.shelves.filter((shelf) => /^\d+$/.test(shelf.id))
  const activeGenre = genreShelves.find((shelf) => shelf.id === genre)
  const candidates = (trending ?? newReleases ?? catalog.shelves[0])?.movies ?? []
  const features = [...candidates.filter((movie) => movie.backdrop), ...candidates.filter((movie) => !movie.backdrop)].slice(0, 4)
  const featurePage = featuredIndex % (features.length || 1)
  const feature = features[featurePage]
  const shelves = section === 'Search' ? [] : section === 'Home' ? catalog.shelves : section === 'Genres'
    ? (activeGenre ? [activeGenre] : genreShelves)
    : (section === 'Trending' ? [trending] : [newReleases]).filter((shelf): shelf is Shelf => Boolean(shelf))

  return (
    <>
      <header className="top-bar">
        <div className="top-content">
          <div className="wordmark"><span><Clapperboard size={21} strokeWidth={2.5} /></span>FRAME</div>
          <nav className="main-nav" aria-label="Movie sections" data-nav-row>
            {sections.map((item) => <button type="button" key={item} data-nav
              ref={item === 'Home' ? home : undefined} data-current-section={section === item ? '' : undefined}
              aria-current={section === item ? 'page' : undefined} onClick={() => switchSection(item)}>{item}</button>)}
          </nav>
          <span className="catalog-mode" role="status"><i />{loading ? 'Loading catalog' : catalog.mode === 'preview' ? 'Sample catalog' : 'TMDB catalog'}</span>
        </div>
      </header>

      <main ref={main}>
        {section === 'Home' && feature && <section className="hero" aria-labelledby="featured-title" data-paused={selected ? '' : undefined}>
          <div className="hero-cover"><Artwork key={feature.id} movie={feature} hero /></div>
          <div className="hero-inner">
            <div className="feature-copy">
              <div className="featured-label"><span />Featured film</div>
              <h1 id="featured-title">{feature.title}</h1>
              <Metadata movie={feature} />
              <p>{feature.overview}</p>
              <div className="hero-actions flex flex-wrap gap-3" data-nav-row data-enter-first>
                <button type="button" data-nav className="button primary"
                  onClick={(event) => openDetails(feature, event.currentTarget)}><Info size={20} /> Movie details</button>
                <button type="button" data-nav className="button secondary"
                  onClick={() => focusControl(main.current?.querySelector<HTMLElement>('.rail [data-nav]'))}>Browse movies</button>
              </div>
            </div>
            {features.length > 1 && <div className="feature-progress">
              <span className="feature-count" aria-label={`Featured movie ${featurePage + 1} of ${features.length}`}>
                {featurePage + 1} / {features.length}
              </span>
              <div className="feature-progress-track" aria-hidden="true">
                <span key={feature.id} onAnimationEnd={() => setFeaturedIndex((index) => (index + 1) % features.length)} />
              </div>
            </div>}
          </div>
        </section>}

        <div className={`catalog ${section !== 'Home' ? 'section-page' : ''}`}>
          {section !== 'Home' && <h1 className="page-title">{section}</h1>}
          {section === 'Search' && <MovieSearch renderResults={(shelf) => <Rail shelf={shelf} onSelect={openDetails} />} />}
          {catalog.notice && <p className="catalog-notice" role="status">{catalog.notice}</p>}
          {section === 'Genres' && <div className="genre-options flex gap-2" aria-label="Filter by genre" data-nav-row>
            <button type="button" data-nav aria-pressed={!activeGenre} onClick={() => setGenre(null)}>All genres</button>
            {genreShelves.map((shelf) => <button type="button" key={shelf.id} data-nav aria-pressed={activeGenre?.id === shelf.id}
              onClick={() => setGenre(shelf.id)}>{shelf.title}</button>)}
          </div>}
          {shelves.map((shelf) => <Rail key={shelf.id} shelf={shelf} onSelect={openDetails} />)}
          {section !== 'Search' && !shelves.length && <p className="empty-state">No films are available in this section right now.</p>}
          <footer className="credits" data-nav-row>
            <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" data-nav>
              <img alt="TMDB" width="86" src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" />
            </a>
            <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
          </footer>
        </div>
      </main>

      <aside className="control-bar" aria-label="Keyboard shortcuts">
        <div><kbd><Move size={14} aria-label="Arrow keys" /></kbd> Navigate</div>
        <div><kbd><CornerDownLeft size={14} aria-label="Enter" /></kbd><kbd>Space</kbd> Select</div>
        <div><kbd>Backspace</kbd> Back</div>
      </aside>
      {selected && <MovieDialog movie={selected} onClose={closeDetails} onPlay={(trigger) => {
        playTrigger.current = trigger
        setPlayerOpen(true)
      }} />}
      {selected && playerOpen && <MoviePlayer streamUrl="/assets/sample-hls/index.m3u8"
        fallback={{ source: '/assets/frame-sample.webm', captions: '/assets/frame-sample.en.vtt' }} onClose={closePlayer} />}
    </>
  )
}
