import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPublicRequirements } from '../api/public-requirements'
import RequirementsPage from '../pages/RequirementsPage.jsx'

vi.mock('../api/public-requirements', () => ({
  getPublicRequirements: vi.fn(),
}))

const requirement = {
  id: 'requirement-1',
  title: 'School notebooks for new students',
  category: 'STATIONERY',
  urgency: 'HIGH',
  description: 'Notebooks for children beginning the new school term.',
  city: 'Delhi',
  state: 'Delhi',
  deadline: '2027-01-20T00:00:00.000Z',
  quantityNeeded: 100,
  quantityFulfilled: 35,
  unit: 'notebooks',
  progressPercentage: 35,
  ngo: { organizationName: 'Learning Together Foundation' },
}

function mockRequirements(requirements = [requirement]) {
  getPublicRequirements.mockResolvedValue({
    data: {
      requirements,
      pagination: {
        page: 1,
        limit: 20,
        totalItems: requirements.length,
        totalPages: requirements.length ? 1 : 0,
      },
    },
  })
}

describe('RequirementsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders verified need information returned by the API', async () => {
    mockRequirements()

    render(<MemoryRouter><RequirementsPage /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: requirement.title })).toBeInTheDocument()
    expect(screen.getByText('Learning Together Foundation')).toBeInTheDocument()
    expect(screen.getByText('65 notebooks')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '35')
  })

  it('applies the selected category through the public API', async () => {
    mockRequirements()
    const user = userEvent.setup()

    render(<MemoryRouter><RequirementsPage /></MemoryRouter>)
    await screen.findByRole('heading', { name: requirement.title })
    await user.click(screen.getByRole('button', { name: /Books/i }))

    expect(getPublicRequirements).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: 'BOOKS', page: 1 }),
    )
  })

  it('shows a clear empty state when no needs match', async () => {
    mockRequirements([])

    render(<MemoryRouter><RequirementsPage /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'No matching needs right now' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'View all needs' })).toBeInTheDocument()
  })
})
