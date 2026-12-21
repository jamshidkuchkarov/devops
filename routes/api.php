<?php

use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\MeController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\StatusController;
use App\Http\Controllers\Api\V1\UserController;
use Illuminate\Support\Facades\Route;

/*
 * Every route here is served under /api/v1 (see bootstrap/app.php).
 * The React app in frontend/ talks to the backend only through these routes.
 */

Route::get('/status', StatusController::class)->name('api.v1.status');

Route::prefix('auth')->name('api.v1.auth.')->group(function (): void {
    Route::middleware('throttle:10,1')->group(function (): void {
        Route::post('/register', RegisterController::class)->name('register');
        Route::post('/login', LoginController::class)->name('login');
    });

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/me', MeController::class)->name('me');
        Route::post('/logout', LogoutController::class)->name('logout');
    });
});

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/dashboard', DashboardController::class)->name('api.v1.dashboard');

    // Administrators only: see UserPolicy.
    Route::apiResource('users', UserController::class)->names('api.v1.users');
});
