<?php

namespace App\Http\Controllers\Api\V1\Academic;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Academic\SchoolClassIndexRequest;
use App\Http\Resources\Api\V1\Academic\SchoolClassResource;
use App\Models\Turon\AcademicYear;
use App\Models\Turon\SchoolClass;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SchoolClassController extends Controller
{
    /**
     * Active classes of a branch, youngest first.
     */
    public function index(SchoolClassIndexRequest $request): AnonymousResourceCollection
    {
        $classes = SchoolClass::query()
            ->where('branch_id', $request->integer('branch_id'))
            ->where('status', 'active')
            ->with('homeroomTeacher')
            ->withCount(['enrollments as students_count' => $this->currentEnrollments(...)])
            ->orderBy('level')
            ->orderBy('name')
            ->get();

        return SchoolClassResource::collection($classes);
    }

    /**
     * One class, for the header of its page.
     */
    public function show(SchoolClass $schoolClass): SchoolClassResource
    {
        $schoolClass->load(['branch', 'homeroomTeacher'])
            ->loadCount(['enrollments as students_count' => $this->currentEnrollments(...)]);

        return SchoolClassResource::make($schoolClass);
    }

    /**
     * Narrows enrollments to students in the class this academic year.
     */
    private function currentEnrollments(Builder $query): void
    {
        $query->where('status', 'active')->where('academic_year_id', AcademicYear::current()?->id);
    }
}
