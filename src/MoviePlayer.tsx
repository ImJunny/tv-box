import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type Hls from 'hls.js'
import { ArrowLeft, Captions, Gauge, Pause, Play, RotateCcw, RotateCw } from 'lucide-react'
import { focusControl } from './navigation'

const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2]

function timestamp(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

interface PlayerProps {
  streamUrl: string
  fallback: { source: string; captions?: string }
  onClose: () => void
}

export function MoviePlayer({ streamUrl, fallback, onClose }: PlayerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const track = useRef<HTMLTrackElement>(null)
  const playbackButton = useRef<HTMLButtonElement>(null)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [captionsOn, setCaptionsOn] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [usingFallback, setUsingFallback] = useState(false)
  const captions = usingFallback ? fallback.captions : undefined
  const useOfflineClip = useCallback(() => {
    setError('')
    setReady(false)
    setPlaying(false)
    setTime(0)
    setDuration(0)
    setUsingFallback(true)
  }, [])

  useEffect(() => {
    if (usingFallback) return
    const element = video.current!
    let hls: Hls | undefined
    let cancelled = false
    const handleStreamFailure = () => {
      if (!cancelled) useOfflineClip()
    }
    const timeout = window.setTimeout(handleStreamFailure, 8_000)
    const clearStartupTimeout = () => window.clearTimeout(timeout)
    element.addEventListener('canplay', clearStartupTimeout, { once: true })
    element.addEventListener('error', handleStreamFailure)

    void import('hls.js').then(({ default: HlsPlayer }) => {
      if (cancelled) return
      if (HlsPlayer.isSupported()) {
        hls = new HlsPlayer({ enableWorker: false })
        hls.on(HlsPlayer.Events.ERROR, (_, data) => {
          if (data.fatal) handleStreamFailure()
        })
        hls.loadSource(streamUrl)
        hls.attachMedia(element)
      } else if (element.canPlayType('application/vnd.apple.mpegurl')) {
        element.src = streamUrl
      } else handleStreamFailure()
    }).catch(handleStreamFailure)

    return () => {
      cancelled = true
      clearStartupTimeout()
      element.removeEventListener('canplay', clearStartupTimeout)
      element.removeEventListener('error', handleStreamFailure)
      hls?.destroy()
      element.removeAttribute('src')
      element.load()
    }
  }, [streamUrl, usingFallback, useOfflineClip])

  useEffect(() => {
    if (!usingFallback) return
    const element = video.current!
    element.src = fallback.source
    return () => {
      element.removeAttribute('src')
      element.load()
    }
  }, [usingFallback, fallback.source])

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    focusControl(playbackButton.current)
    return () => element.close()
  }, [])

  function togglePlayback() {
    const element = video.current!
    if (!ready) return
    if (element.paused) {
      const source = element.currentSrc
      void element.play().catch((failure: unknown) => {
        if (!element.isConnected || element.currentSrc !== source) return
        if (failure instanceof DOMException && failure.name === 'AbortError') return
        if (failure instanceof DOMException && failure.name === 'NotAllowedError') {
          setError('Press Play to start playback.')
        } else if (!usingFallback) {
          useOfflineClip()
        } else setError('The offline sample could not start.')
      })
    } else element.pause()
  }

  function seek(delta: number) {
    const element = video.current!
    if (Number.isFinite(element.duration)) {
      element.currentTime = Math.max(0, Math.min(element.duration, element.currentTime + delta))
    }
  }

  return (
    <dialog ref={dialog} className="movie-player" aria-labelledby="player-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}>
      <video ref={video} autoPlay playsInline muted
        onCanPlay={() => setReady(true)}
        onPlay={() => { setPlaying(true); setError('') }} onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)} onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onDurationChange={(event) => {
          const value = event.currentTarget.duration
          setDuration(Number.isFinite(value) ? value : 0)
        }}
        onError={() => { if (usingFallback) setError('The offline sample could not be loaded.') }}>
        {captions && <track ref={track} kind="captions" src={captions} srcLang="en" label="English" />}
      </video>
      <div className="player-header" data-nav-row>
        <button data-nav type="button" className="button secondary" onClick={onClose}><ArrowLeft size={18} /> Back</button>
        <div>
          <p className="player-label">
            {usingFallback ? 'WebM fallback (.webm)' : 'HLS stream (.m3u8)'}
          </p>
          <h2 id="player-title">Afterglow</h2>
          <p className="player-source" title={usingFallback ? fallback.source : streamUrl}>
            {usingFallback ? fallback.source : streamUrl}
          </p>
        </div>
      </div>
      <div className="player-controls">
        {error ? <p role="alert">{error}</p> : !ready && <p role="status">{usingFallback ? 'Loading offline sample…' : 'Loading HLS sample…'}</p>}
        <div className="player-timeline">
          <span>{timestamp(time)}</span>
          <progress aria-label="Playback progress" max={duration || 1} value={time} />
          <span>{timestamp(duration)}</span>
        </div>
        <div className="player-transport" data-nav-row role="group" aria-label="Playback controls">
          <button data-nav type="button" className="player-skip" onClick={() => seek(-10)} aria-label="Back 10 seconds">
            <RotateCcw size={26} aria-hidden="true" /> <span>10s</span>
          </button>
          <button data-nav type="button" className="player-play" ref={playbackButton}
            aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlayback}>
            {playing ? <Pause size={32} aria-hidden="true" /> : <Play size={32} aria-hidden="true" />}
          </button>
          <button data-nav type="button" className="player-skip" onClick={() => seek(10)} aria-label="Forward 10 seconds">
            <RotateCw size={26} aria-hidden="true" /> <span>10s</span>
          </button>
        </div>
        <div className="player-buttons" data-nav-row role="group" aria-label="Playback settings">
          <button data-nav type="button" className="button secondary" aria-label={`Playback speed ${speed} times`}
            onClick={() => {
              const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length]
              video.current!.defaultPlaybackRate = next
              video.current!.playbackRate = next
              setSpeed(next)
            }}><Gauge size={18} /> {speed}×</button>
          {captions && <button data-nav type="button" className="button secondary" aria-label="English captions" aria-pressed={captionsOn}
            onClick={() => {
              if (!track.current) return
              track.current.track.mode = captionsOn ? 'disabled' : 'showing'
              setCaptionsOn(!captionsOn)
            }}><Captions size={18} /> CC</button>}
          {!usingFallback && <button data-nav type="button" className="button secondary" onClick={() => {
            focusControl(playbackButton.current)
            useOfflineClip()
          }}>Play WebM sample</button>}
        </div>
      </div>
    </dialog>
  )
}
