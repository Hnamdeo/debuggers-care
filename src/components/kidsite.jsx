// Kids theme for a clinic website (site.theme === 'kids'): playful lettering, bright colours,
// doodles, a photo slider and a gallery. Used by pages/ClinicSite.jsx.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarCheck, Phone, ChevronLeft, ChevronRight, X, Images, Star } from 'lucide-react'
import '../kids.css'

const RAINBOW = ['#1e88e5', '#e91e63', '#43a047', '#fb8c00', '#8e24aa', '#00acc1']
const base = () => import.meta.env.BASE_URL

export const photo = (site, file) => `${base()}sites/${site.folder}/${file}`
export const thumb = (site, file) => photo(site, file.replace(/\.jpg$/, '-sm.jpg'))

// Loads the playful fonts once, only for kids-theme sites.
export function useKidsFonts(on) {
  useEffect(() => {
    if (!on || document.getElementById('kids-fonts')) return
    const l = document.createElement('link')
    l.id = 'kids-fonts'
    l.rel = 'stylesheet'
    l.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Pacifico&display=swap'
    document.head.appendChild(l)
  }, [on])
}

// "Kids" in multi-coloured script, like the clinic's own sign board.
export function KidsWord({ text = 'Kids', className = '' }) {
  return (
    <span className={`kd-word ${className}`} aria-label={text}>
      {[...text].map((c, i) => <span key={i} aria-hidden="true" style={{ color: RAINBOW[i % RAINBOW.length] }}>{c}</span>)}
    </span>
  )
}

// Clinic name as a wordmark: coloured "Kids" + red rest of the name.
export function KidsBrand({ site }) {
  const rest = site.name.replace(/^Kids\s*/i, '')
  return (
    <span className="kd-brand">
      <KidsLogo />
      <span className="kd-brand-txt">
        <span className="kd-brand-l1"><KidsWord /> <b>{rest.split(' ').slice(0, 2).join(' ')}</b></span>
        <span className="kd-brand-l2">{rest.split(' ').slice(2).join(' ')} · {site.area}</span>
      </span>
    </span>
  )
}

