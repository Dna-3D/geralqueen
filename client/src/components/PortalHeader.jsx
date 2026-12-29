import { ArrowRight, GraduationCap, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'

export default function PortalHeader({ portal = false }) {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  return <header className={`site-header ${portal ? 'portal-header' : ''}`}>
    <Link to="/" className="brand">
      <span className="brand-mark"><GraduationCap size={23} strokeWidth={2.2} /></span>
      <span><b>GERALQUEEN</b><small>INTERNATIONAL SCHOOL</small></span>
    </Link>
    <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
    <nav className={open ? 'nav-open' : ''}>
      {portal ? <>
        <span className="nav-identity">{user?.email}</span>
        <button className="button button-outline button-small" onClick={logout}>Sign out <LogOut size={15} /></button>
      </> : <>
        <Link to="/about" onClick={() => setOpen(false)}>About us</Link>
        <Link to="/check-result" onClick={() => setOpen(false)}>Check results</Link>
        <Link className="button button-primary button-small" to="/login">Portal login <ArrowRight size={16} /></Link>
      </>}
    </nav>
  </header>
}
