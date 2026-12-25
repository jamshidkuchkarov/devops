<?php

use App\Http\Controllers\Api\V1\Academic\BranchController;
use App\Http\Controllers\Api\V1\Academic\ClassAttendanceController;
use App\Http\Controllers\Api\V1\Academic\ClassScheduleController;
use App\Http\Controllers\Api\V1\Academic\ClassStudentController;
use App\Http\Controllers\Api\V1\Academic\SchoolClassController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\MeController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\StatusController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Middleware\EnsureAcademicAccess;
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

    /*
     * Turon v2's academic data, read-only. Administrators only: it names real children.
     */
    Route::prefix('academic')
        ->name('api.v1.academic.')
        ->middleware(EnsureAcademicAccess::class)
        ->group(function (): void {
            Route::get('/branches', [BranchController::class, 'index'])->name('branches.index');
            Route::get('/classes', [SchoolClassController::class, 'index'])->name('classes.index');
            Route::get('/classes/{schoolClass}', [SchoolClassController::class, 'show'])->name('classes.show');
            Route::get('/classes/{schoolClass}/students', ClassStudentController::class)->name('classes.students');
            Route::get('/classes/{schoolClass}/schedule', ClassScheduleController::class)->name('classes.schedule');
            Route::get('/classes/{schoolClass}/attendance', ClassAttendanceController::class)->name('classes.attendance');
        });
});
