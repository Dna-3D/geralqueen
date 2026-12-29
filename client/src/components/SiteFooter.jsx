import { ArrowRight, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import SchoolCrest from './SchoolCrest.jsx'

export default function SiteFooter() {
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand">
        <Link to="/" className="brand footer-brand-link">
          <SchoolCrest className="brand-crest" />
          <span><b>GERALQUEEN</b><small>INTERNATIONAL SCHOOL</small></span>
        </Link>
        <p>From cradle to crown — nurturing curious minds, confident learners, and kind citizens.</p>
        <span className="footer-motto">LEARN WITH PURPOSE. GROW WITH CONFIDENCE.</span>
      </div>
      <div className="footer-links">
        <h2>Explore</h2>
        <Link to="/">Home</Link>
        <Link to="/about">About the school</Link>
        <Link to="/check-result">Check results</Link>
      </div>
      <div className="footer-links">
        <h2>School portal</h2>
        <Link to="/login?role=student">Student &amp; parent login</Link>
        <Link to="/login?role=staff">Staff login</Link>
        <Link to="/login?role=student">Buy a result PIN <ArrowRight size={13} /></Link>
      </div>
      <div className="footer-contact">
        <h2>Visit or call</h2>
        <p><MapPin size={16} /><span>Along Port Harcourt Road, Summarecon Bus Stop, Mgbirichi, Ohaji, Imo State</span></p>
        <a href="tel:07063167125"><Phone size={16} /><span>07063167125</span></a>
      </div>
    </div>
    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} Geralqueen International School</span>
      <span>Made for every learner, every family, every future.</span>
    </div>
  </footer>
}
