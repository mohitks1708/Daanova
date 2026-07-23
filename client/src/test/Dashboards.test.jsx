import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getDonorOffers } from '../api/donor-offers'
import { getNotifications } from '../api/notifications'
import { getNgoOffers } from '../api/ngo-offers'
import { getNgoProfile } from '../api/ngo-profile'
import { getNgoRequirements } from '../api/ngo-requirements'
import DonorDashboardPage from '../pages/DonorDashboardPage.jsx'
import NGODashboardPage from '../pages/NGODashboardPage.jsx'

vi.mock('../api/donor-offers', () => ({ getDonorOffers: vi.fn() }))
vi.mock('../api/notifications', () => ({ getNotifications: vi.fn() }))
vi.mock('../api/ngo-offers', () => ({ getNgoOffers: vi.fn() }))
vi.mock('../api/ngo-profile', () => ({ getNgoProfile: vi.fn() }))
vi.mock('../api/ngo-requirements', () => ({ getNgoRequirements: vi.fn() }))

const pagination = (totalItems) => ({ page: 1, limit: 5, totalItems, totalPages: totalItems ? 1 : 0 })

describe('Role dashboards', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows a Donor their real contribution summary', async () => {
    getDonorOffers.mockImplementation(({ status } = {}) => Promise.resolve({
      data: {
        offers: status ? [] : [{
          id: 'offer-1',
          status: 'COMPLETED',
          quantityOffered: 20,
          createdAt: '2026-07-22T10:00:00.000Z',
          requirement: {
            id: 'requirement-1',
            title: 'Notebooks for students',
            unit: 'notebooks',
            ngo: { organizationName: 'Learning Together' },
          },
        }],
        pagination: pagination(status === 'COMPLETED' || !status ? 1 : 0),
      },
    }))
    getNotifications.mockResolvedValue({
      data: {
        notifications: [{
          id: 'notification-1',
          type: 'IMPACT_REPORT_PUBLISHED',
          title: 'Your donation made an impact',
          message: 'The notebooks are now being used by students.',
          isRead: false,
          createdAt: '2026-07-23T10:00:00.000Z',
        }],
        unreadCount: 1,
      },
    })

    render(<MemoryRouter><DonorDashboardPage currentUser={{ name: 'Mohit Singh' }} /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: /Welcome back, Mohit/i })).toBeInTheDocument()
    expect(screen.getByText('Your donation made an impact')).toBeInTheDocument()
    expect(screen.getAllByText('1').length).toBeGreaterThan(0)
  })

  it('guides an NGO without a profile to onboarding', async () => {
    getNgoProfile.mockRejectedValue({ status: 404, message: 'NGO profile not found' })

    render(<MemoryRouter><NGODashboardPage currentUser={{ name: 'Test NGO Manager' }} /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Tell donors who you are' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Set up profile/i })).toHaveAttribute('href', '/ngo/profile/setup')
  })

  it('shows approved NGO requirement and offer summaries', async () => {
    getNgoProfile.mockResolvedValue({
      data: { ngoProfile: { organizationName: 'Learning Together', verificationStatus: 'APPROVED' } },
    })
    getNgoRequirements.mockImplementation(({ status } = {}) => Promise.resolve({
      data: {
        requirements: status ? [] : [{
          id: 'requirement-1',
          title: 'Notebooks for students',
          category: 'STATIONERY',
          status: 'OPEN',
          quantityNeeded: 100,
          quantityFulfilled: 35,
          unit: 'notebooks',
        }],
        pagination: pagination(status === 'OPEN' || !status ? 1 : 0),
      },
    }))
    getNgoOffers.mockImplementation(({ status } = {}) => Promise.resolve({
      data: {
        offers: status ? [] : [],
        pagination: pagination(status === 'REQUESTED' ? 2 : 0),
      },
    }))

    render(<MemoryRouter><NGODashboardPage currentUser={{ name: 'NGO Manager' }} /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: /Good to see you, Learning/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Notebooks for students' })).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '35')
    expect(screen.getByText('2 offers to review')).toBeInTheDocument()
  })
})
