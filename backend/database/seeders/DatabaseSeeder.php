<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\AIFeedback;
use App\Models\Attendance;
use App\Models\Client;
use App\Models\EmployeeProfile;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\Milestone;
use App\Models\Payment;
use App\Models\Payroll;
use App\Models\Project;
use App\Models\Proposal;
use App\Models\Quote;
use App\Models\QuoteItem;
use App\Models\SavedFilter;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with demo data for end-to-end testing.
     *
     * Safe to run repeatedly: users are keyed by unique username, and the
     * business data is skipped entirely once clients already exist.
     */
    public function run(): void
    {
        // ------------------------------------------------------------------
        // Users (idempotent — keyed by unique username)
        // ------------------------------------------------------------------
        $userDefs = [
            ['username' => 'admin',     'name' => 'System Administrator', 'email' => 'admin@arvayon.com',     'role' => 'Admin',     'password' => 'admin123'],
            ['username' => 'manager',   'name' => 'Priya Menon',          'email' => 'manager@arvayon.com',   'role' => 'Manager',   'password' => 'password'],
            ['username' => 'sales',     'name' => 'Rahul Verma',          'email' => 'sales@arvayon.com',     'role' => 'Sales',     'password' => 'password'],
            ['username' => 'architect', 'name' => 'Aisha Khan',           'email' => 'architect@arvayon.com', 'role' => 'Architect', 'password' => 'password'],
            ['username' => 'accounts',  'name' => 'David Fernandes',      'email' => 'accounts@arvayon.com',  'role' => 'Accounts',  'password' => 'password'],
        ];

        $users = [];
        foreach ($userDefs as $def) {
            $users[$def['username']] = User::updateOrCreate(
                ['username' => $def['username']],
                [
                    'name'       => $def['name'],
                    'email'      => $def['email'],
                    'role'       => $def['role'],
                    'password'   => Hash::make($def['password']),
                    'is_active'  => true,
                ]
            );
        }

        $admin     = $users['admin'];
        $manager   = $users['manager'];
        $sales     = $users['sales'];
        $architect = $users['architect'];
        $accounts  = $users['accounts'];

        // The LeadObserver writes an Activity row and needs an authenticated user.
        Auth::login($admin);

        // Guard: don't duplicate the demo business dataset on a second run.
        if (Client::exists()) {
            if ($this->command) {
                $this->command->info('Demo business data already present — skipping.');
            }

            return;
        }

        // ------------------------------------------------------------------
        // Employee profiles + HR (attendance / payroll)
        // ------------------------------------------------------------------
        $profileDefs = [
            [$manager,   'Project Manager',   'Operations',            '2023-02-01'],
            [$sales,     'Sales Executive',   'Business Development',  '2023-06-15'],
            [$architect, 'Lead Architect',    'Design',                '2022-11-20'],
            [$accounts,  'Accounts Officer',  'Finance',               '2024-01-10'],
        ];

        foreach ($profileDefs as [$user, $designation, $department, $joinDate]) {
            EmployeeProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'designation' => $designation,
                    'department'  => $department,
                    'phone'       => '+91 98765 ' . str_pad((string) $user->id, 5, '0', STR_PAD_LEFT),
                    'address'     => 'Bengaluru, India',
                    'join_date'   => $joinDate,
                    'status'      => 'Active',
                    'linkedin'    => 'https://linkedin.com/in/' . $user->username,
                ]
            );
        }

        foreach ([$sales, $architect] as $user) {
            Attendance::create([
                'user_id'    => $user->id,
                'date'       => now()->subDay()->toDateString(),
                'clock_in_time'  => now()->subDay()->setTime(9, 30),
                'clock_out_time' => now()->subDay()->setTime(18, 45),
                'status'     => 'Present',
            ]);
            Attendance::create([
                'user_id'    => $user->id,
                'date'       => now()->toDateString(),
                'clock_in_time'  => now()->setTime(9, 45),
                'status'     => 'Present',
            ]);
        }

        Payroll::updateOrCreate(
            ['user_id' => $sales->id, 'billing_cycle' => now()->format('Y-m')],
            [
                'base_salary'      => 45000,
                'overtime_pay'     => 2000,
                'days_present'     => 22,
                'leave_deductions' => 1500,
                'net_payable'      => 45500,
                'status'           => 'Processed',
            ]
        );

        // ------------------------------------------------------------------
        // Clients
        // ------------------------------------------------------------------
        $clientDefs = [
            ['company_name' => 'Skyline Developers',   'contact_person' => 'Ravi Sharma',  'email' => 'ravi@skylinedev.com',   'phone' => '+91 98111 22334', 'address' => 'Whitefield, Bengaluru',   'industry' => 'Real Estate'],
            ['company_name' => 'Greenfield Estates',   'contact_person' => 'Meera Nair',   'email' => 'meera@greenfield.com',  'phone' => '+91 98200 11223', 'address' => 'Kochi, Kerala',           'industry' => 'Real Estate'],
            ['company_name' => 'Urban Nest Builders',  'contact_person' => 'Arjun Patel',  'email' => 'arjun@urbannest.com',   'phone' => '+91 99001 55667', 'address' => 'Ahmedabad, Gujarat',      'industry' => 'Construction'],
            ['company_name' => 'Sunrise Infra',        'contact_person' => 'Kavya Reddy',  'email' => 'kavya@sunriseinfra.com','phone' => '+91 97000 12345', 'address' => 'Hyderabad, Telangana',    'industry' => 'Commercial'],
            ['company_name' => 'Bluewave Homes',       'contact_person' => 'Rohit Das',    'email' => 'rohit@bluewave.com',    'phone' => '+91 96000 77889', 'address' => 'Pune, Maharashtra',       'industry' => 'Real Estate'],
        ];

        $clients = [];
        foreach ($clientDefs as $def) {
            $clients[$def['company_name']] = Client::updateOrCreate(
                ['company_name' => $def['company_name']],
                $def
            );
        }

        // ------------------------------------------------------------------
        // Leads — one per pipeline stage
        // ------------------------------------------------------------------
        $leadDefs = [
            ['company_name' => 'Skyline Developers',  'project_name' => 'Skyline Heights',       'contact_person' => 'Ravi Sharma',  'email' => 'ravi@skylinedev.com',   'phone' => '+91 98111 22334', 'location' => 'Whitefield, Bengaluru', 'source' => 'Website',    'industry' => 'Real Estate', 'estimated_value' => 4500000,  'status' => 'New Lead'],
            ['company_name' => 'Greenfield Estates',  'project_name' => 'Greenfield Villas',     'contact_person' => 'Meera Nair',   'email' => 'meera@greenfield.com',  'phone' => '+91 98200 11223', 'location' => 'Kochi, Kerala',         'source' => 'Referral',   'industry' => 'Real Estate', 'estimated_value' => 6200000,  'status' => 'Qualification'],
            ['company_name' => 'Urban Nest Builders', 'project_name' => 'Urban Nest Tower',      'contact_person' => 'Arjun Patel',  'email' => 'arjun@urbannest.com',   'phone' => '+91 99001 55667', 'location' => 'Ahmedabad, Gujarat',    'source' => 'Cold Call',  'industry' => 'Construction', 'estimated_value' => 8500000, 'status' => 'Proposal'],
            ['company_name' => 'Sunrise Infra',       'project_name' => 'Sunrise Business Park', 'contact_person' => 'Kavya Reddy',  'email' => 'kavya@sunriseinfra.com','phone' => '+91 97000 12345', 'location' => 'Hyderabad, Telangana',  'source' => 'Exhibition', 'industry' => 'Commercial',  'estimated_value' => 12000000, 'status' => 'Won',  'won_date' => now()->subDays(20)->toDateString()],
            ['company_name' => 'Bluewave Homes',      'project_name' => 'Bluewave Residency',    'contact_person' => 'Rohit Das',    'email' => 'rohit@bluewave.com',    'phone' => '+91 96000 77889', 'location' => 'Pune, Maharashtra',     'source' => 'Website',    'industry' => 'Real Estate', 'estimated_value' => 3000000,  'status' => 'Lost', 'lost_reason' => 'Budget constraints'],
        ];

        $leads = [];
        foreach ($leadDefs as $def) {
            $leads[$def['company_name']] = Lead::updateOrCreate(
                ['company_name' => $def['company_name'], 'project_name' => $def['project_name']],
                array_merge($def, [
                    'created_by'          => $admin->id,
                    'assigned_to'         => $sales->id,
                    'project_manager_id'  => $manager->id,
                    'ai_score'            => 78,
                    'ai_score_updated_at' => now(),
                ])
            );
        }

        // ------------------------------------------------------------------
        // Project (from the Won lead) + milestones + tasks
        // ------------------------------------------------------------------
        $wonLead = $leads['Sunrise Infra'];

        $project = Project::create([
            'client_id'          => $clients['Sunrise Infra']->id,
            'lead_id'            => $wonLead->id,
            'description'        => 'Design and project management consultancy for a commercial business park.',
            'status'             => 'In Progress',
            'start_date'         => now()->subDays(30)->toDateString(),
            'end_date'           => now()->addDays(120)->toDateString(),
            'estimated_cost'     => 12000000,
            'actual_cost'        => 3500000,
            'project_manager_id' => $manager->id,
            'area'               => 45000,
            'floors'             => 6,
            'complexity'         => 'High',
            'plot_dimensions'    => '120 x 90 ft',
            'architectural_style'=> 'Contemporary',
            'site_location_link' => 'https://maps.google.com/?q=Hyderabad',
        ]);

        $milestoneDefs = [
            ['name' => 'Concept Design',        'due_date' => now()->subDays(20)->toDateString(), 'status' => 'Completed',   'completed_date' => now()->subDays(22)->toDateString()],
            ['name' => 'Structural Drawings',   'due_date' => now()->addDays(15)->toDateString(),  'status' => 'In Progress'],
            ['name' => 'MEP Coordination',      'due_date' => now()->addDays(45)->toDateString(),  'status' => 'Pending'],
            ['name' => 'Construction Handover', 'due_date' => now()->addDays(120)->toDateString(), 'status' => 'Pending'],
        ];

        $milestones = [];
        foreach ($milestoneDefs as $def) {
            $milestones[$def['name']] = Milestone::create(array_merge($def, ['project_id' => $project->id]));
        }

        $taskDefs = [
            ['title' => 'Prepare concept floor plans',      'assigned_to' => $architect->id, 'status' => 'Completed',   'priority' => 'High',   'due_date' => now()->subDays(18)->toDateString(), 'milestone' => 'Concept Design'],
            ['title' => 'Review structural drawings',       'assigned_to' => $architect->id, 'status' => 'In Progress', 'priority' => 'High',   'due_date' => now()->addDays(10)->toDateString(), 'milestone' => 'Structural Drawings'],
            ['title' => 'Shortlist MEP vendors',            'assigned_to' => $manager->id,   'status' => 'Pending',     'priority' => 'Medium', 'due_date' => now()->addDays(40)->toDateString(), 'milestone' => 'MEP Coordination'],
            ['title' => 'Monthly client progress report',   'assigned_to' => $manager->id,   'status' => 'Pending',     'priority' => 'Urgent', 'due_date' => now()->addDays(3)->toDateString(),  'milestone' => null],
        ];

        foreach ($taskDefs as $def) {
            Task::create([
                'title'        => $def['title'],
                'description'  => 'Auto-seeded demo task.',
                'project_id'   => $project->id,
                'milestone_id' => $def['milestone'] ? $milestones[$def['milestone']]->id : null,
                'assigned_to'  => $def['assigned_to'],
                'created_by'   => $admin->id,
                'due_date'     => $def['due_date'],
                'status'       => $def['status'],
                'priority'     => $def['priority'],
            ]);
        }

        // ------------------------------------------------------------------
        // Invoices + payments
        // ------------------------------------------------------------------
        $invoiceDefs = [
            ['invoice_number' => 'INV-' . date('Y') . '-001', 'amount' => 2000000, 'tax_amount' => 360000, 'total_amount' => 2360000, 'issue_date' => now()->subDays(25)->toDateString(), 'due_date' => now()->subDays(5)->toDateString(),  'status' => 'Paid'],
            ['invoice_number' => 'INV-' . date('Y') . '-002', 'amount' => 1500000, 'tax_amount' => 270000, 'total_amount' => 1770000, 'issue_date' => now()->subDays(10)->toDateString(), 'due_date' => now()->addDays(10)->toDateString(), 'status' => 'Sent'],
        ];

        $invoices = [];
        foreach ($invoiceDefs as $def) {
            $invoice = Invoice::create(array_merge($def, [
                'project_id' => $project->id,
                'created_by' => $accounts->id,
                'notes'      => 'Seeded demo invoice.',
            ]));
            $invoices[] = $invoice;
        }

        Payment::create([
            'invoice_id'            => $invoices[0]->id,
            'amount'                => 2360000,
            'payment_date'          => now()->subDays(20)->toDateString(),
            'payment_method'        => 'Bank Transfer',
            'transaction_reference' => 'TXN-DEMO-1001',
            'recorded_by'           => $accounts->id,
            'notes'                 => 'Full settlement.',
        ]);

        Payment::create([
            'invoice_id'            => $invoices[1]->id,
            'amount'                => 500000,
            'payment_date'          => now()->subDays(3)->toDateString(),
            'payment_method'        => 'Cheque',
            'transaction_reference' => 'CHQ-DEMO-2002',
            'recorded_by'           => $accounts->id,
            'notes'                 => 'Advance received.',
        ]);

        // ------------------------------------------------------------------
        // Proposal + quote (+ items)
        // ------------------------------------------------------------------
        Proposal::create([
            'lead_id'          => $leads['Urban Nest Builders']->id,
            'title'            => 'Design Proposal — Urban Nest Tower',
            'client_name'      => 'Urban Nest Builders',
            'project_location' => 'Ahmedabad, Gujarat',
            'project_area'     => '72000 sq ft',
            'content'          => 'Scope: architectural design, structural consultancy and PMC services.',
            'estimated_value'  => 8500000,
            'status'           => 'Sent',
            'ai_generated'     => true,
            'sent_date'        => now()->subDays(6)->toDateString(),
            'created_by'       => $sales->id,
        ]);

        $quote = Quote::create([
            'lead_id'      => $leads['Skyline Developers']->id,
            'quote_number' => 'QT-' . date('Y') . '-001',
            'subtotal'     => 4000000,
            'tax'          => 720000,
            'total_amount' => 4720000,
            'valid_until'  => now()->addDays(30)->toDateString(),
            'status'       => 'Sent',
            'notes'        => 'Includes 2 revision rounds.',
            'created_by'   => $sales->id,
        ]);

        QuoteItem::create(['quote_id' => $quote->id, 'description' => 'Architectural Design',     'quantity' => 1, 'unit_price' => 2500000, 'total' => 2500000]);
        QuoteItem::create(['quote_id' => $quote->id, 'description' => 'Structural Consultancy',   'quantity' => 1, 'unit_price' => 1500000, 'total' => 1500000]);

        // ------------------------------------------------------------------
        // Activity log, AI feedback, saved filter
        // ------------------------------------------------------------------
        Activity::create([
            'user_id'      => $admin->id,
            'subject_type' => Lead::class,
            'subject_id'   => $wonLead->id,
            'action'       => 'status_changed',
            'description'  => 'Lead marked as Won.',
            'old_value'    => 'Proposal',
            'new_value'    => 'Won',
            'created_at'   => now()->subDays(20),
        ]);

        AIFeedback::create([
            'user_id'          => $sales->id,
            'feedback_type'    => 'lead_score',
            'subject_type'     => Lead::class,
            'subject_id'       => $wonLead->id,
            'rating'           => 5,
            'prediction_value' => '82',
            'actual_outcome'   => 'Won',
            'confidence_score' => 82,
            'notes'            => 'Prediction matched the actual outcome.',
            'created_at'       => now()->subDays(20),
        ]);

        SavedFilter::create([
            'user_id'       => $sales->id,
            'name'          => 'High-value open leads',
            'entity_type'   => 'leads',
            'filter_config' => ['status' => 'Qualification', 'min_value' => 1000000],
            'is_default'    => true,
        ]);
    }
}
