<?php

namespace App\Models\Turon;

use Illuminate\Database\Eloquent\Model;
use LogicException;

/**
 * A row of the Turon v2 database, which this application only reads.
 *
 * The database user is read-only as well; refusing writes here makes a
 * mistake fail loudly in tests instead of at the database.
 */
abstract class TuronModel extends Model
{
    /**
     * @var string
     */
    protected $connection = 'turon';

    /**
     * Refuse every write before it reaches the database.
     */
    protected static function booted(): void
    {
        $refuse = static function (): never {
            throw new LogicException('Turon data is read-only.');
        };

        static::saving($refuse);
        static::deleting($refuse);
    }
}
