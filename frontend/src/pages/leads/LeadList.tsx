import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLeadStore } from '../../stores/leadStore';
import { LeadKanban } from '../../components/leads/LeadKanban';
import api from '../../services/api';

const STATUS_COLORS: Record<string, string> = {
  'New Lead': 'bg-blue-100 text-blue-700',
  'Initial Contact': 'bg-cyan-100 text-cyan-700',
  Qualification: 'bg-indigo-100 text-indigo-700',
  'Tech Call': 'bg-violet-100 text-violet-700',
  'Site Visit': 'bg-yellow-100 text-yellow-800',
  Proposal: 'bg-orange-100 text-orange-700',
  Won: 'bg-green-100 text-green-700',
  Lost: 'bg-red-100 text-red-700',
  New: 'bg-blue-100 text-blue-700',
  Contacted: 'bg-cyan-100 text-cyan-700',
};

export const LeadList: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { leads, loading, error, fetchLeads, deleteLead } = useLeadStore();
  const [team, setTeam] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>(
    searchParams.get('view') === 'kanban' ? 'kanban' : 'table'
  );
  const [filters, setFilters] = useState({
    search: '',
    status: searchParams.get('status') || '',
    assigned_to: '',
  });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => { fetchLeads(filters); }, []);
  useEffect(() => {
    api.get('/employees', { params: { per_page: 100 } })
      .then(response => setTeam(response.data.data || response.data))
      .catch(() => setTeam([]));
  }, []);

  const handleSearch = () => fetchLeads(filters);

  const toggleSelectAll = () => {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l: any) => l.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this lead?')) {
      try {
        await deleteLead(id);
        setSelectedIds(prev => prev.filter(i => i !== id));
        fetchLeads(filters);
      } catch (err) {
        console.error('Failed to delete lead:', err);
        alert('Could not delete lead. It might already be gone.');
        fetchLeads(filters);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${selectedIds.length} leads?`)) {
      setFilters(f => ({...f})); // trigger a visual loading state if needed
      
      const results = await Promise.allSettled(selectedIds.map(id => deleteLead(id)));
      const failures = results.filter(r => r.status === 'rejected');
      
      if (failures.length > 0) {
        alert(`${failures.length} leads could not be deleted (they might have been removed already).`);
      }
      
      setSelectedIds([]);
      fetchLeads(filters);
    }
  };

  const statusOptions = [
    'New Lead', 'Initial Contact', 'Qualification', 'Tech Call',
    'Site Visit', 'Proposal', 'Won', 'Lost',
  ];

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Leads</h1>
          <p className="text-sm text-gray-600 mt-1">{leads.length} leads shown</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 text-sm font-semibold rounded-lg hover:bg-red-100 transition-colors border border-red-100"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
              Delete Selected ({selectedIds.length})
            </button>
          )}
          {/* View toggle */}
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === 'table' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 inline mr-1">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 6a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2zm0 6a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              aria-pressed={viewMode === 'kanban'}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === 'kanban' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 inline mr-1">
                <path d="M2 4a1 1 0 011-1h3a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V4zm6 0a1 1 0 011-1h3a1 1 0 011 1v6a1 1 0 01-1 1H9a1 1 0 01-1-1V4zm7-1a1 1 0 00-1 1v3a1 1 0 001 1h2a1 1 0 001-1V4a1 1 0 00-1-1h-2z" />
              </svg>
              Kanban
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigate('/leads/new')}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
            New Lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
            <input
              aria-label="Search leads"
              type="text"
              placeholder="Search leads..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <select
            aria-label="Filter leads by stage"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 bg-white text-gray-700"
          >
            <option value="">All Stages</option>
            {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            aria-label="Filter leads by assignee"
            value={filters.assigned_to}
            onChange={(e) => setFilters({ ...filters, assigned_to: e.target.value })}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 bg-white text-gray-700"
          >
            <option value="">All assignees</option>
            {team.map((person: any) => (
              <option key={person.id} value={person.id}>{person.name}</option>
            ))}
          </select>
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors"
          >
            Filter
          </button>
          <button
            onClick={() => { setFilters({ search: '', status: '', assigned_to: '' }); fetchLeads({}); }}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>Leads could not be loaded: {error}</span>
          <button type="button" onClick={() => fetchLeads(filters)} className="min-h-10 font-semibold underline focus-visible:ring-2 focus-visible:ring-red-700">Retry</button>
        </div>
      )}

      {/* Content */}
      {viewMode === 'kanban' ? (
        <LeadKanban leads={leads} />
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="px-5 py-3 text-left">
                    <input
                      type="checkbox"
                      aria-label="Select all visible leads"
                      checked={leads.length > 0 && selectedIds.length === leads.length}
                      onChange={toggleSelectAll}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Lead ID</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Client</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Location</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Stage</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Estimated value</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Assigned</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-5 py-4"><div className="w-4 h-4 bg-gray-100 rounded animate-pulse" /></td>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-5 py-4">
                          <div className="h-4 bg-gray-100 rounded animate-pulse" style={{ width: j === 0 ? '120px' : '80px' }}></div>
                        </td>
                      ))}
                    </tr>
                  ))
                ) : leads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                          <svg viewBox="0 0 20 20" fill="currentColor" className="w-6 h-6 text-gray-400">
                            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v1h8v-1z" />
                          </svg>
                        </div>
                        <p className="text-sm text-gray-500">No leads found</p>
                        <button
                          onClick={() => navigate('/leads/new')}
                          className="text-xs text-blue-600 font-semibold hover:underline"
                        >
                          Create your first lead
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  leads.map((lead: any) => (
                <tr
                      key={lead.id}
                  className={`hover:bg-blue-50/30 transition-colors ${selectedIds.includes(lead.id) ? 'bg-blue-50/50' : ''}`}
                    >
                      <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${lead.company_name}`}
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md border border-blue-100">
                          {lead.lead_custom_id || `LEAD_APBS_${new Date(lead.created_at || new Date()).getFullYear()}_${String(lead.id).padStart(3, '0')}`}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {(lead.company_name || 'L').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800 text-sm">{lead.company_name}</p>
                            <p className="text-[10px] text-gray-400">{lead.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-600">{lead.location || '-'}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[lead.status] || 'bg-gray-100 text-gray-600'}`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-600">
                        {lead.estimated_value ? '₹' + Number(lead.estimated_value).toLocaleString('en-IN') : '-'}
                      </td>
                      <td className="px-5 py-3.5">
                        {lead.assigned_to ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-[10px] font-bold">
                              {lead.assigned_to.name?.charAt(0)}
                            </div>
                            <span className="text-xs text-gray-600">{lead.assigned_to.name?.split(' ')[0]}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-3" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => navigate(`/leads/${lead.id}`)}
                          className="min-h-10 px-2 text-sm text-blue-700 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(lead.id)}
                          className="min-h-10 px-2 text-sm text-red-700 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-gray-100 md:hidden">
            {loading ? (
              <p role="status" className="p-8 text-center text-sm text-gray-600">Loading leads…</p>
            ) : leads.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-gray-700">No leads match these filters.</p>
                <button type="button" onClick={() => navigate('/leads/new')} className="mt-3 min-h-11 rounded-lg px-3 text-sm font-semibold text-blue-800 hover:bg-blue-50">Create a lead</button>
              </div>
            ) : leads.map((lead: any) => (
              <article key={lead.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${lead.company_name}`}
                      checked={selectedIds.includes(lead.id)}
                      onChange={() => toggleSelect(lead.id)}
                      className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                    />
                    <div className="min-w-0">
                      <h2 className="break-words font-semibold text-gray-900">{lead.company_name}</h2>
                      <p className="mt-0.5 break-words text-sm text-gray-600">{lead.contact_person}{lead.email ? ` · ${lead.email}` : ''}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_COLORS[lead.status] || 'bg-gray-100 text-gray-700'}`}>{lead.status}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="block text-xs font-medium text-gray-600">Estimated value</span><span className="font-semibold text-gray-900">{lead.estimated_value ? '₹' + Number(lead.estimated_value).toLocaleString('en-IN') : '—'}</span></div>
                  <div><span className="block text-xs font-medium text-gray-600">Assignee</span><span className="text-gray-800">{lead.assigned_to?.name || 'Unassigned'}</span></div>
                </div>
                {lead.location && <p className="text-sm text-gray-700">{lead.location}</p>}
                <div className="flex gap-2 border-t border-gray-100 pt-2">
                  <button type="button" onClick={() => navigate(`/leads/${lead.id}`)} className="min-h-11 rounded-md px-3 text-sm font-semibold text-blue-800 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-700">View lead</button>
                  <button type="button" onClick={() => handleDelete(lead.id)} className="min-h-11 rounded-md px-3 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-700">Delete</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
