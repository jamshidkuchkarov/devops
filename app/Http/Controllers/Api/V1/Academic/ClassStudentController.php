<?php

namespace App\Http\Controllers\Api\V1\Academic;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\Academic\StudentResource;
use App\Models\Turon\AcademicYear;
use App\Models\Turon\SchoolClass;
use App\Models\Turon\Student;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ClassStudentController extends Controller
{
    /**
     * Students in the class this academic year, in alphabetical order.
     */
    public function __invoke(SchoolClass $schoolClass): AnonymousResourceCollection
    {
        return StudentResource::collection(self::roster($schoolClass));
    }

    /**
     * @return Collection<int, Student>
     */
    public static function roster(SchoolClass $schoolClass): Collection
    {
        $year = AcademicYear::current();

        if ($year === null) {
            return new Collection;
        }

        return Student::query()
            ->whereIn('id', $schoolClass->activeEnrollments($year)->select('student_id'))
            ->orderBy('last_name')
            ->orderBy('first_name')
            ->get();
    }
}
