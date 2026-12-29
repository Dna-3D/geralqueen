import { ArrowDown, ArrowRight, BookOpenCheck, Check, ChevronRight, KeyRound, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageSeo from '../components/PageSeo.jsx'
import PortalHeader from '../components/PortalHeader.jsx'
import SiteFooter from '../components/SiteFooter.jsx'

const benefits = [
  { icon: ShieldCheck, title: 'Secure by design', text: 'Private student records, protected logins, and verified result PINs.' },
  { icon: BookOpenCheck, title: 'A fuller picture', text: 'Academic progress and the personal growth behind every grade.' },
  { icon: Sparkles, title: 'Ready when you are', text: 'Purchase a PIN and view a published result from any device.' },
]
const pinPrice = Number(import.meta.env.VITE_PIN_PRICE || 1000)
const formattedPinPrice = new Intl.NumberFormat('en-NG').format(pinPrice)
const flutterwaveEnabled = import.meta.env.VITE_FLW_ENABLED === 'true' && Boolean(import.meta.env.VITE_FLW_PUBLIC_KEY)

export default function LandingPage() {
  return <div className="landing-page">
    <PageSeo
      title="A confident start for every child"
      description="Discover Geralqueen International School in Mgbirichi, Imo State: purposeful learning, a caring school community, and a secure family results portal."
      schoolSchema
    />
    <PortalHeader />
    <main>
      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> A SCHOOL BUILT AROUND YOUR CHILD</div>
          <h1>The best choice<br /><em>for their future.</em></h1>
          <p>Give your child a confident beginning: purposeful learning, a caring school community, and the space to grow from cradle to crown.</p>
          <div className="hero-buttons">
            <Link to="/check-result" className="button button-primary">Check a result <ArrowRight size={17} /></Link>
            <Link to="/login?role=student" className="button button-light">{flutterwaveEnabled ? 'Buy a result PIN' : 'Student & parent login'} <KeyRound size={17} /></Link>
          </div>
          <div className="hero-note"><span className="avatar-stack"><i>G</i><i>Q</i><i>+</i></span><span>A thoughtful choice for every child's next chapter.</span></div>
        </div>
        <div className="hero-art">
          <div className="art-sun" />
          <div className="art-caption"><span className="caption-line" /> OUR PROMISE <b>From cradle to crown</b></div>
          <div className="art-tower">
            <div className="tower-top"><div className="tower-roof" /><span>G</span></div>
            <div className="tower-body"><i /><i /><i /><i /><i /><i /></div>
            <div className="tower-door" />
          </div>
          <div className="art-steps"><span>LEARN</span><span>GROW</span><span>LEAD</span></div>
          <div className="floating-note"><span className="note-icon"><BookOpenCheck size={18} /></span><span><b>Progress with purpose</b><small>Every step matters here.</small></span></div>
          <div className="art-grain" />
        </div>
        <a href="#our-school" className="scroll-cue"><ArrowDown size={15} /> EXPLORE THE PORTAL</a>
      </section>
      <section className="benefit-section" id="our-school">
        <div className="section-lead"><div className="eyebrow">WHY FAMILIES CHOOSE GERALQUEEN</div><h2>A strong foundation.<br /><em>A brighter horizon.</em></h2><Link className="inline-link" to="/about">Get to know our school <ArrowRight size={15} /></Link></div>
        <div className="benefit-list">{benefits.map(({ icon: Icon, title, text }, index) =>
          <div className="benefit-item" key={title}><span className="benefit-index">0{index + 1}</span><span className="benefit-icon"><Icon size={20} /></span><div><h3>{title}</h3><p>{text}</p></div><ChevronRight size={17} className="benefit-arrow" /></div>)}
        </div>
      </section>
      <section className="access-section">
        <div className="access-copy"><div className="eyebrow eyebrow-gold">YOUR PORTAL, YOUR WAY</div><h2>One school.<br />Two perspectives.</h2><p>Families can follow progress at home. Staff can spend more time helping students thrive.</p></div>
        <div className="access-cards">
          <Link to="/login?role=student" className="access-card access-student"><span className="access-number">01 / FAMILY</span><span className="access-symbol">01</span><h3>Student &amp; Parent</h3><p>Buy result PINs, check published reports, and celebrate the progress made along the way.</p><span className="access-link">Enter family portal <ArrowRight size={16} /></span></Link>
          <Link to="/login?role=staff" className="access-card access-staff"><span className="access-number">02 / SCHOOL</span><span className="access-symbol">02</span><h3>Staff &amp; Teachers</h3><p>Manage student records, capture assessment, and publish thoughtful term reports.</p><span className="access-link">Enter staff portal <ArrowRight size={16} /></span></Link>
        </div>
      </section>
      <section className="pin-section">
        <div><span className="eyebrow">SIMPLE, SECURE ACCESS</span><h2>One PIN. A clearer picture.</h2><p>Each result PIN is tied to a term and session. Your PIN can be used up to three times and is bound to the first admission number entered.</p><ul><li><Check size={16} /> {flutterwaveEnabled ? 'Protected by a verified payment' : 'Existing PINs still work for result checks'}</li><li><Check size={16} /> View and print the full report card</li></ul></div>
        <div className="price-card"><span className="price-label">RESULT ACCESS PIN</span><div className="price">{flutterwaveEnabled ? <>₦{formattedPinPrice} <small>/ PIN</small></> : 'TEMPORARILY PAUSED'}</div><p>{flutterwaveEnabled ? 'Secure online checkout · up to 3 checks' : 'New PIN purchases are temporarily unavailable. Student and staff portal access remains open.'}</p><Link className="button button-primary" to="/login?role=student">{flutterwaveEnabled ? 'Get your PIN' : 'Open student portal'} <ArrowRight size={16} /></Link>{flutterwaveEnabled && <span className="price-lock"><ShieldCheck size={14} /> Secure checkout via Flutterwave</span>}</div>
      </section>
    </main>
    <SiteFooter />
  </div>
}
