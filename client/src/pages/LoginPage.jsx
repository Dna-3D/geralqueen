import { useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import PageSeo from '../components/PageSeo.jsx'
import SchoolCrest from '../components/SchoolCrest.jsx'
import SiteFooter from '../components/SiteFooter.jsx'

export default function LoginPage() {
  const [params] = useSearchParams()
  const [role, setRole] = useState(params.get('role') === 'staff' ? 'staff' : 'student')
  const [register, setRegister] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  async function submit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const form = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      const result = await login({ ...form, role }, register)
      navigate(result.user.role === 'student' ? '/student' : '/staff')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }
  return <div className="auth-page-shell">
    <PageSeo
    title="Student, Parent & Staff Login"
    description="Sign in to the Geralqueen International School portal to manage school services or access student and parent results."
    noIndex
    />
    <main className="auth-page">
    <div className="auth-side">
      <Link to="/" className="auth-back"><ArrowLeft size={16} /> Back to Geralqueen</Link>
    <div className="auth-brand"><SchoolCrest className="brand-crest" /><span><b>GERALQUEEN</b><small>INTERNATIONAL SCHOOL</small></span></div>
      <div className="auth-message"><span className="eyebrow eyebrow-gold">FROM CRADLE TO CROWN</span><h1>Every learner<br />has a story<br /><em>worth celebrating.</em></h1><p>A secure place for the people who make that story possible.</p></div>
      <div className="auth-side-bottom"><span>01</span> LEARN WITH INTENTION <i /> GROW WITH CONFIDENCE</div>
    </div>
    <section className="auth-form-side">
      <Link className="mobile-auth-back" to="/"><ArrowLeft size={16} /> Home</Link>
      <div className="auth-form-wrap">
        <span className="form-kicker"><LockKeyhole size={15} /> SECURE SCHOOL PORTAL</span>
        <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
        <p className="auth-subtitle">{register ? 'Join your Geralqueen portal to keep your school community connected.' : 'Sign in to continue to your school community.'}</p>
        <div className="role-switch" role="tablist" aria-label="Account type">
          <button type="button" className={role === 'student' ? 'active' : ''} onClick={() => setRole('student')} role="tab">Student / Parent</button>
          <button type="button" className={role === 'staff' ? 'active' : ''} onClick={() => setRole('staff')} role="tab">Staff</button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          <label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>
          {register && role === 'student' && <label>Student admission number<input name="admission_no" required placeholder="As provided by the school" /></label>}
          {register && role === 'staff' && <label>Staff invitation code<input name="invite_code" type="password" required /></label>}
          <label>Password<span className="password-wrap"><input name="password" type={showPassword ? 'text' : 'password'} required minLength="8" autoComplete={register ? 'new-password' : 'current-password'} placeholder="At least 8 characters" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
          <input type="hidden" name="role" value={role} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" disabled={loading}>{loading ? 'Please wait…' : <>{register ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></>}</button>
        </form>
        <p className="auth-toggle">{register ? 'Already have a portal account?' : 'New to the portal?'} <button onClick={() => { setRegister(!register); setError('') }}>{register ? 'Sign in' : 'Create an account'}</button></p>
        <div className="auth-security"><LockKeyhole size={14} /> Your account and student records are protected.</div>
      </div>
      <span className="auth-copyright">© {new Date().getFullYear()} Geralqueen International School</span>
    </section>
  </main><SiteFooter /></div>
}
