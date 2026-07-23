import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getDonorOffer } from '../api/donor-offers'
import DonorOfferDetailsPage from '../pages/DonorOfferDetailsPage.jsx'

vi.mock('../api/donor-offers', () => ({
  cancelDonorOffer: vi.fn(),
  getDonorOffer: vi.fn(),
}))

describe('DonorOfferDetailsPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the authenticated Donor an accurate donation record and journey', async () => {
    getDonorOffer.mockResolvedValue({
      data: {
        offer: {
          id: 'offer-1',
          status: 'ACCEPTED',
          quantityOffered: 10,
          itemCondition: 'NEW',
          itemDescription: 'Ten new ruled notebooks',
          donorMessage: 'Happy to help.',
          deliveryMethod: 'DONOR_DROP_OFF',
          createdAt: '2026-07-22T10:00:00.000Z',
          acceptedAt: '2026-07-22T12:00:00.000Z',
          requirement: {
            id: 'requirement-1',
            title: 'Notebooks for students',
            description: 'School supplies for the learning centre.',
            unit: 'notebooks',
            city: 'Delhi',
            state: 'Delhi',
            ngo: {
              id: 'ngo-1',
              organizationName: 'Learning Together',
              category: 'EDUCATION',
            },
          },
        },
      },
    })

    render(
      <MemoryRouter initialEntries={['/donor/offers/offer-1']}>
        <Routes>
          <Route path="/donor/offers/:offerId" element={<DonorOfferDetailsPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Notebooks for students', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Accepted by NGO')).toBeInTheDocument()
    expect(screen.getByText('Ten new ruled notebooks')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View public NGO profile/i })).toHaveAttribute('href', '/ngos/ngo-1')
    expect(screen.getByRole('button', { name: 'Cancel this offer' })).toBeInTheDocument()
  })
})
