<?php

namespace App\Http\Controllers;

use App\Models\Lead;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $cacheKey = 'dashboard_data_v2_' . auth()->id();

        $data = Cache::remember($cacheKey, 60, function () {
            return [
                'kpis' => $this->getKPIs(),
                'sales_funnel' => $this->getSalesFunnel(),
                'upcoming_tasks' => $this->getUpcomingTasks(),
                'ai_insights' => $this->getAIInsights(),
                'project_progress' => $this->getProjectProgress(),
            ];
        });

        return response()->json(['data' => $data]);
    }

    private function getKPIs()
    {
        $totalLeads = Lead::count();
        $wonLeads = Lead::where('status', 'Won')->count();
        
        $paymentsReceivedThisMonth = Payment::whereYear('payment_date', now()->year)
            ->whereMonth('payment_date', now()->month)
            ->sum('amount');
        
        $activeProjects = Project::whereIn('status', ['Planning', 'In Progress'])->count();
        
        $paymentTotals = DB::table('payments')
            ->select('invoice_id')
            ->selectRaw('SUM(amount) as paid_amount')
            ->groupBy('invoice_id');

        $openInvoices = DB::table('invoices')
            ->leftJoinSub($paymentTotals, 'payment_totals', function ($join) {
                $join->on('invoices.id', '=', 'payment_totals.invoice_id');
            })
            ->whereNotIn('invoices.status', ['Draft', 'Cancelled']);
        
        $outstandingBalance = (clone $openInvoices)
            ->selectRaw(
                'COALESCE(SUM(CASE WHEN invoices.total_amount > COALESCE(payment_totals.paid_amount, 0) THEN invoices.total_amount - COALESCE(payment_totals.paid_amount, 0) ELSE 0 END), 0) as balance'
            )
            ->value('balance');

        $overdueInvoices = (clone $openInvoices)
            ->whereDate('invoices.due_date', '<', today())
            ->whereRaw('invoices.total_amount > COALESCE(payment_totals.paid_amount, 0)')
            ->count();

        return [
            'total_leads' => $totalLeads,
            'new_leads_this_week' => Lead::where('created_at', '>=', now()->subDays(7))->count(),
            'won_leads' => $wonLeads,
            'lead_win_rate' => $totalLeads > 0 ? round(($wonLeads / $totalLeads) * 100, 1) : 0,
            'payments_received_this_month' => (float) $paymentsReceivedThisMonth,
            'active_projects' => $activeProjects,
            'outstanding_balance' => (float) $outstandingBalance,
            'overdue_invoices' => $overdueInvoices,
        ];
    }

    private function getSalesFunnel()
    {
        $counts = Lead::select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->get()
            ->pluck('count', 'status');

        return collect([
            'New Lead',
            'Initial Contact',
            'Qualification',
            'Tech Call',
            'Site Visit',
            'Proposal',
            'Won',
            'Lost',
        ])->mapWithKeys(fn ($status) => [$status => (int) ($counts[$status] ?? 0)]);
    }

    private function getUpcomingTasks()
    {
        return Task::with(['assignedUser', 'project'])
            ->where('assigned_to', auth()->id())
            ->where('status', '!=', 'Completed')
            ->whereDate('due_date', '>=', today())
            ->orderBy('due_date')
            ->limit(5)
            ->get();
    }

    private function getAIInsights()
    {
        $highScoreLeads = Lead::where('ai_score', '>=', 70)
            ->where('status', 'not in', ['Won', 'Lost'])
            ->orderBy('ai_score', 'desc')
            ->limit(5)
            ->get();

        $atRiskProjects = Project::whereIn('ai_delay_risk', ['High', 'Medium'])
            ->whereIn('status', ['Planning', 'In Progress'])
            ->orderByRaw("CASE ai_delay_risk WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END")
            ->limit(5)
            ->get();

        return [
            'high_score_leads' => $highScoreLeads,
            'at_risk_projects' => $atRiskProjects,
        ];
    }

    private function getProjectProgress()
    {
        return Project::with(['milestones', 'client', 'lead'])
            ->whereIn('status', ['Planning', 'In Progress'])
            ->limit(5)
            ->get()
            ->map(function ($project) {
                $totalMilestones = $project->milestones->count();
                $completedMilestones = $project->milestones->where('status', 'Completed')->count();
                $progress = $totalMilestones > 0 ? ($completedMilestones / $totalMilestones) * 100 : 0;

                return [
                    'id' => $project->id,
                    'name' => $project->lead?->project_name ?: $project->name,
                    'client' => $project->client?->company_name,
                    'progress' => round($progress, 2),
                    'status' => $project->status,
                ];
            });
    }
}
