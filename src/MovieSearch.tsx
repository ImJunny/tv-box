import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Delete, Search } from 'lucide-react'
import type { Movie, Shelf } from '../shared/catalog'
import { focusControl } from './navigation'
import type { ReactNode } from 'react'

const keyboard = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

export function MovieSearch({ renderResults }: { renderResults: (shelf: Shelf) => ReactNode }) {
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState<Movie[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef<AbortController>(null)
  const input = useRef<HTMLInputElement>(null)
  const keyPanel = useRef<HTMLDivElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const moveToResults = useRef(false)

  useEffect(() => () => request.current?.abort(), [])
  useLayoutEffect(() => {
    if (!moveToResults.current) return
    moveToResults.current = false
    if (document.activeElement?.closest('.movie-search-form')) {
      focusControl(results.current?.querySelector<HTMLElement>('.movie'))
    }
  }, [matches])

  async function search() {
    const term = query.trim()
    request.current?.abort()
    if (!term) {
      setMatches([])
      setMessage('Enter a movie title to search.')
      setLoading(false)
      return
    }
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setMessage('')
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
      if (!response.ok) throw new Error('Search failed')
      const data = await response.json() as { movies: Movie[]; notice?: string }
      if (controller.signal.aborted) return
      const summary = data.movies.length ? '' : `No movies found for “${term}”.`
      moveToResults.current = Boolean(data.movies.length)
      setMatches(data.movies)
      setMessage([summary, data.notice].filter(Boolean).join(' '))
    } catch {
      if (controller.signal.aborted) return
      setMatches([])
      setMessage('Search is unavailable right now. Try again.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  return (
    <>
      <form className="movie-search-form" role="search" onSubmit={(event) => { event.preventDefault(); void search() }}>
        <div className="search-field" data-nav-row data-enter-first>
          <input data-nav ref={input} type="search" aria-label="Movie title" placeholder="Movie title" value={query}
            maxLength={100} onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'Escape') {
                event.preventDefault()
                if (event.key === 'Escape') {
                  focusControl(document.querySelector<HTMLElement>('[data-current-section]'))
                } else focusControl(keyPanel.current?.querySelector('button'))
              }
            }} />
          <button data-nav type="submit" className="button primary"><Search size={17} /> Find movies</button>
        </div>
        <div className="search-keyboard" ref={keyPanel} aria-label="On-screen keyboard">
          {keyboard.map((row) => <div className="search-keys" data-nav-row key={row}>
            {[...row].map((key) => <button data-nav type="button" key={key}
              onClick={() => setQuery((value) => (value + key).slice(0, 100))}>{key}</button>)}
          </div>)}
          <div className="search-keys" data-nav-row>
            <button data-nav type="button" onClick={() => setQuery((value) => (value + ' ').slice(0, 100))}>Space</button>
            <button data-nav type="button" aria-label="Delete character" onClick={() => setQuery((value) => value.slice(0, -1))}><Delete size={17} /></button>
            <button data-nav type="submit">Search</button>
          </div>
        </div>
      </form>
      <div ref={results} aria-busy={loading}>
        {(loading || message) && <p className="catalog-notice" role="status">{loading ? 'Searching…' : message}</p>}
        {matches.length > 0 && renderResults({ id: 'search', title: 'Search results', movies: matches })}
      </div>
    </>
  )
}
