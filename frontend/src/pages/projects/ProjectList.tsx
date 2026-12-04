import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../../stores/projectStore';

const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  Planning: { bg: 'bg-blue-100', text: 'text-blue-700', dot: '#3b82f6' },
  'In Progress': { bg: 'bg-yellow-100', text: 'text-yellow-800', dot: '#f59e0b' },
  'On Hold': { bg: 'bg-gray-100', text: 'text-gray-600', dot: '#94a3b8' },
  Completed: { bg: 'bg-green-100', text: 'text-green-700', dot: '#22c55e' },
  Cancelled: { bg: 'bg-red-100', text: 'text-red-700', dot: '#ef4444' },
};

export const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const { projects, loading, error, fetchProjects } = useProjectStore();
  const [filters, setFilters] = useState({ search: '', status: '' });

  useEffect(() => { fetchProjects({}); }, []);

  const handleSearch = () => fetchProjects(filters);

  const displayProjects = projects;
  const formatDate = (value?: string) =>
    value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Projects</h1>
          <p className="text-sm text-gray-600 mt-1">{displayProjects.length} projects shown</p>
        </div>
        <button
          onClick={() => navigate('/projects/new')}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          New Project
        </button>
      </div>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>Projects could not be loaded: {error}</span>
          <button type="button" onClick={() => fetchProjects(filters)} className="min-h-10 font-semibold underline focus-visible:ring-2 focus-visible:ring-red-700">Retry</button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
            <input
              aria-label="Search projects"
              type="text"
              placeholder="Search projects..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <select
            aria-label="Filter projects by status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            <option value="">All Statuses</option>
            {Object.keys(STATUS_COLORS).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={handleSearch} className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors">Filter</button>
          <button onClick={() => { setFilters({ search: '', status: '' }); fetchProjects({}); }} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">Clear</button>
        </div>
      </div>

      {/* Project Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Project Name</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Client</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Value</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Schedule</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3 min-w-[160px]">Completion</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-5 py-4">
                        <div className="h-4 bg-gray-100 rounded animate-pulse"></div>
                      </td>
                    ))}
                  </tr>
                ))
              ) : displayProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <p className="text-sm text-gray-400">No projects found</p>
                  </td>
                </tr>
              ) : (
                displayProjects.map((p: any) => {
                  const pct = p.completion_percentage || p.progress || 0;
                  const sc = STATUS_COLORS[p.status] || STATUS_COLORS['Planning'];
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-blue-50/30 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: sc.dot + '20' }}>
                            <svg viewBox="0 0 20 20" fill={sc.dot} className="w-4 h-4"><path d="M3 7a2 2 0 012-2h4l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" /></svg>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate(`/projects/${p.id}`)}
                            className="text-left font-semibold text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                          >
                            {p.name}
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-600">{p.client?.company_name || '—'}</td>
                      <td className="px-5 py-3.5 text-sm font-semibold text-gray-700">
                        {p.estimated_cost ? '₹' + Number(p.estimated_cost).toLocaleString('en-IN') : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-700">
                        <span className="block">Start: {formatDate(p.start_date)}</span>
                        <span className="mt-0.5 block text-xs text-gray-600">End: {formatDate(p.end_date)}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, background: sc.dot }}
                            />
                          </div>
                          <span className="text-xs font-bold text-gray-600 w-9 text-right">{pct}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${sc.bg} ${sc.text}`}>
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="divide-y divide-gray-100 md:hidden">
          {loading ? (
            <p role="status" className="p-8 text-center text-sm text-gray-600">Loading projects…</p>
          ) : displayProjects.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-gray-700">No projects match these filters.</p>
              <button type="button" onClick={() => navigate('/projects/new')} className="mt-3 min-h-11 rounded-lg px-3 text-sm font-semibold text-blue-800 hover:bg-blue-50">Create a project</button>
            </div>
          ) : displayProjects.map((project: any) => {
            const sc = STATUS_COLORS[project.status] || STATUS_COLORS.Planning;
            const pct = project.completion_percentage || project.progress || 0;
            return (
              <article key={project.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => navigate(`/projects/${project.id}`)} className="break-words text-left font-semibold text-blue-800 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700">
                    {project.name}
                  </button>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${sc.bg} ${sc.text}`}>{project.status}</span>
                </div>
                <p className="text-sm text-gray-700">{project.client?.company_name || 'Client not assigned'}</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="block text-xs font-medium text-gray-600">Estimated value</span><span className="font-semibold text-gray-900">{project.estimated_cost ? '₹' + Number(project.estimated_cost).toLocaleString('en-IN') : '—'}</span></div>
                  <div><span className="block text-xs font-medium text-gray-600">Completion</span><span className="font-semibold text-gray-900">{pct}%</span></div>
                </div>
                <p className="text-sm text-gray-700">Schedule: {formatDate(project.start_date)} – {formatDate(project.end_date)}</p>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
