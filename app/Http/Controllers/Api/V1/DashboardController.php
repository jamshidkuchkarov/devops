<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class DashboardController extends Controller
{
    public const string UserCountsCacheKey = 'dashboard.user_counts';

    /**
     * How long the user counts are reused: counting every row of a large
     * table on each request is what slows this endpoint down under load.
     */
    private const int UserCountsLifetimeInSeconds = 60;

    /**
     * Numbers shown on the panel's home page.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $tokenLifetimeInMinutes = config('sanctum.expiration');

        $activeSessions = $request->user()->tokens()
            ->when($tokenLifetimeInMinutes, fn ($query) => $query->where('created_at', '>', now()->subMinutes($tokenLifetimeInMinutes)))
            ->count();

        /** @var array{users_total: int, users_last_7_days: int} $userCounts */
        $userCounts = Cache::remember(self::UserCountsCacheKey, self::UserCountsLifetimeInSeconds, fn (): array => [
            'users_total' => User::count(),
            'users_last_7_days' => User::where('created_at', '>=', now()->subDays(7))->count(),
        ]);

        return response()->json([
            'data' => [
                ...$userCounts,
                'active_sessions' => $activeSessions,
            ],
        ]);
    }
}
