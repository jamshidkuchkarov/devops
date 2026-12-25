<?php

namespace App\Models\Turon;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SchoolClass extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'classes';

    /**
     * @return BelongsTo<Branch, $this>
     */
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    /**
     * @return BelongsTo<Teacher, $this>
     */
    public function homeroomTeacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class, 'homeroom_teacher_id');
    }

    /**
     * @return HasMany<StudentEnrollment, $this>
     */
    public function enrollments(): HasMany
    {
        return $this->hasMany(StudentEnrollment::class, 'class_id');
    }

    /**
     * Students currently in the class in the given year.
     *
     * @return HasMany<StudentEnrollment, $this>
     */
    public function activeEnrollments(AcademicYear $year): HasMany
    {
        return $this->enrollments()->where('academic_year_id', $year->id)->where('status', 'active');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'level' => 'integer',
            'capacity' => 'integer',
        ];
    }
}
