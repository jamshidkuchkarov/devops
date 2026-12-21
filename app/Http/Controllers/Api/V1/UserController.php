<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\IndexUserRequest;
use App\Http\Requests\Api\V1\StoreUserRequest;
use App\Http\Requests\Api\V1\UpdateUserRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class UserController extends Controller
{
    /**
     * List accounts, newest first.
     *
     * Pages are addressed by cursor instead of page number: no row count and
     * no OFFSET, so the last page of a large table is as fast as the first.
     */
    public function index(IndexUserRequest $request): AnonymousResourceCollection
    {
        $search = (string) $request->validated('search');

        $users = User::query()
            ->when($search !== '', function (Builder $query) use ($search): void {
                $pattern = '%'.addcslashes($search, '%_\\').'%';

                $query->where(function (Builder $query) use ($pattern): void {
                    $query->whereLike('name', $pattern)->orWhereLike('email', $pattern);
                });
            })
            ->orderByDesc('id')
            ->cursorPaginate($request->integer('per_page', IndexUserRequest::DefaultPerPage))
            ->withQueryString();

        return UserResource::collection($users);
    }

    /**
     * Create an account on someone's behalf.
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $user = new User($request->safe()->only(['name', 'email', 'password']));
        $user->is_admin = $request->boolean('is_admin');
        $user->save();

        Cache::forget(DashboardController::UserCountsCacheKey);

        return UserResource::make($user)->response()->setStatusCode(201);
    }

    /**
     * Display the specified resource.
     */
    public function show(User $user): UserResource
    {
        Gate::authorize('view', $user);

        return UserResource::make($user);
    }

    /**
     * Update an account. A new password signs the account out everywhere
     * except the session that made the change.
     */
    public function update(UpdateUserRequest $request, User $user): UserResource
    {
        $user->fill($request->safe()->only(['name', 'email']));

        if ($request->has('is_admin')) {
            $user->is_admin = $request->boolean('is_admin');
        }

        $changesPassword = $request->filled('password');

        if ($changesPassword) {
            $user->password = $request->validated('password');
        }

        DB::transaction(function () use ($request, $user, $changesPassword): void {
            $user->save();

            if ($changesPassword) {
                $user->tokens()->whereKeyNot($request->user()->currentAccessToken()->getKey())->delete();
            }
        });

        return UserResource::make($user);
    }

    /**
     * Delete an account together with its sessions.
     */
    public function destroy(User $user): Response
    {
        Gate::authorize('delete', $user);

        DB::transaction(function () use ($user): void {
            $user->tokens()->delete();
            $user->delete();
        });

        Cache::forget(DashboardController::UserCountsCacheKey);

        return response()->noContent();
    }
}
