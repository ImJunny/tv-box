import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Captions, Gauge, Pause, Play, RotateCcw, RotateCw } from 'lucide-react'
import { focusControl } from './navigation'

const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2]

function timestamp(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

interface PlayerProps {
  movieTitle: string
  source: string
  captions?: string
  onClose: () => void
}

export function MoviePlayer({ movieTitle, source, captions, onClose }: PlayerProps) {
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

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    focusControl(playbackButton.current)
    return () => element.close()
  }, [])

  function togglePlayback() {
    const element = video.current!
    if (element.paused) {
      void element.play().catch(() => setError('The video could not start.'))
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
      <video ref={video} src={source} autoPlay playsInline
        onPlay={() => { setPlaying(true); setError('') }} onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)} onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onDurationChange={(event) => {
          const value = event.currentTarget.duration
          setDuration(Number.isFinite(value) ? value : 0)
        }}
        onError={() => setError('The sample video could not be loaded.')}>
        {captions && <track ref={track} kind="captions" src={captions} srcLang="en" label="English" />}
      </video>
      <div className="player-header" data-nav-row>
        <button data-nav type="button" className="button secondary" onClick={onClose}><ArrowLeft size={18} /> Back</button>
        <div><p className="player-label">Sample playback</p><h2 id="player-title">{movieTitle}</h2></div>
      </div>
      <div className="player-controls">
        {error && <p role="alert">{error}</p>}
        <div className="player-timeline">
          <span>{timestamp(time)}</span>
          <progress aria-label="Playback progress" max={duration || 1} value={time} />
          <span>{timestamp(duration)}</span>
        </div>
        <div className="player-buttons" data-nav-row>
          <button data-nav type="button" className="button secondary" onClick={() => seek(-10)} aria-label="Back 10 seconds"><RotateCcw size={17} /> 10s</button>
          <button data-nav type="button" className="button primary" ref={playbackButton} onClick={togglePlayback}>
            {playing ? <><Pause size={18} /> Pause</> : <><Play size={18} /> Play</>}
          </button>
          <button data-nav type="button" className="button secondary" onClick={() => seek(10)} aria-label="Forward 10 seconds"><RotateCw size={17} /> 10s</button>
          <button data-nav type="button" className="button secondary" aria-label={`Playback speed ${speed} times`}
            onClick={() => {
              const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length]
              video.current!.playbackRate = next
              setSpeed(next)
            }}><Gauge size={18} /> {speed}×</button>
          {captions && <button data-nav type="button" className="button secondary" aria-label="English captions" aria-pressed={captionsOn}
            onClick={() => {
              if (!track.current) return
              track.current.track.mode = captionsOn ? 'disabled' : 'showing'
              setCaptionsOn(!captionsOn)
            }}><Captions size={18} /> CC</button>}
        </div>
      </div>
    </dialog>
  )
}
