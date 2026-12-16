import { describe, expect, it, vi } from 'vitest'

import { getFilterData } from '../hooks/useFilter'
import { getFilterOptions } from '../hooks/useFilter/FilterDropdown'

vi.mock('../hooks/useFilter/FilterDropdown', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../hooks/useFilter/FilterDropdown')>()
  return {
    ...actual,
    getFilterOptions: vi.fn(actual.getFilterOptions),
  }
})

describe('table useFilter', () => {
  it('precomputes flattened filter keys once per filter state', () => {
    vi.mocked(getFilterOptions).mockClear()

    const filters = [
      {
        text: 'Group',
        value: 'group',
        children: [
          { text: 'One', value: 1 },
          { text: 'Two', value: 2 },
        ],
      },
    ]

    const result = getFilterData(
      [
        { key: '1', value: 1 },
        { key: '2', value: 2 },
        { key: '3', value: 3 },
      ],
      [
        {
          column: {
            filters,
            onFilter: (value, record) => record.value === value,
          },
          key: 'value',
          filteredKeys: [1, 2],
        },
      ],
      'children',
    )

    expect(result).toHaveLength(2)
    expect(getFilterOptions).toHaveBeenCalledTimes(1)
  })
})
