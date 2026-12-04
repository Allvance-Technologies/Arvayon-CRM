<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|string',
            'password' => 'required|string',
        ]);

        $loginField = filter_var($request->email, FILTER_VALIDATE_EMAIL) ? 'email' : 'username';
        $user = User::withTrashed()->where($loginField, $request->email)->first();

        // First-run bootstrap: create the default admin ONLY when the system has no users yet.
        // Credentials come from config() (not env()) so they remain valid under config caching.
        if (!$user && User::withTrashed()->count() === 0) {
            $adminUsername = config('auth.bootstrap_admin.username');
            $adminEmail = config('auth.bootstrap_admin.email');

            if ($request->email === $adminUsername || $request->email === $adminEmail) {
                $user = User::create([
                    'name' => 'System Administrator',
                    'username' => $adminUsername,
                    'email' => $adminEmail,
                    'password' => config('auth.bootstrap_admin.password'),
                    'role' => 'Admin',
                    'is_active' => true,
                ]);
            }
        }

        if (!$user || !Hash::check($request->password, $user->password)) {
            \Log::warning('Failed login attempt', ['login' => $request->email]);
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if ($user->trashed()) {
            $user->restore();
        }

        if (!$user->is_active) {
            throw ValidationException::withMessages([
                'email' => ['Your account has been deactivated.'],
            ]);
        }

        // Update last login
        $user->update(['last_login_at' => now()]);

        // Create token
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully',
        ]);
    }

    public function user(Request $request)
    {
        return response()->json([
            'data' => $request->user(),
        ]);
    }
}
