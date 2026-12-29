import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpenCheck, Check, ChevronDown, CirclePlus, FileUp, LoaderCircle, Pencil, Save, Search, Settings2, Upload, Users, X } from 'lucide-react'
import PortalHeader from '../components/PortalHeader.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/AuthContext.jsx'
import PageSeo from '../components/PageSeo.jsx'
import SiteFooter from '../components/SiteFooter.jsx'

const presets = {
  Nursery: ['Literacy', 'Numeracy', 'Creative Arts', 'Knowledge & Understanding', 'Physical Development', 'Personal & Social'],
  Primary: ['English Language', 'Mathematics', 'Basic Science', 'Social Studies', 'Civic Education', 'Computer Studies', 'Creative Arts'],
  JSS: ['English Language', 'Mathematics', 'Basic Science', 'Basic Technology', 'Social Studies', 'Civic Education', 'Business Studies', 'Computer Studies'],
  SSS: ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics', 'Economics', 'Government', 'Literature in English'],
}
const ratingLabels = {
  cognitive: ['attentiveness', 'understanding', 'creativity', 'communication'],
  affective: ['punctuality', 'cooperation', 'self_control', 'relationship'],
  psychomotor: ['handwriting', 'sports', 'neatness', 'practical_skills'],
}
const initialStudent = { admission_no: '', full_name: '', class_name: '', section: 'Primary', age: '' }
const initialResult = {
  admission_no: '', term: 'First Term', session: '', section: 'Primary',
  subjects: [], ratings: { cognitive: {}, affective: {}, psychomotor: {} },
  attendance: { days_opened: 0, present: 0, absent: 0 },
  teacher_remark: '', head_remark: '', promotion_status: '', next_term_begins: '', is_published: false,
}

