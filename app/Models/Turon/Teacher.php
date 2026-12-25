<?php

namespace App\Models\Turon;

class Teacher extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'teachers';

    /**
     * "Last First", the order Turon v2 shows names in.
     */
    public function fullName(): string
    {
        return trim($this->last_name.' '.$this->first_name);
    }
}
