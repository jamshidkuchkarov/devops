<?php

namespace App\Models\Turon;

use Illuminate\Database\Eloquent\Relations\HasMany;

class Branch extends TuronModel
{
    /**
     * @var string
     */
    protected $table = 'branches';

    /**
     * @return HasMany<SchoolClass, $this>
     */
    public function classes(): HasMany
    {
        return $this->hasMany(SchoolClass::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_head_office' => 'boolean',
        ];
    }
}
