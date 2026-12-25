<?php

namespace App\Models\Turon;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentEnrollment extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'student_enrollments';

    /**
     * @return BelongsTo<Student, $this>
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }
}
