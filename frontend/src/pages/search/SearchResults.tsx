import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { searchService } from '../../services/searchService';
import { User, Briefcase, CheckSquare, FileText } from 'lucide-react';

interface SearchResultGroup {
    leads?: any[];
    projects?: any[];
    tasks?: any[];
    documents?: any[];
}

export const SearchResults: React.FC = () => {
    const [searchParams] = useSearchParams();
    const query = searchParams.get('q') || '';
    const navigate = useNavigate();
    const [results, setResults] = useState<SearchResultGroup>({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (query) {
            fetchResults(query);
        }
    }, [query]);

    const fetchResults = async (q: string) => {
        setLoading(true);
        setError('');
        try {
            const response = await searchService.search(q);
            setResults(response.data || {});
        } catch {
            setError('Search could not be completed. Check your connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    const totalResults =
        (results.leads?.length || 0) +
        (results.projects?.length || 0) +
        (results.tasks?.length || 0) +
        (results.documents?.length || 0);

    if (loading) return <div className="p-8 flex justify-center"><LoadingSpinner /></div>;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Search Results</h1>
                <p className="text-gray-500 mt-1">
                    {totalResults} results for &ldquo;<strong>{query}</strong>&rdquo;
                </p>
            </div>

            {!query && (
                <Card className="p-8 text-center">
                    <p className="text-gray-500">Enter a search term to find leads, projects, tasks, and documents.</p>
                </Card>
            )}

            {error && (
                <Card className="flex flex-col gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={() => void fetchResults(query)} className="min-h-10 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700">
                        Retry search
                    </button>
                </Card>
            )}

            {/* Leads */}
            {results.leads && results.leads.length > 0 && (
                <Card className="p-6">
                    <div className="flex items-center space-x-2 mb-4">
                        <User className="w-5 h-5 text-blue-500" />
                        <h2 className="text-lg font-semibold text-gray-900">Leads ({results.leads.length})</h2>
                    </div>
                    <div className="divide-y">
                        {results.leads.map((lead: any) => (
                            <button
                                type="button"
                                key={lead.id}
                                className="flex w-full items-center justify-between rounded px-2 py-3 text-left transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                                onClick={() => navigate(`/leads/${lead.id}`)}
                            >
                                <div>
                                    <p className="font-medium text-gray-900">{lead.company_name || lead.name}</p>
                                    <p className="text-sm text-gray-500">{lead.email}</p>
                                </div>
                                <Badge variant={lead.status === 'Won' ? 'success' : lead.status === 'Lost' ? 'danger' : 'info'}>
                                    {lead.status}
                                </Badge>
                            </button>
                        ))}
                    </div>
                </Card>
            )}

            {/* Projects */}
            {results.projects && results.projects.length > 0 && (
                <Card className="p-6">
                    <div className="flex items-center space-x-2 mb-4">
                        <Briefcase className="w-5 h-5 text-purple-500" />
                        <h2 className="text-lg font-semibold text-gray-900">Projects ({results.projects.length})</h2>
                    </div>
                    <div className="divide-y">
                        {results.projects.map((project: any) => (
                            <button
                                type="button"
                                key={project.id}
                                className="flex w-full items-center justify-between rounded px-2 py-3 text-left transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                                onClick={() => navigate(`/projects/${project.id}`)}
                            >
                                <div>
                                    <p className="font-medium text-gray-900">{project.lead?.project_name || project.name}</p>
                                    <p className="text-sm text-gray-500">{project.client?.company_name || 'No client'}</p>
                                </div>
                                <Badge variant={project.status === 'Completed' ? 'success' : project.status === 'In Progress' ? 'info' : 'default'}>
                                    {project.status}
                                </Badge>
                            </button>
                        ))}
                    </div>
                </Card>
            )}

            {/* Tasks */}
            {results.tasks && results.tasks.length > 0 && (
                <Card className="p-6">
                    <div className="flex items-center space-x-2 mb-4">
                        <CheckSquare className="w-5 h-5 text-green-500" />
                        <h2 className="text-lg font-semibold text-gray-900">Tasks ({results.tasks.length})</h2>
                    </div>
                    <div className="divide-y">
                        {results.tasks.map((task: any) => (
                            <button
                                type="button"
                                key={task.id}
                                className="flex w-full items-center justify-between rounded px-2 py-3 text-left transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                                onClick={() => navigate(`/tasks/${task.id}/edit`)}
                            >
                                <div>
                                    <p className="font-medium text-gray-900">{task.title}</p>
                                    <p className="text-sm text-gray-500">Due: {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date'}</p>
                                </div>
                                <Badge variant={task.priority === 'High' ? 'danger' : task.priority === 'Medium' ? 'warning' : 'default'}>
                                    {task.priority}
                                </Badge>
                            </button>
                        ))}
                    </div>
                </Card>
            )}

            {/* Documents */}
            {results.documents && results.documents.length > 0 && (
                <Card className="p-6">
                    <div className="flex items-center space-x-2 mb-4">
                        <FileText className="w-5 h-5 text-yellow-500" />
                        <h2 className="text-lg font-semibold text-gray-900">Documents ({results.documents.length})</h2>
                    </div>
                    <div className="divide-y">
                        {results.documents.map((document: any) => (
                            <div key={document.id} className="flex items-center justify-between gap-3 rounded px-2 py-3 hover:bg-gray-50">
                                <div>
                                    <p className="font-medium text-gray-900">{document.name}</p>
                                    <p className="text-sm text-gray-500">{document.project?.name || 'Project document'}</p>
                                </div>
                                {document.project?.id && (
                                    <button
                                        type="button"
                                        onClick={() => navigate(`/projects/${document.project.id}`)}
                                        className="min-h-10 shrink-0 rounded-md px-2 text-sm font-semibold text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                                    >
                                        Open project
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {query && totalResults === 0 && !loading && (
                <Card className="p-8 text-center">
                    <p className="text-gray-500">No results found for &ldquo;<strong>{query}</strong>&rdquo;.</p>
                    <p className="text-sm text-gray-400 mt-2">Try different keywords or check your spelling.</p>
                </Card>
            )}
        </div>
    );
};
