import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login } from '../api/auth'
import LoginPage from '../pages/LoginPage.jsx'

vi.mock('../api/auth', () => ({
  login: vi.fn(),
}))

function renderLoginPage(onLogin = vi.fn()) {
  render(
    <MemoryRouter>
      <LoginPage onLogin={onLogin} />
    </MemoryRouter>,
  )

  return onLogin
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('submits credentials and returns the logged-in user to App', async () => {
    const user = userEvent.setup()
    const loggedInUser = {
      id: 'donor-1',
      name: 'Test Donor',
      email: 'donor@example.com',
      role: 'DONOR',
    }
    login.mockResolvedValue({
      message: 'Login successful',
      data: { user: loggedInUser },
    })
    const onLogin = renderLoginPage()

    await user.type(screen.getByLabelText('Email address'), 'donor@example.com')
    await user.type(screen.getByLabelText('Password'), 'Secure123')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(login).toHaveBeenCalledWith({
      email: 'donor@example.com',
      password: 'Secure123',
    })
    expect(onLogin).toHaveBeenCalledWith(loggedInUser)
    expect(await screen.findByRole('status')).toHaveTextContent('Login successful')
  })

  it('shows the safe backend error when login fails', async () => {
    const user = userEvent.setup()
    login.mockRejectedValue({ status: 401, message: 'Invalid email or password' })
    renderLoginPage()

    await user.type(screen.getByLabelText('Email address'), 'donor@example.com')
    await user.type(screen.getByLabelText('Password'), 'Wrong123')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })
})
