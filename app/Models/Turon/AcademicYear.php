<?php

namespace App\Models\Turon;

class AcademicYear extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'academic_years';

    /**
     * The year that is currently being taught.
     */
    public static function current(): ?self
    {
        return static::query()->where('status', 'active')->latest('start_date')->first();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
        ];
    }
}
