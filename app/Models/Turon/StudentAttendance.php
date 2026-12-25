<?php

namespace App\Models\Turon;

class StudentAttendance extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'student_attendances';

    public const string Present = 'present';

    public const string Absent = 'absent';

    public const string Late = 'late';

    public const string Excused = 'excused';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date' => 'date',
        ];
    }
}