// Smiling tooth in a ring, the site's logo mark.
export function KidsLogo({ size = 44 }) {
  return (
    <svg className="kd-logo" width={size} height={size} style={{ width: size, height: size }} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="kdring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1e88e5" /><stop offset="0.5" stopColor="#e91e63" /><stop offset="1" stopColor="#fbc02d" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="#fff" stroke="url(#kdring)" strokeWidth="4" />
      <path d="M15.5 13.5c2.6-1.5 5.2-.7 8.5.7 3.3-1.4 5.9-2.2 8.5-.7 3.8 2.2 3.2 8 1.5 12.1-1.3 3.1-1.6 6.1-2.3 9.9-.4 2.4-1.2 4.3-2.6 4.3-1.6 0-1.8-2.6-2.2-4.9-.3-1.7-.8-3-2.9-3s-2.6 1.3-2.9 3c-.4 2.3-.6 4.9-2.2 4.9-1.4 0-2.2-1.9-2.6-4.3-.7-3.8-1-6.8-2.3-9.9-1.7-4.1-2.3-9.9 1.5-12.1Z" fill="#e3f2fd" stroke="#1565c0" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="20" cy="21" r="1.6" fill="#1565c0" /><circle cx="28" cy="21" r="1.6" fill="#1565c0" />
      <path d="M20 25.5c2.2 2.4 5.8 2.4 8 0" fill="none" stroke="#e91e63" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

// Hand-drawn doodles that float around the page.
const DOODLES = {
  star: <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.2l7.1-.6z" />,
  heart: <path d="M12 21s-7.5-4.6-9.5-9.1C1 8.3 3.3 4.5 7 4.5c2.1 0 3.6 1.1 5 2.9 1.4-1.8 2.9-2.9 5-2.9 3.7 0 6 3.8 4.5 7.4C19.5 16.4 12 21 12 21z" />,
  cloud: <path d="M7 18h10.5a4.5 4.5 0 0 0 .6-9 6 6 0 0 0-11.5 1.6A3.8 3.8 0 0 0 7 18z" />,
  tooth: <path d="M7 3.5c1.6-.9 3.2-.4 5 .4 1.8-.8 3.4-1.3 5-.4 2.4 1.4 2 5 .9 7.6-.8 1.9-1 3.8-1.4 6.2-.3 1.9-.8 3.7-1.9 3.7-1.2 0-1.3-2-1.6-3.7-.2-1.2-.5-2.1-1-2.1s-.8.9-1 2.1c-.3 1.7-.4 3.7-1.6 3.7-1.1 0-1.6-1.8-1.9-3.7-.4-2.4-.6-4.3-1.4-6.2C5 8.5 4.6 4.9 7 3.5Z" />,
  brush: <g><rect x="3" y="15" width="14" height="4" rx="2" /><rect x="15" y="12" width="6" height="7" rx="1.5" /><path d="M16 12V8M18 12V7M20 12V8" /></g>,
  balloon: <g><ellipse cx="12" cy="9" rx="6" ry="7" /><path d="M12 16l-1.5 2h3zM12 18c0 2-2 2.5-1 5" /></g>,
  sparkle: <path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5L19 19M5 19l3.5-3.5M15.5 8.5L19 5" />,
  squiggle: <path d="M2 14c2.5-5 5-5 7.5 0s5 5 7.5 0 4-4 5-2" />,
}
export function Doodle({ kind, color, size = 34, style, className = '' }) {
  const filled = ['star', 'heart', 'cloud', 'balloon'].includes(kind)
  return (
    <svg className={`kd-doodle ${className}`} viewBox="0 0 24 24" width={size} height={size} style={{ color, width: size, height: size, ...style }} aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'} stroke={filled ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {DOODLES[kind]}
    </svg>
  )
}

// A scatter of doodles behind a section.
export function DoodleField({ set = 'a' }) {
  const items = set === 'a'
    ? [['star', '#fbc02d', 8, 6, 30], ['tooth', '#90caf9', 88, 12, 40], ['heart', '#f48fb1', 4, 70, 26], ['brush', '#a5d6a7', 92, 78, 44], ['sparkle', '#ce93d8', 50, 4, 26], ['cloud', '#bbdefb', 70, 88, 48]]
    : [['balloon', '#ef9a9a', 6, 18, 40], ['star', '#ffe082', 90, 30, 28], ['squiggle', '#80deea', 12, 84, 46], ['tooth', '#b39ddb', 84, 86, 34], ['sparkle', '#ffab91', 46, 92, 24]]
  return (
    <div className="kd-field" aria-hidden="true">
      {items.map(([k, c, x, y, s], i) => <Doodle key={i} kind={k} color={c} size={s} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.7}s` }} />)}
    </div>
  )
}

// Full-width photo slider for the home page.
export function KidsHero({ site, x, go, status }) {
  const slides = site.heroSlides || []
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  useEffect(() => {
    if (hold || slides.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 6500)
    return () => clearInterval(t)
  }, [hold, slides.length])
  useEffect(() => { slides.forEach((s) => { const im = new Image(); im.src = photo(site, s.img) }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const s = slides[i]
  if (!s) return null
  const n = (d) => setI((i + d + slides.length) % slides.length)
  return (
    <section className="kd-hero" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      {slides.map((sl, k) => (
        <div key={sl.img} className={`kd-hero-bg ${k === i ? 'on' : ''}`} style={{ backgroundImage: `url(${photo(site, sl.img)})`, backgroundPosition: sl.pos || 'center' }} />
      ))}
      <div className="kd-hero-shade" />
      <div className="kd-hero-doodles" aria-hidden="true">
        <Doodle kind="star" color="#ffd54f" size={38} style={{ left: '6%', top: '14%' }} />
        <Doodle kind="balloon" color="#ff5c8a" size={58} style={{ right: '7%', top: '10%' }} />
        <Doodle kind="sparkle" color="#80deea" size={30} style={{ left: '44%', top: '8%' }} />
        <Doodle kind="cloud" color="rgba(255,255,255,.75)" size={70} style={{ right: '22%', bottom: '18%' }} />
        <Doodle kind="heart" color="#ff8a80" size={28} style={{ left: '3%', bottom: '22%' }} />
        <Doodle kind="tooth" color="#ffffff" size={40} style={{ right: '4%', bottom: '34%' }} />
      </div>
      <div className="cs-in kd-hero-in">
        <div className="kd-hero-card" key={i}>
          <span className="kd-pill"><Star size={14} /> {site.rating} · {site.reviews} Google reviews</span>
          {s.kids ? <h1><KidsWord className="big" /> <span>{s.title[1]}</span></h1> : <h1>{s.title[0]} <span>{s.title[1]}</span></h1>}
          <p>{s.text}</p>
          <div className="kd-cta">
            <button className="kd-btn red" onClick={() => go('book', s.service || '')}><CalendarCheck /> Book appointment</button>
            <a className="kd-btn glass" href={x.tel}><Phone /> {site.phone}</a>
          </div>
          <div className="kd-open"><span className={`kd-dot ${status.open ? 'ok' : ''}`} /> {status.text}</div>
        </div>
      </div>
      <div className="kd-hero-nav">
        <button aria-label="Previous slide" onClick={() => n(-1)}><ChevronLeft /></button>
        {slides.map((sl, k) => (
          <button key={k} className={`kd-thumb ${k === i ? 'on' : ''}`} aria-label={`Slide ${k + 1}: ${sl.label}`} onClick={() => setI(k)}>
            <img src={thumb(site, sl.img)} alt="" /><span>{sl.label}</span>
            {k === i && !hold && <i className="kd-bar" />}
          </button>
        ))}
        <button aria-label="Next slide" onClick={() => n(1)}><ChevronRight /></button>
      </div>
    </section>
  )
}

// Full-screen photo viewer: opens on top of the page (portal to <body>), with next and
// previous buttons, swipe on phones, arrow keys, a counter and a thumbnail strip.
function Lightbox({ site, list, at, close }) {
  const [i, setI] = useState(at)
  const n = list.length
  const go = (d) => setI((v) => (v + d + n) % n)
  const touch = useRef(null)
  const strip = useRef(null)
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [n, close])
  useEffect(() => {
    strip.current?.children[i]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
    // Load the next and previous photos early so swiping feels instant.
    ;[1, -1].forEach((d) => { const im = new Image(); im.src = photo(site, list[(i + d + n) % n][0]) })
  }, [i])
  const [file, cap] = list[i]
  const onStart = (e) => { touch.current = e.touches[0].clientX }
  const onEnd = (e) => {
    if (touch.current == null) return
    const dx = e.changedTouches[0].clientX - touch.current
    touch.current = null
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
  }
  return createPortal(
    <div className="kd-lb" role="dialog" aria-modal="true" aria-label={`Photo ${i + 1} of ${n}: ${cap}`} onClick={close}>
      <div className="kd-lb-top" onClick={(e) => e.stopPropagation()}>
        <span className="kd-lb-count">{i + 1} / {n}</span>
        <button className="kd-lb-x" aria-label="Close" onClick={close}><X /></button>
      </div>
      <div className="kd-lb-stage" onTouchStart={onStart} onTouchEnd={onEnd}>
        <button className="kd-lb-n l" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); go(-1) }}><ChevronLeft /></button>
        <figure onClick={(e) => e.stopPropagation()}>
          <img key={file} src={photo(site, file)} alt={cap} />
          <figcaption>{cap}</figcaption>
        </figure>
        <button className="kd-lb-n r" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); go(1) }}><ChevronRight /></button>
      </div>
      <div className="kd-lb-strip" ref={strip} onClick={(e) => e.stopPropagation()}>
        {list.map(([f, c], k) => (
          <button key={f} className={k === i ? 'on' : ''} aria-label={`Show photo ${k + 1}: ${c}`} onClick={() => setI(k)}><img src={thumb(site, f)} alt="" /></button>
        ))}
      </div>
    </div>,
    document.body,
  )
}

// Photo grid. `limit` shows a strip on the home page with a link to the full gallery.
export function KidsGallery({ site, limit, go }) {
  const list = site.gallery || []
  const [open, setOpen] = useState(-1)
  const shown = limit ? list.slice(0, limit) : list
  return (
    <>
      <div className={`kd-gal ${limit ? 'strip' : ''}`}>
        {shown.map(([file, cap, wide], k) => (
          <button key={file} className={`kd-gal-i ${wide ? 'wide' : ''}`} onClick={() => setOpen(k)} aria-label={`Open photo: ${cap}`}>
            <img src={thumb(site, file)} alt={cap} loading="lazy" />
            <span>{cap}</span>
          </button>
        ))}
      </div>
      {limit && list.length > limit && <div className="kd-gal-more"><button className="kd-btn red" onClick={() => go('gallery')}><Images /> See all {list.length} photos</button></div>}
      {open >= 0 && <Lightbox site={site} list={list} at={open} close={() => setOpen(-1)} />}
    </>
  )
}
