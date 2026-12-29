import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import CheckResultForm from '../components/CheckResultForm.jsx'
import PageSeo from '../components/PageSeo.jsx'
import PortalHeader from '../components/PortalHeader.jsx'
import SiteFooter from '../components/SiteFooter.jsx'

export default function CheckPage() {
  return <div className="portal-shell"><PortalHeader />
    <PageSeo
      title="Check Student Results"
      description="Securely check a published Geralqueen International School student report card using the student admission number and term PIN."
    />
    <main className="public-check-page">
      <Link to="/" className="back-link"><ArrowLeft size={16} /> Back to home</Link>
      <span className="eyebrow">FAMILY PORTAL · RESULTS</span>
      <h1>Your progress,<br /><em>beautifully in view.</em></h1>
      <p className="check-intro">Enter your student details and term PIN to securely access a published report card.</p>
      <CheckResultForm />
    </main>
    <SiteFooter />
  </div>
}
