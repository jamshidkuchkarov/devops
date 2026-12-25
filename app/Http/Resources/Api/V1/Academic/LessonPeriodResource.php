<?php

namespace App\Http\Resources\Api\V1\Academic;

use App\Models\Turon\LessonPeriod;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin LessonPeriod
 */
class LessonPeriodResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array{number: int, label: string|null, start_time: string, end_time: string}
     */
    public function toArray(Request $request): array
    {
        return [
            'number' => (int) $this->period_number,
            'label' => $this->label,
            'start_time' => substr((string) $this->start_time, 0, 5),
            'end_time' => substr((string) $this->end_time, 0, 5),
        ];
    }
}
