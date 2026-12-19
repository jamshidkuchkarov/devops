<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Numbers shown on the panel's home page.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $tokenLifetimeInMinutes = config('sanctum.expiration');

        $activeSessions = $request->user()->tokens()
            ->when($tokenLifetimeInMinutes, fn ($query) => $query->where('created_at', '>', now()->subMinutes($tokenLifetimeInMinutes)))
            ->count();

        return response()->json([
            'data' => [
                'users_total' => User::count(),
                'users_last_7_days' => User::where('created_at', '>=', now()->subDays(7))->count(),
                'active_sessions' => $activeSessions,
            ],
        ]);
    }
}
