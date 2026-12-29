import SchoolCrest from './SchoolCrest.jsx'

const groups = [
  ['cognitive', 'Cognitive Development'],
  ['affective', 'Affective Development'],
  ['psychomotor', 'Psychomotor Development'],
]

const ratingLabels = {
  cognitive: ['Attentiveness', 'Understanding', 'Creativity', 'Communication'],
  affective: ['Punctuality', 'Cooperation', 'Self-control', 'Relationship'],
  psychomotor: ['Handwriting', 'Sports', 'Neatness', 'Practical skills'],
}

function RatingTable({ data, group, title }) {
  return <div className="rating-card">
    <h4>{title}</h4>
    <table><thead><tr><th>Attribute</th><th>Score</th></tr></thead>
      <tbody>{ratingLabels[group].map((label) => <tr key={label}>
        <td>{label}</td><td>{data?.[group]?.[label.toLowerCase().replace(/[\s-]+/g, '_')] ?? '—'}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

export default function ReportCardTemplate({ result }) {
  if (!result) return null
  const schoolAddress = import.meta.env.VITE_SCHOOL_ADDRESS
  const schoolPhone = import.meta.env.VITE_SCHOOL_PHONE
  const attendance = result.attendance || {}
  const subjects = Array.isArray(result.subjects) ? result.subjects : []
  const total = subjects.reduce((sum, item) => sum + Number(item.total || 0), 0)
  const avg = result.overall_average ?? (subjects.length ? total / subjects.length : 0)
  return <article className="report-card" id="report-card">
    <header className="report-head">
      <SchoolCrest className="report-crest" alt="Geralqueen International School crest" />
      <div>
        <div className="report-motto">FROM CRADLE TO CROWN</div>
        <h1>GERALQUEEN INTERNATIONAL SCHOOL</h1>
        <p>Excellence in learning · Character for life</p>
        {(schoolAddress || schoolPhone) && <small>{[schoolAddress, schoolPhone].filter(Boolean).join(' · ')}</small>}
      </div>
      <div className="passport-frame">{result.passport_url ? <img src={result.passport_url} alt="Student passport" /> : <span>STUDENT<br />PHOTO</span>}</div>
    </header>
    <h2 className="report-title">STUDENT PROGRESS REPORT</h2>
    <section className="student-strip">
      <div><small>STUDENT NAME</small><strong>{result.full_name}</strong></div>
      <div><small>ADMISSION NO.</small><strong>{result.admission_no}</strong></div>
      <div><small>CLASS / SECTION</small><strong>{result.class_name} · {result.section}</strong></div>
      <div><small>AGE</small><strong>{result.age ?? '—'}</strong></div>
      <div><small>ACADEMIC SESSION</small><strong>{result.session}</strong></div>
      <div><small>TERM</small><strong>{result.term}</strong></div>
    </section>
    <section className="report-section">
      <h3>SECTION A · ACADEMIC PERFORMANCE</h3>
      <table className="academic-table">
        <thead><tr><th>SUBJECT</th><th>CA1<br />(20)</th><th>CA2<br />(20)</th><th>EXAM<br />(60)</th><th>TOTAL<br />(100)</th><th>GRADE</th><th>POS.</th><th>TEACHER'S REMARK</th></tr></thead>
        <tbody>{subjects.map((subject, index) => <tr key={`${subject.subject}-${index}`}>
          <td>{subject.subject}</td><td>{subject.ca1}</td><td>{subject.ca2}</td><td>{subject.exam}</td>
          <td>{subject.total}</td><td>{subject.grade}</td><td>{subject.position ?? '—'}</td><td>{subject.remark}</td>
        </tr>)}
          <tr className="summary-row"><td>TOTAL / AVERAGE</td><td colSpan="3">{subjects.length} subjects</td><td>{total}</td><td colSpan="3">{Number(avg).toFixed(2)}% overall average</td></tr>
        </tbody>
      </table>
    </section>
    <section className="report-section">
      <h3>SECTION B · COGNITIVE, AFFECTIVE &amp; PSYCHOMOTOR DEVELOPMENT</h3>
      <div className="rating-grid">{groups.map(([group, title]) => <RatingTable key={group} data={result.ratings} group={group} title={title} />)}</div>
      <p className="rating-legend"><strong>Rating key:</strong> 5 — Excellent · 4 — Very good · 3 — Good · 2 — Fair · 1 — Needs support</p>
    </section>
    <section className="report-section">
      <h3>SECTION C · ATTENDANCE, CONDUCT &amp; GENERAL REMARKS</h3>
      <div className="attendance-grid">
        <div><small>DAYS OPENED</small><strong>{attendance.days_opened ?? '—'}</strong></div>
        <div><small>PRESENT</small><strong>{attendance.present ?? '—'}</strong></div>
        <div><small>ABSENT</small><strong>{attendance.absent ?? '—'}</strong></div>
        <div><small>ATTENDANCE</small><strong>{attendance.percent ?? 0}%</strong></div>
        <div><small>CLASS POSITION</small><strong>{result.class_position ?? '—'}</strong></div>
        <div><small>OVERALL AVERAGE</small><strong>{Number(avg).toFixed(2)}%</strong></div>
      </div>
      <div className="remarks-grid">
        <div><small>CLASS TEACHER'S REMARK</small><p>{result.teacher_remark || '—'}</p></div>
        <div><small>HEAD OF SCHOOL'S REMARK</small><p>{result.head_remark || '—'}</p></div>
      </div>
      <div className="promotion-row"><strong>PROMOTION STATUS</strong>{['Promoted', 'Promoted on trial', 'Repeat'].map((status) =>
        <span key={status} className="check-option"><i>{result.promotion_status === status ? '✓' : ''}</i>{status}</span>)}</div>
      <p className="next-term">Next term begins: <strong>{result.next_term_begins ? new Date(`${result.next_term_begins}T00:00:00`).toLocaleDateString() : '—'}</strong></p>
    </section>
    <footer className="signature-grid">
      <div><span className="signature-line" />Class Teacher</div><div><span className="signature-line" />Head of School / Stamp</div>
      <div className="guardian-line"><span className="signature-line" />Parent / Guardian remark &amp; signature</div>
    </footer>
    <div className="report-footnote">GERALQUEEN INTERNATIONAL SCHOOL · Learning today, leading tomorrow</div>
  </article>
}
