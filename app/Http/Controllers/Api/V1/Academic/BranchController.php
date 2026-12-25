<?php

namespace App\Http\Controllers\Api\V1\Academic;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Academic\BranchResource;
use App\Models\Turon\AcademicYear;
use App\Models\Turon\Branch;
use App\Models\Turon\StudentEnrollment;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BranchController extends Controller
{
    /**
     * Schools and kindergartens, each with its number of current students.
     */
    public function index(): AnonymousResourceCollection
    {
        $year = AcademicYear::current();

        $studentCounts = $year === null ? collect() : StudentEnrollment::query()
            ->where('academic_year_id', $year->id)
            ->where('status', 'active')
            ->groupBy('branch_id')
            ->selectRaw('branch_id, count(*) as total')
            ->pluck('total', 'branch_id');

        $branches = Branch::query()
            ->where('is_head_office', false)
            ->orderBy('name')
            ->get()
            ->each(fn (Branch $branch) => $branch->setAttribute('students_count', $studentCounts[$branch->id] ?? 0));

        return BranchResource::collection($branches);
    }
}
