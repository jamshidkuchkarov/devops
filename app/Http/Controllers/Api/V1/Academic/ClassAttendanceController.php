<?php

namespace App\Http\Controllers\Api\V1\Academic;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Academic\ClassAttendanceRequest;
use App\Http\Resources\Api\V1\Academic\StudentResource;
use App\Models\Turon\SchoolClass;
use App\Models\Turon\Student;
use App\Models\Turon\StudentAttendance;
use Illuminate\Http\JsonResponse;

class ClassAttendanceController extends Controller
{
    /**
     * Who came to school on one day, student by student, with totals.
     * A student nobody marked that day has a null attendance.
     */
    public function __invoke(ClassAttendanceRequest $request, SchoolClass $schoolClass): JsonResponse
    {
        $day = $request->day();
        $students = ClassStudentController::roster($schoolClass);

        $records = StudentAttendance::query()
            ->where('school_class_id', $schoolClass->id)
            ->whereDate('date', $day)
            ->whereIn('student_id', $students->modelKeys())
            ->get()
            ->keyBy('student_id');

        $students->each(fn (Student $student) => $student->setRelation('attendance', $records->get($student->id)));

        $summary = [
            StudentAttendance::Present => 0,
            StudentAttendance::Absent => 0,
            StudentAttendance::Late => 0,
            StudentAttendance::Excused => 0,
        ];

        foreach ($records as $record) {
            $summary[$record->status] = ($summary[$record->status] ?? 0) + 1;
        }

        return response()->json([
            'data' => [
                'date' => $day->toDateString(),
                'summary' => [...$summary, 'not_marked' => $students->count() - $records->count()],
                'students' => StudentResource::collection($students),
            ],
        ]);
    }
}
