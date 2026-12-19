<?php

use App\Http\Controllers\Api\V1\StatusController;
use Illuminate\Support\Facades\Route;

/*
 * Every route here is served under /api/v1 (see bootstrap/app.php).
 * The React app in frontend/ talks to the backend only through these routes.
 */

Route::get('/status', StatusController::class)->name('api.v1.status');
