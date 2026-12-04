import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import { ToastContainer } from '../common/Toast'
import { useToastStore } from '../../stores/toastStore'

export default function Layout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { toasts, removeToast } = useToastStore()

  useEffect(() => {
    if (!mobileNavOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [mobileNavOpen])

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ background: 'var(--crm-bg)' }}>
      <Sidebar mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header mobileNavOpen={mobileNavOpen} onMenuClick={() => setMobileNavOpen(true)} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 page-enter sm:p-5 md:p-6 print:p-0 print:m-0 print:bg-white">
          <Outlet />
        </main>
      </div>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  )
}
