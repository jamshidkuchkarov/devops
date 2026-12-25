<?php

namespace App\Models\Turon;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClassSubject extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'class_subjects';

    /**
     * @return BelongsTo<Subject, $this>
     */
    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }
}
