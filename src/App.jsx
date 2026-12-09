import { useEffect, useRef, useState } from 'react'
import StarField from './StarField'
import './App.css'

function useMouse() {
  const [pos, setPos] = useState({ x: -9999, y: -9999 })
  useEffect(() => {
    const move = (e) => setPos({ x: e.clientX, y: e.clientY })
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [])
  return pos
}

const PARTICLE_COUNT = 130
const LINK_DIST = 130
const MOUSE_RADIUS = 180
const MOUSE_PUSH = 2.5

function ParticleField({ mouse, lastClick }) {
  const canvasRef = useRef(null)
  const mouseRef = useRef(mouse)
  const clickRef = useRef(lastClick)

  useEffect(() => {
    mouseRef.current = mouse
    clickRef.current = lastClick
  }, [mouse, lastClick])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf
    let particles = []
    let w, h
    let seenClicks = 0

    const resize = () => {
      w = canvas.width = window.innerWidth * devicePixelRatio
      h = canvas.height = window.innerHeight * devicePixelRatio
      canvas.style.width = window.innerWidth + 'px'
      canvas.style.height = window.innerHeight + 'px'
    }

    const spawn = () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r: (Math.random() * 1.6 + 0.8) * devicePixelRatio,
      hue: Math.random() * 80 + 210,
    })

    const burst = (cx, cy) => {
      for (let i = 0; i < 25; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = (Math.random() * 3 + 1) * devicePixelRatio
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: (Math.random() * 2 + 1) * devicePixelRatio,
          hue: Math.random() * 80 + 200,
        })
      }
      if (particles.length > 500) {
        particles.splice(0, particles.length - 500)
      }
    }

    const init = () => {
      particles = Array.from({ length: PARTICLE_COUNT }, spawn)
    }

    const tick = () => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)'
      ctx.fillRect(0, 0, w, h)

      const m = mouseRef.current
      const mx = m.x * devicePixelRatio
      const my = m.y * devicePixelRatio

      if (clickRef.current !== seenClicks) {
        seenClicks = clickRef.current
        if (seenClicks) burst(seenClicks.x * devicePixelRatio, seenClicks.y * devicePixelRatio)
      }

      for (const p of particles) {
        const dx = p.x - mx
        const dy = p.y - my
        const d2 = dx * dx + dy * dy
        const md = MOUSE_RADIUS * devicePixelRatio
        if (d2 < md * md && d2 > 0.01) {
          const d = Math.sqrt(d2)
          const f = ((md - d) / md) * MOUSE_PUSH * devicePixelRatio
          p.vx += (dx / d) * f
          p.vy += (dy / d) * f
        }

        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.985
        p.vy *= 0.985

        if (p.x < -20) p.x = w + 20
        if (p.x > w + 20) p.x = -20
        if (p.y < -20) p.y = h + 20
        if (p.y > h + 20) p.y = -20

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.hue}, 85%, 45%, 0.95)`
        ctx.fill()
      }

      const ld = LINK_DIST * devicePixelRatio
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 < ld * ld) {
            const alpha = (1 - Math.sqrt(d2) / ld) * 0.35
            ctx.strokeStyle = `hsla(230, 80%, 55%, ${alpha})`
            ctx.lineWidth = devicePixelRatio
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }

      raf = requestAnimationFrame(tick)
    }

    resize()
    init()
    tick()
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="field" />
}

function BookPage({ submission, position, offset, flipping, unflipping }) {
  const style = {
    zIndex: unflipping ? 30 : 20 - Math.max(0, offset),
  }
  const cls = [
    'book-page',
    offset === 0 ? 'top' : '',
    flipping ? 'flipping' : '',
    unflipping ? 'unflipping' : '',
  ].join(' ')
  return (
    <li className={cls} style={style}>
      <div className="page-inner">
        <div className="page-front">
          <p>{submission.text}</p>
          {submission.created_at && (
            <time>{new Date(submission.created_at).toLocaleString()}</time>
          )}
        </div>
        <div className="page-back">
          <span>· &nbsp;· &nbsp;·</span>
        </div>
      </div>
    </li>
  )
}

function ApprovedPanel({ items, jumpTo }) {
  const [index, setIndex] = useState(0)
  const [anim, setAnim] = useState(null)
  const [bookHeight, setBookHeight] = useState(190)
  const bookRef = useRef(null)

  useEffect(() => {
    if (index > items.length) setIndex(items.length)
  }, [items.length, index])

  useEffect(() => {
    if (!jumpTo) return
    const i = items.findIndex((s) => s.id === jumpTo.id)
    if (i >= 0) setIndex(i)
  }, [jumpTo, items])

  useEffect(() => {
    const measure = () => {
      const front = bookRef.current?.querySelector('.book-page.top .page-front')
      const p = front?.querySelector('p')
      if (!p) return
      const time = front.querySelector('time')
      const needed =
        p.scrollHeight +
        (time ? time.offsetHeight + 12 : 0) +
        34
      setBookHeight(Math.max(needed + 1, 140))
    }
    measure()
    const t = setTimeout(measure, 60)
    return () => clearTimeout(t)
  }, [index, items, anim])

  const goNext = () => {
    if (anim) return
    if (index >= items.length) {
      setIndex(0)
      return
    }
    setAnim('next')
    setTimeout(() => {
      setIndex((i) => i + 1)
      setAnim(null)
    }, 600)
  }

  const goPrev = () => {
    if (anim || index === 0) return
    setAnim('prev')
    setTimeout(() => {
      setIndex((i) => i - 1)
      setAnim(null)
    }, 600)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!items.length) return null

  const atEnd = index >= items.length
  const start = Math.max(0, index - (anim === 'prev' ? 1 : 0))
  const pages = items.slice(start, index + 4)

  return (
    <aside className="approved-panel">
      <h2>Approved</h2>
      <div className="book-wrap">
        <button
          type="button"
          className="book-nav prev"
          onClick={goPrev}
          disabled={index === 0 || !!anim}
          aria-label="Previous page"
        >
          ‹
        </button>
        <ul className="book" ref={bookRef} style={{ height: bookHeight }}>
          {atEnd ? (
            <li className="book-page end top">
              <div className="page-inner">
                <div className="page-front end-page">
                  <p>The End</p>
                  <span>click → to reopen</span>
                </div>
              </div>
            </li>
          ) : (
            pages.map((s, i) => {
              const idx = start + i
              return (
                <BookPage
                  key={s.id}
                  submission={s}
                  position={idx - index}
                  offset={idx - index}
                  flipping={anim === 'next' && idx === index}
                  unflipping={anim === 'prev' && idx === index - 1}
                />
              )
            })
          )}
        </ul>
        <button
          type="button"
          className="book-nav next"
          onClick={goNext}
          disabled={!!anim}
          aria-label="Next page"
        >
          ›
        </button>
      </div>
      <p className="book-counter">
        {atEnd
          ? `${items.length} page${items.length === 1 ? '' : 's'}`
          : `Page ${index + 1} of ${items.length}`}
      </p>
    </aside>
  )
}

function SearchOwn({ searchMine, onPick }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searched, setSearched] = useState(false)

  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults([])
      setSearched(false)
      return
    }
    const t = setTimeout(() => {
      searchMine(q)
        .then((data) => {
          setResults(data.submissions)
          setSearched(true)
        })
        .catch(() => setSearched(true))
    }, 250)
    return () => clearTimeout(t)
  }, [query, searchMine])

  return (
    <div className="search-widget">
      <input
        type="search"
        className="search-input"
        placeholder="Find your submissions…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {searched && (
        <ul className="search-results">
          {results.length === 0 && <li className="search-empty">No matches</li>}
          {results.map((s) => (
            <li key={s.id} onClick={() => { setQuery(''); onPick(s) }}>
              <p>{s.text}</p>
              <span className={`search-status ${s.status}`}>{s.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const FOOTER_MODALS = {
  home: {
    title: 'Home',
    body: 'Welcome to Sailalitha — a place to share your miracles. Submit a message below, and once it is reviewed and approved, it becomes a page in our book of miracles.',
  },
  submit: {
    title: 'Submit',
    body: 'Type your message in the input box and press Enter or click +. Your submission goes to review — once approved by the admin, it appears as a page in the book on this page.',
  },
  search: {
    title: 'Search',
    body: 'Use "Find your submissions" on the left to look up messages you have submitted from this browser. Click a result to jump straight to its page in the book.',
  },
  about: {
    title: 'About',
    body: 'Sailalitha is a community space for sharing answered prayers and miracles. Every approved submission is preserved as a page in a growing book.',
  },
  contact: {
    title: 'Contact',
    body: 'For questions or concerns about submissions, please reach out through the admin channel.',
  },
}

function InfoModal({ modal, onClose }) {
  if (!modal) return null
  const content = FOOTER_MODALS[modal]
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{content.title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <p>{content.body}</p>
      </div>
    </div>
  )
}

function App({ onSubmit, loadApproved, searchMine }) {
  const mouse = useMouse()
  const [clicks, setClicks] = useState([])
  const [value, setValue] = useState('')
  const [submitStatus, setSubmitStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [approved, setApproved] = useState([])
  const [jumpRequest, setJumpRequest] = useState(null)
  const [modal, setModal] = useState(null)

  const refreshApproved = () =>
    loadApproved()
      .then((data) => setApproved(data.submissions))
      .catch(() => {})

  useEffect(() => {
    refreshApproved()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = async () => {
    const text = value.trim()
    if (!text || submitting) return
    setSubmitting(true)
    setSubmitStatus('')
    try {
      await onSubmit(text)
      setValue('')
      setSubmitStatus('Submitted for review')
      refreshApproved()
    } catch (error) {
      setSubmitStatus(error.message || 'Could not submit text')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="app">
      <ParticleField mouse={mouse} lastClick={clicks[clicks.length - 1]} />
      <StarField />
      <header className="top">
        <p className="disclaimer">
          Notice: Submissions are reviewed prior to publication. The platform
          reserves the right to remove any content that violates these terms or
          applicable law. Sailalitha is not liable for user-submitted content.
        </p>
        <h1
          className="name"
          onClick={(e) =>
            setClicks((c) => [...c, { x: e.clientX, y: e.clientY }])
          }
        >
          SAILALITHA
        </h1>
        <p className="subtitle">- extension to saileelamrutham</p>
        <p className="tagline">Enter your miracle</p>
      </header>
      <div className="center">
        <div className="input-wrap">
          <input
            type="text"
            className="modern-input"
            placeholder="Type something and press Enter…"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
          <button className="input-btn" onClick={submit} aria-label="Submit" disabled={submitting}>
            {submitting ? '…' : '+'}
          </button>
        </div>
        <ApprovedPanel items={approved} jumpTo={jumpRequest} />
        <SearchOwn
          searchMine={searchMine}
          onPick={(s) => {
            if (approved.some((a) => a.id === s.id)) {
              setJumpRequest({ id: s.id, ts: Date.now() })
            } else {
              setSubmitStatus(
                s.status === 'pending'
                  ? 'Still pending review — not in the book yet'
                  : 'Rejected submissions do not appear in the book'
              )
            }
          }}
        />
      </div>
      {submitStatus && <p className="submit-status" role="status">{submitStatus}</p>}
      <img className="saibaba" src="/saibaba.png" alt="Sai Baba" />
      <footer className="site-footer">
        <div className="footer-brand">
          <span className="footer-logo">Sailalitha</span>
          <span className="footer-tag">Enter your miracle</span>
        </div>
        <nav className="footer-links">
          {Object.keys(FOOTER_MODALS).map((key) => (
            <button
              key={key}
              type="button"
              className="footer-link"
              onClick={() => setModal(key)}
            >
              {FOOTER_MODALS[key].title}
            </button>
          ))}
        </nav>
        <p className="footer-copy">
          © {new Date().getFullYear()} Sailalitha. All rights reserved.
        </p>
      </footer>
      <InfoModal modal={modal} onClose={() => setModal(null)} />
    </div>
  )
}

export default App
