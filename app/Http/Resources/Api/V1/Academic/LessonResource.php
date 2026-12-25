<?php

namespace App\Http\Resources\Api\V1\Academic;

use App\Models\Turon\Schedule;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Schedule
 */
class LessonResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $teacher = $this->substituteTeacher ?? $this->teacher;

        return [
            'id' => $this->id,
            'date' => $this->schedule_date?->toDateString(),
            'day_of_week' => $this->schedule_date?->dayOfWeekIso ?? $this->day_of_week,
            'start_time' => substr((string) $this->start_time, 0, 5),
            'end_time' => substr((string) $this->end_time, 0, 5),
            'subject' => $this->classSubject?->subject?->name,
            'teacher' => $teacher?->fullName(),
            'is_substitute' => $this->substituteTeacher !== null,
            'room' => $this->room?->name,
            'group' => $this->group?->name,
        ];
    }
}
