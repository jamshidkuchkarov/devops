<?php

namespace App\Http\Controllers\Api\V1\Academic;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Academic\ClassScheduleRequest;
use App\Http\Resources\Api\V1\Academic\LessonPeriodResource;
use App\Http\Resources\Api\V1\Academic\LessonResource;
use App\Models\Turon\AcademicYear;
use App\Models\Turon\ClassSubject;
use App\Models\Turon\LessonPeriod;
use App\Models\Turon\Schedule;
use App\Models\Turon\SchoolClass;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class ClassScheduleController extends Controller
{
    /**
     * School days shown in a week: Monday to Saturday.
     */
    private const int SchoolDays = 6;

    /**
     * The class's lessons for one week, the same ones Turon v2 shows.
     */
    public function __invoke(ClassScheduleRequest $request, SchoolClass $schoolClass): JsonResponse
    {
        $weekStart = $request->weekStart();
        $weekEnd = $weekStart->copy()->addDays(self::SchoolDays - 1);
        $classSubjectIds = $this->classSubjectIds($schoolClass);

        $lessons = Schedule::query()
            ->whereIn('class_subject_id', $classSubjectIds)
            ->where('status', 'active')
            ->whereBetween('schedule_date', [$weekStart->toDateString(), $weekEnd->toDateString()])
            ->where(function (Builder $query) use ($schoolClass): void {
                $query->whereNull('for_class_id')->orWhere('for_class_id', $schoolClass->id);
            })
            ->with(['classSubject.subject', 'teacher', 'substituteTeacher', 'room', 'group'])
            ->orderBy('schedule_date')
            ->orderBy('start_time')
            ->get();

        $days = collect(range(0, self::SchoolDays - 1))->map(fn (int $offset): array => [
            'day_of_week' => $offset + 1,
            'date' => $weekStart->copy()->addDays($offset)->toDateString(),
        ]);

        return response()->json([
            'data' => [
                'week_start' => $weekStart->toDateString(),
                'days' => $days,
                'periods' => LessonPeriodResource::collection(LessonPeriod::forBranchAndLevel($schoolClass->branch_id, $schoolClass->level)),
                'lessons' => LessonResource::collection($lessons),
            ],
        ]);
    }

    /**
     * The class's subjects this year, plus the subjects pooled with them:
     * a pooled subject is taught to students of several classes together.
     *
     * @return list<int>
     */
    private function classSubjectIds(SchoolClass $schoolClass): array
    {
        $year = AcademicYear::current();

        if ($year === null) {
            return [];
        }

        $subjects = ClassSubject::query()
            ->where('class_id', $schoolClass->id)
            ->where('academic_year_id', $year->id)
            ->where('status', 'active')
            ->get(['id', 'pool_id']);

        $poolIds = $subjects->pluck('pool_id')->filter()->unique();

        $pooled = $poolIds->isEmpty() ? collect() : ClassSubject::query()->whereIn('pool_id', $poolIds)->pluck('id');

        return $subjects->pluck('id')->merge($pooled)->unique()->values()->all();
    }
}
