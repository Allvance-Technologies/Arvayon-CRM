import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import api from '../../services/api'

interface Client {
  id: number
  company_name: string
  contact_person?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  industry?: string | null
}

interface ClientForm {
  company_name: string
  contact_person: string
  email: string
  phone: string
  address: string
  industry: string
}

const EMPTY_FORM: ClientForm = {
  company_name: '',
  contact_person: '',
  email: '',
  phone: '',
  address: '',
  industry: '',
}

export const ClientList = () => {
  const [clients, setClients] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Client | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<ClientForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const dialogRef = useRef<HTMLElement | null>(null)
  const formTriggerRef = useRef<HTMLElement | null>(null)

  const fetchClients = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/clients', {
        params: { search: search.trim() || undefined, page },
      })
      setClients(response.data.data || [])
      setPage(response.data.current_page || 1)
      setLastPage(response.data.last_page || 1)
      setTotal(response.data.total || 0)
    } catch {
      setError('Could not load clients. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchClients(), 250)
    return () => window.clearTimeout(timer)
  }, [fetchClients])

  useEffect(() => {
    if (!formOpen) return

    const dialog = dialogRef.current
    const getFocusableElements = () => dialog?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
    const initialFocusTarget = dialog?.querySelector<HTMLElement>(
      'input:not([disabled]), textarea:not([disabled]), select:not([disabled])'
    ) || getFocusableElements()?.[0]
    initialFocusTarget?.focus()

    const handleDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setFormOpen(false)
        setEditing(null)
        return
      }

      if (event.key !== 'Tab') return
      const focusableElements = getFocusableElements()
      if (!focusableElements?.length) {
        event.preventDefault()
        return
      }

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]
      if (!dialog?.contains(document.activeElement)) {
        event.preventDefault()
        firstElement.focus()
      } else if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleDialogKeyDown)
    return () => {
      document.removeEventListener('keydown', handleDialogKeyDown)
      if (formTriggerRef.current?.isConnected) formTriggerRef.current.focus()
    }
  }, [formOpen])

  const openForm = (client?: Client, trigger?: HTMLElement) => {
    formTriggerRef.current = trigger || (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    setEditing(client || null)
    setFormOpen(true)
    setForm(client ? {
      company_name: client.company_name || '',
      contact_person: client.contact_person || '',
      email: client.email || '',
      phone: client.phone || '',
      address: client.address || '',
      industry: client.industry || '',
    } : EMPTY_FORM)
    setError('')
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
  }

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (editing) {
        await api.put(`/clients/${editing.id}`, form)
      } else {
        await api.post('/clients', form)
      }
      setEditing(null)
      setFormOpen(false)
      setForm(EMPTY_FORM)
      await fetchClients()
    } catch (requestError: any) {
      const fieldErrors = requestError.response?.data?.errors
      const details = fieldErrors ? Object.values(fieldErrors).flat().join(' ') : ''
      setError(details || requestError.response?.data?.message || 'Could not save this client.')
    } finally {
      setSaving(false)
    }
  }

  const deleteClient = async (client: Client) => {
    if (!window.confirm(`Delete ${client.company_name}? This cannot be undone.`)) return
    setError('')
    try {
      await api.delete(`/clients/${client.id}`)
      if (clients.length === 1 && page > 1) setPage(page - 1)
      else await fetchClients()
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'Could not delete this client.')
    }
  }

  const updateField = (field: keyof ClientForm, value: string) => {
    setForm(current => ({ ...current, [field]: value }))
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5" aria-labelledby="clients-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 id="clients-heading" className="text-xl font-bold text-gray-900">Clients</h1>
          <p className="mt-1 text-sm text-gray-600">{total} client{total === 1 ? '' : 's'}</p>
        </div>
        <button
          type="button"
          onClick={event => openForm(undefined, event.currentTarget)}
          className="min-h-11 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Add client
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <label htmlFor="client-search" className="sr-only">Search clients</label>
        <input
          id="client-search"
          type="search"
          value={search}
          onChange={event => { setSearch(event.target.value); setPage(1) }}
          placeholder="Search by company, contact, or email"
          className="h-11 w-full max-w-xl rounded-lg border border-gray-300 px-3 text-sm text-gray-900 placeholder:text-gray-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          {!editing && (
            <button type="button" onClick={() => void fetchClients()} className="min-h-10 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700">
              Retry
            </button>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div role="status" className="p-8 text-center text-sm text-gray-600">Loading clients…</div>
        ) : clients.length === 0 ? (
          <div className="p-10 text-center">
            <h2 className="text-base font-semibold text-gray-900">{search ? 'No matching clients' : 'No clients yet'}</h2>
            <p className="mt-1 text-sm text-gray-600">
              {search ? 'Try another company, contact, or email.' : 'Add a client to connect contacts with leads and projects.'}
            </p>
            {!search && (
              <button type="button" onClick={event => openForm(undefined, event.currentTarget)} className="mt-4 min-h-11 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                Add your first client
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-600">
                  <tr>
                    <th scope="col" className="px-5 py-3">Company</th>
                    <th scope="col" className="px-5 py-3">Contact</th>
                    <th scope="col" className="px-5 py-3">Email / Phone</th>
                    <th scope="col" className="px-5 py-3">Industry</th>
                    <th scope="col" className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {clients.map(client => (
                    <tr key={client.id} className="hover:bg-blue-50/40">
                      <td className="px-5 py-4 font-semibold text-gray-900">{client.company_name}</td>
                      <td className="px-5 py-4 text-gray-700">{client.contact_person || '—'}</td>
                      <td className="px-5 py-4 text-gray-700">
                        <span className="block">{client.email || '—'}</span>
                        {client.phone && <span className="mt-0.5 block text-xs text-gray-600">{client.phone}</span>}
                      </td>
                      <td className="px-5 py-4 text-gray-700">{client.industry || '—'}</td>
                      <td className="space-x-3 px-5 py-4 text-right">
                        <button type="button" onClick={event => openForm(client, event.currentTarget)} className="min-h-10 px-2 font-semibold text-blue-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                          Edit
                        </button>
                        <button type="button" onClick={() => void deleteClient(client)} className="min-h-10 px-2 font-semibold text-red-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-gray-100 md:hidden">
              {clients.map(client => (
                <article key={client.id} className="space-y-2 p-4">
                  <h2 className="font-semibold text-gray-900">{client.company_name}</h2>
                  <p className="text-sm text-gray-700">{client.contact_person || 'No contact person'}</p>
                  <p className="break-words text-sm text-gray-700">{client.email || client.phone || 'No contact details'}</p>
                  {client.industry && <p className="text-xs text-gray-600">{client.industry}</p>}
                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={event => openForm(client, event.currentTarget)} className="min-h-11 rounded-md px-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Edit</button>
                    <button type="button" onClick={() => void deleteClient(client)} className="min-h-11 rounded-md px-3 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">Delete</button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && lastPage > 1 && (
        <nav aria-label="Client pages" className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3">
          <p className="text-sm text-gray-700">Page {page} of {lastPage}</p>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)} className="min-h-11 rounded-md border border-gray-300 px-3 text-sm font-semibold text-gray-800 disabled:cursor-not-allowed disabled:opacity-50">
              Previous
            </button>
            <button type="button" disabled={page >= lastPage} onClick={() => setPage(current => current + 1)} className="min-h-11 rounded-md border border-gray-300 px-3 text-sm font-semibold text-gray-800 disabled:cursor-not-allowed disabled:opacity-50">
              Next
            </button>
          </div>
        </nav>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4" role="presentation">
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="client-dialog-title" aria-describedby="client-dialog-description" className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-xl sm:rounded-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 id="client-dialog-title" className="text-lg font-bold text-gray-900">{editing ? `Edit ${editing.company_name}` : 'Add client'}</h2>
                <p id="client-dialog-description" className="mt-1 text-sm text-gray-600">Contact details help your team recognize this client.</p>
              </div>
              <button type="button" aria-label="Close client form" onClick={closeForm} className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">×</button>
            </div>
            {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            <form onSubmit={submitForm} className="space-y-4">
              {([
                ['company_name', 'Company name', 'text', true],
                ['contact_person', 'Contact person', 'text', false],
                ['email', 'Email', 'email', false],
                ['phone', 'Phone', 'tel', false],
                ['industry', 'Industry', 'text', false],
              ] as const).map(([field, label, type, required]) => (
                <div key={field}>
                  <label htmlFor={`client-${field}`} className="mb-1 block text-sm font-medium text-gray-800">
                    {label}{required && <span className="text-red-700"> *</span>}
                  </label>
                  <input
                    id={`client-${field}`}
                    type={type}
                    required={required}
                    value={form[field]}
                    onChange={event => updateField(field, event.target.value)}
                    className="h-11 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              ))}
              <div>
                <label htmlFor="client-address" className="mb-1 block text-sm font-medium text-gray-800">Address</label>
                <textarea
                  id="client-address"
                  rows={3}
                  value={form.address}
                  onChange={event => updateField('address', event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={closeForm} className="min-h-11 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
                  {saving ? 'Saving…' : editing ? 'Save changes' : 'Create client'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
