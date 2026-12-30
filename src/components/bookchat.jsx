// Chat-style booking for clinic websites: the patient answers a few questions in a chat
// (who, name, age, reason, day, time, mobile), then sends a request. The clinic confirms the
// time on WhatsApp or by phone, exactly like the form booking in pages/ClinicSite.jsx.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Send, Phone, MessageCircle, RotateCcw, CalendarCheck, CheckCircle2 } from 'lucide-react'
import { db, server } from '../lib/store'
import { slotsOn, busyMap, hoursOn } from '../lib/slots'
import { today, addDays, fmtDate, fmtTime } from '../lib/utils'
import { samePerson, longerName } from '../lib/patients'

const dayLabel = (d) => {
  if (d === today()) return 'Today'
  if (d === addDays(today(), 1)) return 'Tomorrow'
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}
const nowHM = () => { const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}` }
const partOfDay = (t) => (t < '12:00' ? 'Morning' : t < '16:00' ? 'Afternoon' : 'Evening')

// Saves the request the same way as the booking form: on the clinic's server when it has one,
// otherwise in this browser's demo data.
async function saveBooking(tid, rec, appt) {
  if (db.onServer(tid)) {
    const r = await server.book(tid, rec, appt)
    return { id: r.id, existing: r.existing }
  }
  const existing = db.list(tid, 'patients').find((p) => samePerson(p, rec))
  let pid
  if (existing) {
    db.update(tid, 'patients', existing.id, { ...Object.fromEntries(Object.entries(rec).filter(([, v]) => v !== '' && v !== false)), name: longerName(existing.name, rec.name) })
    pid = existing.id
  } else {
    pid = db.add(tid, 'patients', { ...rec, blood: '', allergies: '', conditions: '', address: '', emergencyContact: '', consentOn: today(), selfRegistered: true, regDate: today() }).id
  }
  const a = db.add(tid, 'appointments', { patientId: pid, ...appt, procedure: 'Consultation', status: 'requested', source: 'website-chat', requestedAt: new Date().toISOString() })
  return { id: a.id, existing: !!existing }
}

export function BookChat({ site, x, focus, avatar }) {
  const { tid, tenant } = x
  const live = db.onServer(tid)
  const reasons = useMemo(() => ['Check-up', 'Tooth pain', ...site.services.map(([, t]) => t), 'Not sure'], [site])
  const days = useMemo(() => {
    const out = []
    for (let i = 0; out.length < 7 && i < 30; i++) { const d = addDays(today(), i); if (hoursOn(tenant, d).length) out.push(d) }
    return out
  }, [tenant])

  const [msgs, setMsgs] = useState([])
  const [step, setStep] = useState(null)
  const [typing, setTyping] = useState(false)
  const [a, setA] = useState({})
  const [text, setText] = useState('')
  const [doctors, setDoctors] = useState([])
  const [free, setFree] = useState(null)
  const [consent, setConsent] = useState(false)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(null)
  const listRef = useRef(null)
  const inputRef = useRef(null)
  const timers = useRef([])

  const first = (n) => (n || '').trim().split(/\s+/)[0]
  const bot = (lines, next, delay = 550) => {
    setTyping(true)
    const t = setTimeout(() => {
      setTyping(false)
      setMsgs((m) => [...m, ...[].concat(lines).map((l) => ({ from: 'bot', text: l }))])
      setStep(next)
    }, delay)
    timers.current.push(t)
  }
  const me = (t) => setMsgs((m) => [...m, { from: 'me', text: t }])

  const start = () => {
    timers.current.forEach(clearTimeout)
    setMsgs([]); setA(focus && reasons.includes(focus) ? { reason: focus } : {}); setFree(null); setConsent(false); setDone(null); setText('')
    bot([`Hi! 👋 Welcome to ${site.name}. I'll help you book a visit in under a minute.`, 'Who is the appointment for?'], 'who', 400)
  }
  useEffect(() => { start(); return () => timers.current.forEach(clearTimeout) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Doctors list (for clinics with more than one doctor).
  useEffect(() => {
    if (live) server.slots(tid, today()).then((r) => setDoctors(r.doctors || [])).catch(() => setDoctors([]))
    else setDoctors(db.list(tid, 'staff').filter((s) => s.role === 'doctor').map((s) => ({ id: s.id, name: s.name, title: s.title })))
  }, [live, tid])

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [msgs, typing, step, free])
  useEffect(() => { if (['name', 'age', 'phone'].includes(step)) inputRef.current?.focus({ preventScroll: true }) }, [step])

  const loadTimes = async (date, doctorId) => {
    setFree(null)
    let busy = []
    try {
      busy = live ? (await server.slots(tid, date)).busy || [] : db.list(tid, 'appointments').filter((ap) => ap.date === date)
    } catch { busy = [] }
    const taken = busyMap(busy.filter((ap) => !doctorId || ap.doctorId === doctorId), tenant)
    const list = slotsOn(tenant, date).filter((t) => !taken[t] && (date !== today() || t > nowHM()))
    setFree(list)
    return list
  }

  const afterReason = (next) => {
    if (doctors.length > 1) bot('Which doctor would you like to see?', 'doctor')
    else { setA((v) => ({ ...v, doctorId: doctors[0]?.id || '', ...next })); bot('Which day suits you?', 'day') }
  }

  const pick = (val, label = val) => {
    me(label)
    if (step === 'who') {
      setA((v) => ({ ...v, who: val }))
      bot(val === 'child' ? 'Lovely! What is your child’s name?' : val === 'me' ? 'Great. What is your full name?' : 'What is the patient’s full name?', 'name')
    } else if (step === 'age') {
      setA((v) => ({ ...v, age: val === 'skip' ? '' : val }))
      askReason()
    } else if (step === 'reason') {
      setA((v) => ({ ...v, reason: val === 'Not sure' ? '' : val }))
      afterReason({})
    } else if (step === 'doctor') {
      setA((v) => ({ ...v, doctorId: val }))
      bot('Which day suits you?', 'day')
    } else if (step === 'day') {
      setA((v) => ({ ...v, date: val, time: '' }))
      setStep(null)
      loadTimes(val, a.doctorId).then((list) => {
        if (list.length) bot([`Here are the free times ${['Today', 'Tomorrow'].includes(dayLabel(val)) ? dayLabel(val).toLowerCase() : `on ${dayLabel(val)}`}.`, 'Pick the one that suits you. The clinic will confirm it.'], 'time')
        else bot(`Sorry, no free times are left on ${dayLabel(val)}. Please pick another day, or call ${site.phone}.`, 'day')
      })
    } else if (step === 'time') {
      setA((v) => ({ ...v, time: val }))
      bot(`Almost done! What is your mobile number? ${site.whatsapp ? 'We will confirm on WhatsApp.' : 'The clinic will call to confirm.'}`, 'phone')
    }
  }

  const askReason = () => {
    if (a.reason) { afterReason({}); return }
    bot('What is the visit for?', 'reason')
  }

  const submitText = (e) => {
    e.preventDefault()
    const t = text.trim()
    if (step === 'name') {
      if (t.length < 2) return
      me(t); setText('')
      setA((v) => ({ ...v, name: t }))
      if (a.who === 'child') bot(`How old is ${first(t)}?`, 'age')
      else bot('How old is the patient? (You can skip this.)', 'age')
    } else if (step === 'age') {
      const n = Math.round(+t)
      if (!t || Number.isNaN(n) || n < 0 || n > 110) return
      me(`${n} ${n === 1 ? 'year' : 'years'}`); setText('')
      setA((v) => ({ ...v, age: String(n) }))
      askReason()
    } else if (step === 'phone') {
      const p = t.replace(/\D/g, '').slice(-10)
      me(t); setText('')
      if (!/^[6-9]\d{9}$/.test(p)) { bot('That doesn’t look like a 10-digit mobile number. Please type it again.', 'phone', 400); return }
      setA((v) => ({ ...v, phone: p }))
      bot('Please check your request:', 'confirm')
    }
  }

  const send = async () => {
    if (!consent || sending) return
    setSending(true)
    const ageYears = a.age ? String(a.age) : ''
    const rec = { name: a.name.trim(), phone: a.phone, email: '', ageYears, dob: ageYears ? `${new Date().getFullYear() - +ageYears}-01-01` : '', dobApprox: !!ageYears, gender: '', visitReason: a.reason || '' }
    const appt = { date: a.date, time: a.time, doctorId: a.doctorId || '', reason: a.reason || '' }
    try {
      const r = await saveBooking(tid, rec, appt)
      setDone(r)
      me('Request this time')
      bot([`Done! 🎉 Your request is with the clinic. Reference: ${r.id}.`, `${docName || 'The clinic'} or the front desk will confirm your time on WhatsApp or by phone shortly.`], 'done', 450)
    } catch (e) {
      if (/taken/i.test(e.message)) { me('Request this time'); bot('Sorry, someone just took that time. Please pick another one.', 'time'); loadTimes(a.date, a.doctorId) }
      else bot(`Sorry, that didn’t go through (${e.message}). Please try again, or call ${site.phone}.`, 'confirm')
    } finally { setSending(false) }
  }

  const doc = doctors.find((d) => d.id === a.doctorId)
  const docName = doc?.name
  const waMsg = done ? `Hello ${site.name}, I booked on your website chat.\nPatient: ${a.name}${a.age ? ` (${a.age} yrs)` : ''}\nMobile: ${a.phone}\nWhen: ${fmtDate(a.date)}, ${fmtTime(a.time)}${docName ? ` with ${docName}` : ''}${a.reason ? `\nFor: ${a.reason}` : ''}\nRef: ${done.id}\nPlease confirm.` : ''

  const chips = !typing && {
    who: [['child', 'My child 🧒'], ['me', 'Myself'], ['other', 'Someone else']],
    age: a.who === 'child' ? [] : [['skip', 'Skip']],
    reason: reasons.map((r) => [r, r]),
    doctor: doctors.map((d) => [d.id, d.name]),
    day: days.map((d) => [d, dayLabel(d)]),
  }[step]
  const inputStep = !typing && ['name', 'age', 'phone'].includes(step)
  const groups = free && step === 'time' && !typing ? ['Morning', 'Afternoon', 'Evening'].map((g) => [g, free.filter((t) => partOfDay(t) === g)]).filter(([, l]) => l.length) : []

  return (
    <div className="bc">
      <div className="bc-head">
        <span className="bc-av">{avatar}</span>
        <div><strong>{site.name}</strong><span><i className="bc-on" /> Booking assistant · replies instantly</span></div>
        <button className="bc-restart" onClick={start} aria-label="Start over" title="Start over"><RotateCcw /></button>
      </div>
      <div className="bc-list" ref={listRef} aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={`bc-msg ${m.from}`}>{m.text}</div>)}
        {step === 'confirm' && !typing && (
          <div className="bc-msg bot bc-sum">
            <div className="bc-sum-h"><CalendarCheck /> Your request</div>
            <dl>
              <dt>Patient</dt><dd>{a.name}{a.age ? `, ${a.age} yrs` : ''}</dd>
              <dt>For</dt><dd>{a.reason || 'Consultation'}</dd>
              {docName && <><dt>Doctor</dt><dd>{docName}</dd></>}
              <dt>When</dt><dd>{fmtDate(a.date)}, {fmtTime(a.time)}</dd>
              <dt>Mobile</dt><dd>{a.phone}</dd>
            </dl>
            <label className="bc-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>I agree that {site.name} can keep these details for treatment.</span></label>
            <button className="bc-send" disabled={!consent || sending} onClick={send}><Send /> {sending ? 'Sending…' : 'Request this time'}</button>
            <span className="bc-note">This is a request. The clinic confirms the time.</span>
          </div>
        )}
        {step === 'done' && !typing && done && (
          <div className="bc-msg bot bc-done">
            <CheckCircle2 className="bc-done-ic" />
            <strong>{fmtDate(a.date)} · {fmtTime(a.time)}</strong>
            <div className="bc-done-btns">
              {site.whatsapp && <a className="bc-wa" href={x.waText(waMsg)} target="_blank" rel="noopener noreferrer"><MessageCircle /> Send on WhatsApp</a>}
              <a className="bc-call" href={x.tel}><Phone /> Call clinic</a>
            </div>
          </div>
        )}
        {typing && <div className="bc-msg bot bc-typing" aria-label="Typing"><i /><i /><i /></div>}
        {chips?.length > 0 && <div className="bc-chips">{chips.map(([v, l]) => <button key={v} onClick={() => pick(v, l)}>{l}</button>)}</div>}
        {step === 'time' && !typing && free === null && <div className="bc-msg bot bc-typing"><i /><i /><i /></div>}
        {groups.map(([g, l]) => (
          <div key={g} className="bc-tgroup">
            <span>{g}</span>
            <div className="bc-chips times">{l.map((t) => <button key={t} onClick={() => pick(t, fmtTime(t))}>{fmtTime(t)}</button>)}</div>
          </div>
        ))}
        {step === 'time' && !typing && <div className="bc-chips"><button className="ghost" onClick={() => { me('Another day'); bot('Sure, which day?', 'day', 300) }}>Another day</button></div>}
        {step === 'age' && a.who === 'child' && !typing && (
          <div className="bc-chips">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16].map((n) => <button key={n} onClick={() => { setA((v) => ({ ...v, age: String(n) })); me(`${n} ${n === 1 ? 'year' : 'years'}`); askReason() }}>{n}</button>)}</div>
        )}
      </div>
      <form className="bc-input" onSubmit={submitText}>
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!inputStep}
          inputMode={step === 'phone' || step === 'age' ? 'numeric' : 'text'}
          autoComplete={step === 'phone' ? 'tel' : step === 'name' ? 'name' : 'off'}
          maxLength={step === 'name' ? 60 : 14}
          placeholder={!inputStep ? 'Tap an option above' : step === 'name' ? 'Type the name' : step === 'age' ? 'Age in years' : '10-digit mobile number'}
          aria-label="Your answer"
        />
        <button type="submit" disabled={!inputStep || !text.trim()} aria-label="Send"><Send /></button>
      </form>
    </div>
  )
}
