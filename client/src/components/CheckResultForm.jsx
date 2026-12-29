import { useState } from 'react'
import { ArrowRight, LoaderCircle, LockKeyhole } from 'lucide-react'
import { api } from '../lib/api.js'
import ReportCardTemplate from './ReportCardTemplate.jsx'

export default function CheckResultForm() {
  const [form, setForm] = useState({ admission_no: '', session: '', term: 'First Term', pin_code: '' })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  function update(event) { setForm({ ...form, [event.target.name]: event.target.value }) }
  async function submit(event) {
    event.preventDefault()
    setError('')
    setResult(null)
    setLoading(true)
    try {
      const response = await api('/pins/check-result', { method: 'POST', body: form })
      setResult(response.result)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }
  return <div className="checker-wrap">
    <div className="checker-card">
      <div className="checker-title"><span className="feature-icon"><LockKeyhole size={19} /></span><div><h2>Check a result</h2><p>Enter the details printed on your result PIN.</p></div></div>
      <form className="form-grid" onSubmit={submit}>
        <label>Admission number<input required name="admission_no" value={form.admission_no} onChange={update} placeholder="e.g. GQ/2025/014" /></label>
        <label>Academic session<input required name="session" value={form.session} onChange={update} placeholder="2025/2026" /></label>
        <label>Term<select name="term" value={form.term} onChange={update}><option>First Term</option><option>Second Term</option><option>Third Term</option></select></label>
        <label>12-digit PIN<input required minLength="12" maxLength="12" inputMode="numeric" name="pin_code" value={form.pin_code} onChange={update} placeholder="Enter your PIN" /></label>
        <button className="button button-primary submit-button" disabled={loading}>{loading ? <LoaderCircle className="spin" size={18} /> : <>View report card <ArrowRight size={17} /></>}</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
    {result && <div className="result-view">
      <div className="result-actions"><div><span className="eyebrow">PUBLISHED REPORT</span><h2>{result.full_name}</h2></div>
        <button className="button button-primary" onClick={() => window.print()}>Download PDF / Print</button>
      </div>
      <ReportCardTemplate result={result} />
    </div>}
  </div>
}
