<?php

namespace App\Models\Turon;

use Illuminate\Database\Eloquent\Collection;

class LessonPeriod extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'lesson_periods';

    /**
     * Which bell schedule a class level follows, as in Turon v2.
     *
     * @var array<string, list<int>>
     */
    private const array GradeGroups = [
        'primary' => [1, 2, 3, 4],
        'middle' => [5, 6, 7],
        'high' => [8, 9, 10, 11],
    ];

    /**
     * The lesson periods of a branch for a class level, falling back to the
     * periods shared by all branches when the branch has none of its own.
     *
     * @return Collection<int, self>
     */
    public static function forBranchAndLevel(int $branchId, ?int $level): Collection
    {
        $gradeGroup = 'high';

        foreach (self::GradeGroups as $group => $levels) {
            if (in_array($level, $levels, true)) {
                $gradeGroup = $group;
            }
        }

        $periods = static::query()
            ->where('branch_id', $branchId)
            ->where('grade_group', $gradeGroup)
            ->orderBy('period_number')
            ->get();

        if ($periods->isNotEmpty()) {
            return $periods;
        }

        return static::query()
            ->whereNull('branch_id')
            ->where('grade_group', $gradeGroup)
            ->orderBy('period_number')
            ->get();
    }
}
