export function gradeFor(total) {
  if (total >= 75) return { grade: 'A', remark: 'Excellent' }
  if (total >= 65) return { grade: 'B', remark: 'Very good' }
  if (total >= 55) return { grade: 'C', remark: 'Good' }
  if (total >= 45) return { grade: 'D', remark: 'Fair' }
  if (total >= 40) return { grade: 'E', remark: 'Pass' }
  return { grade: 'F', remark: 'Needs improvement' }
}

export function normalizeSubjects(subjects) {
  if (!Array.isArray(subjects) || subjects.length < 1 || subjects.length > 30) {
    throw new Error('Provide between 1 and 30 subjects.')
  }
  return subjects.map((item) => {
    const subject = String(item.subject ?? '').trim()
    const ca1 = Number(item.ca1)
    const ca2 = Number(item.ca2)
    const exam = Number(item.exam)
    if (!subject || subject.length > 100 ||
      !Number.isFinite(ca1) || ca1 < 0 || ca1 > 20 ||
      !Number.isFinite(ca2) || ca2 < 0 || ca2 > 20 ||
      !Number.isFinite(exam) || exam < 0 || exam > 60) {
      throw new Error(`Invalid subject scores for "${subject || 'unnamed subject'}".`)
    }
    const total = ca1 + ca2 + exam
    const { grade, remark } = gradeFor(total)
    return {
      subject, ca1, ca2, exam, total, grade,
      position: Number.isInteger(Number(item.position)) && Number(item.position) > 0 ? Number(item.position) : null,
      remark: String(item.remark || remark).slice(0, 120),
    }
  })
}
