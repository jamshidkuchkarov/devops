<?php

namespace App\Models\Turon;

class Student extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'students';

    /**
     * "Last First Middle", the order Turon v2 shows names in.
     */
    public function fullName(): string
    {
        return trim(implode(' ', array_filter([$this->last_name, $this->first_name, $this->middle_name])));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
        ];
    }
}
