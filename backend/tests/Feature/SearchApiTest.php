<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Lead;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SearchApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_search_matches_client_and_lead_display_names(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $client = Client::create(['company_name' => 'Sunrise Infra']);
        $lead = Lead::withoutEvents(function () use ($user) {
            return Lead::create([
                'company_name' => 'Sunrise Infra',
                'project_name' => 'Sunrise Business Park',
                'contact_person' => 'Kavya Reddy',
                'created_by' => $user->id,
            ]);
        });

        $project = Project::create([
            'client_id' => $client->id,
            'lead_id' => $lead->id,
            'status' => 'In Progress',
            'project_manager_id' => $user->id,
        ]);

        $this->getJson('/api/v1/search?query=Sunrise%20Business%20Park')
            ->assertOk()
            ->assertJsonPath('data.projects.0.id', $project->id)
            ->assertJsonPath('data.projects.0.lead.project_name', 'Sunrise Business Park');

        $this->getJson('/api/v1/search?query=Sunrise%20Infra')
            ->assertOk()
            ->assertJsonPath('data.projects.0.id', $project->id);
    }
}
