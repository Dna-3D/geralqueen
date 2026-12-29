import test from 'node:test'
import assert from 'node:assert/strict'
import { gradeFor, normalizeSubjects } from '../src/lib/results.js'

test('grade boundaries are consistent with report remarks', () => {
  assert.deepEqual(gradeFor(75), { grade: 'A', remark: 'Excellent' })
  assert.deepEqual(gradeFor(65), { grade: 'B', remark: 'Very good' })
  assert.deepEqual(gradeFor(55), { grade: 'C', remark: 'Good' })
  assert.deepEqual(gradeFor(45), { grade: 'D', remark: 'Fair' })
  assert.deepEqual(gradeFor(40), { grade: 'E', remark: 'Pass' })
  assert.deepEqual(gradeFor(39), { grade: 'F', remark: 'Needs improvement' })
})

test('scores are normalized, summed, and graded on server', () => {
  assert.deepEqual(normalizeSubjects([
    { subject: 'Mathematics', ca1: 18, ca2: 17, exam: 50 },
  ]), [{
    subject: 'Mathematics',
    ca1: 18,
    ca2: 17,
    exam: 50,
    total: 85,
    grade: 'A',
    position: null,
    remark: 'Excellent',
  }])
})

test('scores outside CA and exam limits are rejected', () => {
  assert.throws(() => normalizeSubjects([
    { subject: 'Mathematics', ca1: 21, ca2: 10, exam: 40 },
  ]), /Invalid subject scores/)
  assert.throws(() => normalizeSubjects([]), /between 1 and 30 subjects/)
})
