import { useCallback, useEffect, useState } from 'react'
import { ArrowDownToLine, CircleHelp, CreditCard, ExternalLink, KeyRound, LoaderCircle, ShieldCheck } from 'lucide-react'
import PortalHeader from '../components/PortalHeader.jsx'
import CheckResultForm from '../components/CheckResultForm.jsx'
import { api } from '../lib/api.js'
import { loadFlutterwaveCheckout } from '../lib/flutterwave.js'
import { useAuth } from '../lib/AuthContext.jsx'
import PageSeo from '../components/PageSeo.jsx'
import SiteFooter from '../components/SiteFooter.jsx'

const flutterwaveEnabled = import.meta.env.VITE_FLW_ENABLED === 'true' && Boolean(import.meta.env.VITE_FLW_PUBLIC_KEY)

export default function StudentDashboard() {
  const { user } = useAuth()
  const [pins, setPins] = useState([])
  const [term, setTerm] = useState('First Term')
  const [session, setSession] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [buying, setBuying] = useState(false)
  const [busy, setBusy] = useState(true)
  const pinPrice = new Intl.NumberFormat('en-NG').format(Number(import.meta.env.VITE_PIN_PRICE || 1000))
  const refreshPins = useCallback(async () => {
    const data = await api('/pins/mine')
    setPins(data.pins)
    return data.pins
  }, [])
  useEffect(() => {
    let active = true
    async function loadInitialPins() {
      try {
        const data = await api('/pins/mine')
        if (active) setPins(data.pins)
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setBusy(false)
      }
    }
    void loadInitialPins()
    return () => { active = false }
  }, [])
  async function buyPin(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!flutterwaveEnabled) {
      setError('PIN purchases are temporarily unavailable. Student and staff portals remain available.')
      return
    }
    setBuying(true)
    try {
      const publicKey = import.meta.env.VITE_FLW_PUBLIC_KEY
      if (!publicKey) throw new Error('Set VITE_FLW_PUBLIC_KEY in client/.env to enable Flutterwave checkout.')
      const checkout = await api('/pins/initialize', { method: 'POST', body: { term, session } })
      const FlutterwaveCheckout = await loadFlutterwaveCheckout()
      FlutterwaveCheckout({
        public_key: publicKey,
        tx_ref: checkout.tx_ref,
        amount: checkout.amount,
        currency: checkout.currency,
        customer: checkout.customer,
        meta: checkout.meta,
        redirect_url: checkout.redirect_url,
        customizations: checkout.customizations,
        callback: async (payment) => {
          if (payment.status !== 'successful') {
            setError('Payment was not completed. No PIN was issued.')
            setBuying(false)
            return
          }
          setNotice('Payment received. Waiting for the verified PIN to appear in your wallet…')
          try {
            for (let attempt = 0; attempt < 8; attempt += 1) {
              const refreshed = await refreshPins()
              if (refreshed.some((pin) => pin.tx_ref === checkout.tx_ref)) {
                setNotice('Your result PIN is ready in My PIN wallet.')
                break
              }
              await new Promise((resolve) => setTimeout(resolve, 1500))
            }
          } catch (requestError) {
            setError(requestError.message)
          } finally {
            setBuying(false)
          }
        },
        onclose: () => setBuying(false),
      })
    } catch (requestError) {
      setError(requestError.message)
      setBuying(false)
    }
  }
  return <div className="portal-shell">
    <PageSeo title="Student & Parent Portal" description="Manage result PINs and view published student reports in the Geralqueen International School family portal." noIndex />
    <PortalHeader portal />
    <main className="dashboard-main">
      <div className="dashboard-heading">
        <div><span className="eyebrow">FAMILY PORTAL · WELCOME BACK</span><h1>Your school, <em>in view.</em></h1><p>Keep up with every step of your learning journey.</p></div>
        <div className="profile-chip"><span className="profile-avatar">{user?.email?.slice(0, 1).toUpperCase()}</span><div><b>Family account</b><small>{user?.email}</small></div></div>
      </div>
      <div className="student-grid">
        <section className="student-buy panel">
          <div className="panel-heading"><span className="panel-icon gold"><CreditCard size={19} /></span><div><h2>Get a result PIN</h2><p>Choose the term you need to access.</p></div></div>
          <form onSubmit={buyPin} className="buy-form">
            <label>Academic session<input required value={session} onChange={(event) => setSession(event.target.value)} placeholder="e.g. 2025/2026" /></label>
            <label>Term<select value={term} onChange={(event) => setTerm(event.target.value)}><option>First Term</option><option>Second Term</option><option>Third Term</option></select></label>
            <div className="buy-price"><span>Result PIN</span><strong>₦{pinPrice}</strong></div>
            <button className="button button-primary full-button" disabled={buying || !flutterwaveEnabled}>{buying ? <><LoaderCircle className="spin" size={17} /> Connecting to checkout…</> : flutterwaveEnabled ? <>Continue to secure checkout <ExternalLink size={16} /></> : 'PIN purchases temporarily paused'}</button>
          </form>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="payment-notice" role="status">{notice}</p>}
          <div className="secure-note"><ShieldCheck size={15} /> {flutterwaveEnabled ? 'Payment is securely processed by Flutterwave.' : 'Existing PINs remain available for result checks.'}</div>
        </section>
        <section className="wallet panel">
          <div className="panel-heading"><span className="panel-icon"><KeyRound size={19} /></span><div><h2>My PIN wallet</h2><p>Your purchased PINs and remaining checks.</p></div><span className="count-pill">{pins.length} {pins.length === 1 ? 'PIN' : 'PINS'}</span></div>
          {busy ? <div className="empty-state"><LoaderCircle className="spin" size={20} /> Loading wallet…</div> : pins.length ? <div className="pin-list">
            {pins.map((pin) => <article className="pin-row" key={pin.serial_no}>
              <span className="pin-key-icon"><KeyRound size={16} /></span>
              <div className="pin-details"><div className="pin-serial">{pin.serial_no}</div><div className="pin-context">{pin.term} · {pin.session}</div>
                <div className="pin-code">{pin.pin_code}</div>
                <small>{pin.bound_admission_no ? `Bound to ${pin.bound_admission_no}` : 'Not yet bound to a student'}</small>
              </div>
              <div className="pin-uses"><strong>{Math.max(0, pin.max_uses - pin.uses_count)}</strong><small>checks left</small></div>
              <button className="copy-pin" title="Copy PIN" onClick={() => navigator.clipboard.writeText(pin.pin_code)}><ArrowDownToLine size={16} /></button>
            </article>)}
          </div> : <div className="empty-state"><KeyRound size={23} /><span>{flutterwaveEnabled ? 'No PINs yet. Purchase a PIN to check a result.' : 'No PINs are linked to this account yet.'}</span></div>}
        </section>
      </div>
      <div className="section-divider"><div><span className="eyebrow">A MOMENT TO REFLECT</span><h2>Check your report card</h2></div><span className="section-hint"><CircleHelp size={15} /> Your PIN is valid for one term and session.</span></div>
      <CheckResultForm />
      <div className="student-help">Need a hand? Contact the school office for help with your student admission number or portal account.</div>
    </main>
    <SiteFooter />
  </div>
}
