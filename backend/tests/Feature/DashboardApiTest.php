<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardApiTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        \Illuminate\Support\Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_dashboard_reports_consistent_business_metrics_and_all_lead_stages(): void
    {
        \Illuminate\Support\Carbon::setTestNow('2026-12-04 10:00:00');
        Cache::flush();

        $user = User::factory()->create(['role' => 'Admin']);
        Sanctum::actingAs($user);

        $client = Client::create(['company_name' => 'Demo Client']);

        $leads = Lead::withoutEvents(function () use ($user) {
            return collect([
                ['company_name' => 'Won Lead', 'project_name' => 'Won Lead Project', 'status' => 'Won', 'created_at' => now()->subDays(2)],
                ['company_name' => 'New Lead', 'status' => 'New Lead', 'created_at' => now()],
                ['company_name' => 'Old Lead', 'status' => 'Qualification', 'created_at' => now()->subDays(10)],
            ])->map(function ($attributes) use ($user) {
                $createdAt = $attributes['created_at'];
                unset($attributes['created_at']);
                $lead = Lead::create(array_merge($attributes, [
                    'contact_person' => 'Demo Contact',
                    'created_by' => $user->id,
                ]));
                $lead->forceFill(['created_at' => $createdAt])->saveQuietly();

                return $lead;
            });
        });

        $project = Project::create([
            'client_id' => $client->id,
            'lead_id' => $leads[0]->id,
            'status' => 'In Progress',
            'project_manager_id' => $user->id,
        ]);

        $invoice = Invoice::create([
            'project_id' => $project->id,
            'invoice_number' => 'INV-TEST-001',
            'amount' => 1000,
            'tax_amount' => 0,
            'total_amount' => 1000,
            'issue_date' => now()->subDays(10),
            'due_date' => now()->subDay(),
            'status' => 'Sent',
            'created_by' => $user->id,
        ]);

        Invoice::create([
            'project_id' => $project->id,
            'invoice_number' => 'INV-TEST-DRAFT',
            'amount' => 500,
            'tax_amount' => 0,
            'total_amount' => 500,
            'issue_date' => now(),
            'due_date' => now()->addDays(7),
            'status' => 'Draft',
            'created_by' => $user->id,
        ]);

        Payment::create([
            'invoice_id' => $invoice->id,
            'amount' => 300,
            'payment_date' => now(),
            'recorded_by' => $user->id,
        ]);

        Task::create([
            'title' => 'Prepare proposal',
            'project_id' => $project->id,
            'assigned_to' => $user->id,
            'created_by' => $user->id,
            'due_date' => now()->addDays(2),
            'status' => 'Pending',
            'priority' => 'High',
        ]);

        $response = $this->getJson('/api/v1/dashboard');

        $response->assertOk()
            ->assertJsonPath('data.kpis.total_leads', 3)
            ->assertJsonPath('data.kpis.new_leads_this_week', 2)
            ->assertJsonPath('data.kpis.won_leads', 1)
            ->assertJsonPath('data.kpis.lead_win_rate', 33.3)
            ->assertJsonPath('data.kpis.payments_received_this_month', 300)
            ->assertJsonPath('data.kpis.outstanding_balance', 700)
            ->assertJsonPath('data.kpis.overdue_invoices', 1)
            ->assertJsonPath('data.kpis.active_projects', 1)
            ->assertJsonPath('data.sales_funnel.New Lead', 1)
            ->assertJsonPath('data.sales_funnel.Initial Contact', 0)
            ->assertJsonPath('data.sales_funnel.Qualification', 1)
            ->assertJsonPath('data.sales_funnel.Won', 1)
            ->assertJsonPath('data.upcoming_tasks.0.title', 'Prepare proposal')
            ->assertJsonPath('data.project_progress.0.name', 'Won Lead Project');
    }
}
