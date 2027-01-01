import { afterAll, beforeAll } from 'vitest'
import demoTest from '/@tests/shared/demoTest'
import { resetMockDate, setMockDate } from '/@tests/utils'

// The demo footers show the current year, so pin it to keep the snapshots stable
beforeAll(() => {
  setMockDate('2026-06-01T00:00:00')
})

afterAll(() => {
  resetMockDate()
})

demoTest('layout')
