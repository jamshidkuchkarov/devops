<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

/**
 * Guards the academic endpoints before anything touches the Turon database.
 *
 * It runs ahead of route model binding (see bootstrap/app.php): otherwise
 * looking up the {schoolClass} in the URL would query Turon first, for
 * users who may not read it and where no Turon database is configured.
 */
class EnsureAcademicAccess
{
    /**
     * Refuse non-administrators with 403, and answer 503 where no Turon
     * database is configured, such as on staging.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        Gate::authorize('view-academic');

        if (blank(config('database.connections.turon.database'))) {
            return response()->json(['message' => 'The Turon database is not configured.'], 503);
        }

        return $next($request);
    }
}
