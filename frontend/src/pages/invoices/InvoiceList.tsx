import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
    Draft: { bg: 'bg-gray-100', text: 'text-gray-600' },
    Sent: { bg: 'bg-blue-100', text: 'text-blue-700' },
    Paid: { bg: 'bg-green-100', text: 'text-green-700' },
    Overdue: { bg: 'bg-red-100', text: 'text-red-700' },
    Cancelled: { bg: 'bg-orange-100', text: 'text-orange-700' },
};

const fmtINR = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN');

export const InvoiceList: React.FC = () => {
    const navigate = useNavigate();
    const [invoices, setInvoices] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [tab, setTab] = useState<'all' | 'overdue' | 'paid'>('all');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);

    const fetchInvoices = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const r = await api.get('/invoices', {
                params: {
                    page,
                    search: search.trim() || undefined,
                    overdue: tab === 'overdue' ? 1 : undefined,
                    paid: tab === 'paid' ? 1 : undefined,
                },
            });
            setInvoices(r.data.data || r.data);
            setPage(r.data.current_page || 1);
            setLastPage(r.data.last_page || 1);
            setTotal(r.data.total || 0);
        } catch {
            setError('Could not load invoices. Check your connection and try again.');
        } finally { setLoading(false); }
    }, [page, search, tab]);

    useEffect(() => { void fetchInvoices(); }, [fetchInvoices]);

    const isOverdue = (invoice: any) => {
        if (!invoice.due_date || Number(invoice.balance ?? invoice.total_amount) <= 0) return false;
        if (['Paid', 'Cancelled', 'Draft'].includes(invoice.status)) return false;
        const dueDate = new Date(`${String(invoice.due_date).slice(0, 10)}T00:00:00`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return dueDate < today;
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto w-full">
            {/* Header - Unified Document Style */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Invoice Management</h1>
                    <p className="text-sm text-slate-500 mt-1">Professional billing and payment tracking</p>
                </div>
                <button
                    onClick={() => navigate('/invoices/new')}
                    className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-all shadow-md shadow-blue-200"
                >
                    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
                    New Invoice
                </button>
            </div>

            {/* Main List Container */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                {/* Filter tabs - Minimalist Style */}
                <div className="flex border-b border-slate-100 bg-slate-50/30" role="group" aria-label="Filter invoices">
                    {([['all', 'All Documents'], ['overdue', 'Overdue'], ['paid', 'Settled']] as [string, string][]).map(([key, label]) => (
                        <button
                            type="button"
                            key={key}
                            onClick={() => { setTab(key as any); setPage(1) }}
                            aria-pressed={tab === key}
                            className={`relative min-h-11 px-4 py-3 text-sm font-semibold transition-all sm:px-6 ${tab === key ? 'text-blue-800 border-b-2 border-blue-600 bg-white' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                            {label}
                            {key === 'overdue' && tab === 'overdue' && total > 0 && (
                                <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-xs text-rose-800">
                                    {total}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="border-b border-slate-100 p-4">
                    <label htmlFor="invoice-search" className="sr-only">Search invoices</label>
                    <input
                        id="invoice-search"
                        type="search"
                        value={search}
                        onChange={event => { setSearch(event.target.value); setPage(1) }}
                        placeholder="Search by invoice number, project, or client"
                        className="h-11 w-full max-w-xl rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                </div>

                {error && (
                    <div role="alert" className="m-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
                        <span>{error}</span>
                        <button type="button" onClick={() => void fetchInvoices()} className="min-h-10 font-semibold underline focus-visible:ring-2 focus-visible:ring-red-700">
                            Retry
                        </button>
                    </div>
                )}

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="border-b bg-slate-50/50">
                                <th className="px-6 py-4 font-bold text-slate-600 uppercase tracking-wider text-[10px]">Reference</th>
                                <th className="px-6 py-4 font-bold text-slate-600 uppercase tracking-wider text-[10px]">Project / Client</th>
                                <th className="px-6 py-4 font-bold text-slate-600 uppercase tracking-wider text-[10px]">Amount</th>
                                <th className="px-6 py-4 font-bold text-slate-600 uppercase tracking-wider text-[10px]">Status</th>
                                <th className="px-6 py-4 font-bold text-slate-600 uppercase tracking-wider text-[10px]">Due Date</th>
                                <th className="px-6 py-4 font-bold text-slate-600 uppercase tracking-wider text-[10px] text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                    <tr key={i}>
                                        {Array.from({ length: 6 }).map((_, j) => (
                                            <td key={j} className="px-6 py-5"><div className="h-4 bg-slate-100 rounded animate-pulse w-24"></div></td>
                                        ))}
                                    </tr>
                                ))
                            ) : invoices.length === 0 ? (
                                <tr><td colSpan={6} className="text-center py-16 text-sm text-slate-600">{search ? 'No invoices match your search.' : 'No invoices in this view yet.'}</td></tr>
                            ) : (
                                invoices.map((inv: any) => {
                                    const overdue = isOverdue(inv);
                                    const status = overdue ? 'Overdue' : inv.status;
                                    const sc = STATUS_COLORS[status] || STATUS_COLORS['Draft'];
                                    return (
                                        <tr key={inv.id} className="hover:bg-blue-50/30 transition-colors">
                                            <td className="px-6 py-4">
                                                <span className="font-mono text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                                                    {inv.invoice_number || `INV-${String(inv.id).padStart(4, '0')}`}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-semibold text-slate-900">{inv.project?.name || 'Project invoice'}</div>
                                                <div className="mt-0.5 text-xs text-slate-600">{inv.project?.client?.company_name || 'Client not available'}</div>
                                            </td>
                                            <td className="px-6 py-4 font-black text-slate-800">{fmtINR(Number(inv.total_amount))}</td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2.5 py-1 text-xs rounded-full font-semibold ${sc.bg} ${sc.text}`}>
                                                    {status}
                                                </span>
                                            </td>
                                            <td className={`px-6 py-4 text-sm ${overdue ? 'text-rose-700 font-semibold' : 'text-slate-700'}`}>
                                                {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end gap-2">
                                                    <button type="button" onClick={() => navigate(`/invoices/${inv.id}/edit`)} className="min-h-11 px-2 text-sm font-semibold text-blue-800 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700">Manage</button>
                                                    {Number(inv.balance ?? inv.total_amount) > 0 && !['Cancelled', 'Draft'].includes(inv.status) && (
                                                        <button type="button" onClick={() => navigate(`/invoices/${inv.id}/payments/new`)} className="min-h-11 px-2 text-sm font-semibold text-emerald-800 hover:underline focus-visible:ring-2 focus-visible:ring-emerald-700">Record payment</button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="divide-y divide-slate-100 md:hidden">
                    {loading ? (
                        <p role="status" className="p-8 text-center text-sm text-slate-600">Loading invoices…</p>
                    ) : invoices.length === 0 ? (
                        <p className="p-8 text-center text-sm text-slate-600">{search ? 'No invoices match your search.' : 'No invoices in this view yet.'}</p>
                    ) : invoices.map((invoice: any) => {
                        const overdue = isOverdue(invoice);
                        const status = overdue ? 'Overdue' : invoice.status;
                        const style = STATUS_COLORS[status] || STATUS_COLORS.Draft;
                        return (
                            <article key={invoice.id} className="space-y-2 p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-semibold text-slate-900">{invoice.invoice_number || `INV-${String(invoice.id).padStart(4, '0')}`}</p>
                                        <p className="mt-1 text-sm text-slate-800">{invoice.project?.name || 'Project invoice'}</p>
                                    </div>
                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${style.bg} ${style.text}`}>{status}</span>
                                </div>
                                <p className="text-sm text-slate-700">{invoice.project?.client?.company_name || 'Client not available'}</p>
                                <p className="text-sm font-semibold text-slate-900">{fmtINR(Number(invoice.total_amount))}</p>
                                <p className={`text-sm ${overdue ? 'font-semibold text-rose-700' : 'text-slate-700'}`}>
                                    Due {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'date not set'}
                                </p>
                                <div className="flex gap-2 pt-1">
                                    <button type="button" onClick={() => navigate(`/invoices/${invoice.id}/edit`)} className="min-h-11 rounded-md px-3 text-sm font-semibold text-blue-800 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-700">Manage</button>
                                    {Number(invoice.balance ?? invoice.total_amount) > 0 && !['Cancelled', 'Draft'].includes(invoice.status) && (
                                        <button type="button" onClick={() => navigate(`/invoices/${invoice.id}/payments/new`)} className="min-h-11 rounded-md px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-emerald-700">Record payment</button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>
            {lastPage > 1 && (
                <nav aria-label="Invoice pages" className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
                    <p className="text-sm text-slate-700">Page {page} of {lastPage} · {total} invoices</p>
                    <div className="flex gap-2">
                        <button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)} className="min-h-11 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50">Previous</button>
                        <button type="button" disabled={page >= lastPage} onClick={() => setPage(current => current + 1)} className="min-h-11 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50">Next</button>
                    </div>
                </nav>
            )}
        </div>
    );
};
