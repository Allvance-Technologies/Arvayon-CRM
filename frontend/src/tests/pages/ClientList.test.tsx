import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../../services/api'
import { ClientList } from '../../pages/clients/ClientList'

vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('ClientList dialog accessibility', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockResolvedValue({
      data: { data: [], current_page: 1, last_page: 1, total: 0 },
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('traps keyboard focus and restores it when the dialog closes', async () => {
    render(<ClientList />)

    const openButton = screen.getByRole('button', { name: 'Add client' })
    fireEvent.click(openButton)

    const dialog = screen.getByRole('dialog', { name: 'Add client' })
    const companyInput = screen.getByRole('textbox', { name: /company name/i })
    expect(companyInput).toHaveFocus()

    const createButton = screen.getByRole('button', { name: 'Create client' })
    const closeButton = screen.getByRole('button', { name: 'Close client form' })
    createButton.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(closeButton).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(openButton).toHaveFocus())
    expect(dialog).not.toBeInTheDocument()
  })
})