export default function StaffDashboard() {
  const { user } = useAuth()
  const [students, setStudents] = useState([])
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [modalStudent, setModalStudent] = useState(null)
  const [studentModalOpen, setStudentModalOpen] = useState(false)
  const [studentForm, setStudentForm] = useState(initialStudent)
  const [passport, setPassport] = useState(null)
  const [savingStudent, setSavingStudent] = useState(false)
  const [entry, setEntry] = useState(initialResult)
  const [savingResult, setSavingResult] = useState(false)
  const [importing, setImporting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [studentData, resultData] = await Promise.all([api('/students'), api('/results')])
      setStudents(studentData.students)
      setResults(resultData.results)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    let active = true
    async function loadInitialData() {
      try {
        const [studentData, resultData] = await Promise.all([api('/students'), api('/results')])
        if (active) {
          setStudents(studentData.students)
          setResults(resultData.results)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadInitialData()
    return () => { active = false }
  }, [])

  const visibleStudents = useMemo(() => students.filter((student) =>
    `${student.full_name} ${student.admission_no} ${student.class_name}`.toLowerCase().includes(query.toLowerCase())), [students, query])
  const total = entry.subjects.reduce((sum, subject) => sum + Number(subject.ca1 || 0) + Number(subject.ca2 || 0) + Number(subject.exam || 0), 0)
  const average = entry.subjects.length ? total / entry.subjects.length : 0
  const grade = average >= 75 ? 'A' : average >= 65 ? 'B' : average >= 55 ? 'C' : average >= 45 ? 'D' : average >= 40 ? 'E' : 'F'

  function startCreate() {
    setModalStudent(null)
    setStudentModalOpen(true)
    setStudentForm(initialStudent)
    setPassport(null)
    setError('')
  }
  function startEdit(student) {
    setModalStudent(student.admission_no)
    setStudentModalOpen(true)
    setStudentForm({ ...student, age: student.age ?? '' })
    setPassport(null)
    setError('')
  }
  async function saveStudent(event) {
    event.preventDefault()
    setSavingStudent(true)
    setError('')
    try {
      const data = { ...studentForm, age: studentForm.age ? Number(studentForm.age) : null }
      const path = modalStudent ? `/students/${encodeURIComponent(modalStudent)}` : '/students'
      const saved = await api(path, { method: modalStudent ? 'PATCH' : 'POST', body: data })
      if (passport) {
        const upload = new FormData()
        upload.append('passport', passport)
        await api(`/students/${encodeURIComponent(saved.student.admission_no)}/passport`, { method: 'POST', body: upload })
      }
      setNotice(modalStudent ? 'Student details updated.' : 'Student record created.')
      setModalStudent(null)
      setStudentModalOpen(false)
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingStudent(false)
    }
  }
  function selectStudent(admissionNo) {
    const student = students.find((item) => item.admission_no === admissionNo)
    const existing = results.find((item) => item.admission_no === admissionNo && item.term === entry.term && item.session === entry.session)
    if (existing) {
      setEntry({
        ...initialResult, ...existing, admission_no: admissionNo, section: student?.section || existing.section,
        subjects: existing.subjects || [],
        attendance: existing.attendance || initialResult.attendance,
        ratings: existing.ratings || initialResult.ratings,
        next_term_begins: existing.next_term_begins ? String(existing.next_term_begins).slice(0, 10) : '',
      })
    } else {
      setEntry({
        ...initialResult, admission_no: admissionNo, section: student?.section || 'Primary',
        subjects: presets[student?.section || 'Primary'].map((subject) => ({ subject, ca1: 0, ca2: 0, exam: 0 })),
      })
    }
  }
  function updateSubject(index, key, value) {
    setEntry((current) => ({ ...current, subjects: current.subjects.map((subject, i) => i === index ? { ...subject, [key]: key === 'subject' ? value : Number(value) } : subject) }))
  }
  async function saveResult(event) {
    event.preventDefault()
    setSavingResult(true)
    setError('')
    try {
      const result = await api('/results', { method: 'POST', body: entry })
      setNotice(`Result saved for ${result.result.full_name}.`)
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingResult(false)
    }
  }
  async function importCsv(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setImporting(true)
    setError('')
    try {
      const result = await api('/results/import', { method: 'POST', body: { csv: await file.text() } })
      setNotice(`Imported ${result.imported} subject rows across ${result.admissions.length} student result(s).`)
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setImporting(false)
      event.target.value = ''
    }
  }
  function updateEntry(name, value) { setEntry((current) => ({ ...current, [name]: value })) }

  return <div className="portal-shell">
    <PageSeo title="Staff Portal" description="Manage Geralqueen International School student records, assessments, and term reports." noIndex />
    <PortalHeader portal />
    <main className="dashboard-main staff-main">
      <div className="dashboard-heading">
        <div><span className="eyebrow">STAFF WORKSPACE · {user?.role?.toUpperCase()}</span><h1>Make room for <em>every success.</em></h1><p>Students, assessments, and the details that show how far they’ve come.</p></div>
        <button className="button button-primary" onClick={startCreate}><CirclePlus size={17} /> Add student</button>
      </div>
      {(error || notice) && <div className={`feedback-banner ${error ? 'feedback-error' : ''}`} role="status">{error || notice}<button onClick={() => { setError(''); setNotice('') }} aria-label="Dismiss"><X size={15} /></button></div>}
      <div className="staff-stats">
        <div className="stat-panel"><span className="stat-icon"><Users size={18} /></span><small>STUDENT RECORDS</small><strong>{loading ? '—' : students.length}</strong><span>Across all school sections</span></div>
        <div className="stat-panel"><span className="stat-icon stat-gold"><BookOpenCheck size={18} /></span><small>TERM RESULTS</small><strong>{loading ? '—' : results.length}</strong><span>{results.filter((result) => result.is_published).length} currently published</span></div>
        <div className="stat-panel stat-callout"><span className="eyebrow">ASSESSMENT WORKSPACE</span><strong>Capture the whole picture.</strong><span>Academic, personal and attendance records in one place.</span></div>
      </div>
      <section className="panel student-roster">
        <div className="panel-heading"><span className="panel-icon"><Users size={19} /></span><div><h2>Student records</h2><p>Maintain student details and passport photographs.</p></div>
          <label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find student" /></label>
        </div>
        {loading ? <div className="empty-state"><LoaderCircle className="spin" size={20} /> Loading student records…</div> : <div className="table-scroll"><table className="data-table"><thead><tr><th>STUDENT</th><th>ADMISSION NO.</th><th>CLASS</th><th>SECTION</th><th>AGE</th><th /></tr></thead>
          <tbody>{visibleStudents.map((student) => <tr key={student.admission_no}><td><span className="roster-person">{student.passport_url ? <img src={student.passport_url} alt="" /> : <i>{student.full_name.split(' ').map((word) => word[0]).slice(0, 2).join('')}</i>}<b>{student.full_name}</b></span></td><td>{student.admission_no}</td><td>{student.class_name}</td><td><span className="section-badge">{student.section}</span></td><td>{student.age ?? '—'}</td><td><button className="icon-button" title="Edit student" onClick={() => startEdit(student)}><Pencil size={15} /></button></td></tr>)}</tbody>
        </table>{!visibleStudents.length && <div className="empty-state">No student records match your search.</div>}</div>}
      </section>

      <section className="panel result-workspace">
        <div className="workspace-heading"><div><div className="panel-heading"><span className="panel-icon"><BookOpenCheck size={19} /></span><div><h2>Result &amp; assessment entry</h2><p>Scores calculate on save; published reports become available to families.</p></div></div></div>
          <label className="button button-outline csv-button"><FileUp size={16} />{importing ? 'Importing…' : 'Import CSV'}<input type="file" accept=".csv,text/csv" onChange={importCsv} disabled={importing} /></label>
        </div>
        <form onSubmit={saveResult}>
          <div className="entry-meta">
            <label>Student<select required value={entry.admission_no} onChange={(event) => selectStudent(event.target.value)}><option value="">Select a student…</option>{students.map((student) => <option key={student.admission_no} value={student.admission_no}>{student.full_name} · {student.admission_no}</option>)}</select></label>
            <label>Session<input required value={entry.session} onChange={(event) => updateEntry('session', event.target.value)} placeholder="2025/2026" /></label>
            <label>Term<select value={entry.term} onChange={(event) => updateEntry('term', event.target.value)}><option>First Term</option><option>Second Term</option><option>Third Term</option></select></label>
            <label>Section<select value={entry.section} onChange={(event) => {
              const section = event.target.value
              setEntry((current) => ({ ...current, section, subjects: presets[section].map((subject) => ({ subject, ca1: 0, ca2: 0, exam: 0 })) }))
            }}><option>Nursery</option><option>Primary</option><option>JSS</option><option>SSS</option></select></label>
          </div>
          <div className="score-title"><div><h3>Academic performance</h3><span>CA1 and CA2 up to 20 · Exam up to 60</span></div><button type="button" className="text-button" onClick={() => setEntry((current) => ({ ...current, subjects: [...current.subjects, { subject: '', ca1: 0, ca2: 0, exam: 0 }] }))}><CirclePlus size={15} /> Add subject</button></div>
          <div className="score-table-wrap"><table className="score-table"><thead><tr><th>SUBJECT</th><th>CA1 / 20</th><th>CA2 / 20</th><th>EXAM / 60</th><th>TOTAL</th><th>GRADE</th><th /></tr></thead>
            <tbody>{entry.subjects.map((subject, index) => {
              const subjectTotal = Number(subject.ca1 || 0) + Number(subject.ca2 || 0) + Number(subject.exam || 0)
              const subjectGrade = subjectTotal >= 75 ? 'A' : subjectTotal >= 65 ? 'B' : subjectTotal >= 55 ? 'C' : subjectTotal >= 45 ? 'D' : subjectTotal >= 40 ? 'E' : 'F'
              return <tr key={index}><td><input aria-label="Subject" value={subject.subject} onChange={(event) => updateSubject(index, 'subject', event.target.value)} placeholder="Subject name" required /></td>
                <td><input type="number" min="0" max="20" value={subject.ca1} onChange={(event) => updateSubject(index, 'ca1', event.target.value)} /></td>
                <td><input type="number" min="0" max="20" value={subject.ca2} onChange={(event) => updateSubject(index, 'ca2', event.target.value)} /></td>
                <td><input type="number" min="0" max="60" value={subject.exam} onChange={(event) => updateSubject(index, 'exam', event.target.value)} /></td>
                <td className="total-cell">{subjectTotal}</td><td><span className={`grade grade-${subjectGrade}`}>{subjectGrade}</span></td>
                <td><button type="button" className="icon-button remove-subject" onClick={() => setEntry((current) => ({ ...current, subjects: current.subjects.filter((_, i) => i !== index) }))} aria-label={`Remove ${subject.subject || 'subject'}`}><X size={15} /></button></td></tr>
            })}</tbody></table>
          </div>
          <div className="average-preview"><span>CLASS PERFORMANCE PREVIEW</span><b>{entry.subjects.length} subjects</b><b>{average.toFixed(1)}% average</b><span className={`grade grade-${grade}`}>{grade}</span></div>
          <div className="entry-lower">
            <section><div className="score-title"><div><h3>Development ratings</h3><span>Score each attribute from 1 to 5</span></div></div>
              <div className="ratings-editor">{Object.entries(ratingLabels).map(([group, labels]) => <div className="rating-group" key={group}><b>{group}</b>{labels.map((label) => <label key={label}>{label.replaceAll('_', ' ')}<select value={entry.ratings?.[group]?.[label] ?? ''} onChange={(event) => setEntry((current) => ({ ...current, ratings: { ...current.ratings, [group]: { ...current.ratings[group], [label]: Number(event.target.value) } } }))}><option value="">—</option>{[1, 2, 3, 4, 5].map((score) => <option key={score}>{score}</option>)}</select></label>)}</div>)}</div>
            </section>
            <section><div className="score-title"><div><h3>Attendance</h3><span>Whole number of school days</span></div></div>
              <div className="attendance-editor">{['days_opened', 'present', 'absent'].map((field) => <label key={field}>{field.replace('_', ' ')}<input type="number" min="0" value={entry.attendance[field]} onChange={(event) => setEntry((current) => ({ ...current, attendance: { ...current.attendance, [field]: Number(event.target.value) } }))} /></label>)}</div>
            </section>
          </div>
          <div className="remarks-editor">
            <label>Class teacher remark<textarea rows="2" value={entry.teacher_remark} onChange={(event) => updateEntry('teacher_remark', event.target.value)} placeholder="A thoughtful note on the student's term…" /></label>
            <label>Head of school remark<textarea rows="2" value={entry.head_remark} onChange={(event) => updateEntry('head_remark', event.target.value)} placeholder="School leadership comment…" /></label>
            <label>Promotion status<select value={entry.promotion_status} onChange={(event) => updateEntry('promotion_status', event.target.value)}><option value="">Choose status…</option><option>Promoted</option><option>Promoted on trial</option><option>Repeat</option></select></label>
            <label>Next term begins<input type="date" value={entry.next_term_begins || ''} onChange={(event) => updateEntry('next_term_begins', event.target.value)} /></label>
          </div>
          <div className="publish-bar"><label className="publish-toggle"><input type="checkbox" checked={entry.is_published} onChange={(event) => updateEntry('is_published', event.target.checked)} /><span><Check size={13} /></span><b>Publish result</b><small>Allow families to view it with a valid PIN</small></label>
            <button className="button button-primary" disabled={savingResult || !entry.admission_no}>{savingResult ? <><LoaderCircle className="spin" size={17} /> Saving…</> : <><Save size={16} /> Save assessment</>}</button>
          </div>
        </form>
      </section>
      <section className="panel recent-results"><div className="panel-heading"><span className="panel-icon"><Settings2 size={19} /></span><div><h2>Recent result records</h2><p>Published status and the latest results entered.</p></div><ChevronDown size={16} /></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>STUDENT</th><th>CLASS</th><th>TERM / SESSION</th><th>AVERAGE</th><th>STATUS</th></tr></thead><tbody>{results.slice(0, 10).map((result) => <tr key={`${result.admission_no}-${result.term}-${result.session}`}><td><b>{result.full_name}</b><small className="table-sub">{result.admission_no}</small></td><td>{result.class_name}</td><td>{result.term}<small className="table-sub">{result.session}</small></td><td>{Number(result.overall_average).toFixed(1)}%</td><td><span className={`publish-badge ${result.is_published ? 'is-published' : ''}`}>{result.is_published ? 'Published' : 'Draft'}</span></td></tr>)}</tbody></table></div>
      </section>
      <p className="csv-help">CSV import columns: <code>admission_no,term,session,section,subject,ca1,ca2,exam,days_opened,present,absent</code>. One row per subject. Imported results remain drafts.</p>
    </main>
    <SiteFooter />

    {studentModalOpen ? <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) { setStudentForm(initialStudent); setModalStudent(null); setStudentModalOpen(false) } }}>
      <section className="student-modal" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
        <div className="modal-heading"><div><span className="eyebrow">STUDENT DIRECTORY</span><h2 id="student-modal-title">{modalStudent ? 'Edit student record' : 'Add a student'}</h2></div><button className="icon-button" onClick={() => { setStudentForm(initialStudent); setModalStudent(null); setStudentModalOpen(false) }} aria-label="Close"><X size={18} /></button></div>
        <form onSubmit={saveStudent} className="modal-form">
          <label>Student full name<input required value={studentForm.full_name} onChange={(event) => setStudentForm({ ...studentForm, full_name: event.target.value })} /></label>
          <label>Admission number<input required disabled={Boolean(modalStudent)} value={studentForm.admission_no} onChange={(event) => setStudentForm({ ...studentForm, admission_no: event.target.value })} /></label>
          <div className="form-grid-two"><label>Class<input required value={studentForm.class_name} onChange={(event) => setStudentForm({ ...studentForm, class_name: event.target.value })} placeholder="e.g. Primary 4" /></label><label>Section<select value={studentForm.section} onChange={(event) => setStudentForm({ ...studentForm, section: event.target.value })}><option>Nursery</option><option>Primary</option><option>JSS</option><option>SSS</option></select></label></div>
          <label>Age<input type="number" min="2" max="25" value={studentForm.age} onChange={(event) => setStudentForm({ ...studentForm, age: event.target.value })} /></label>
          <label className="upload-field"><span><Upload size={16} /> Passport photograph</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPassport(event.target.files?.[0] || null)} /><small>{passport?.name || 'JPEG, PNG or WebP · maximum 4 MB'}</small></label>
          {error && <p className="form-error">{error}</p>}
          <button className="button button-primary full-button" disabled={savingStudent}>{savingStudent ? <><LoaderCircle className="spin" size={16} /> Saving…</> : <><Save size={16} /> {modalStudent ? 'Save changes' : 'Create student'}</>}</button>
        </form>
      </section>
    </div> : null}
  </div>
}
