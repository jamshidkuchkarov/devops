<?php

namespace App\Http\Resources\Api\V1\Academic;

use App\Models\Turon\Student;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The attendance relation is set by the attendance endpoint for one day.
 *
 * Only what a class list needs: passport, address and phone numbers stay in Turon v2.
 *
 * @mixin Student
 */
class StudentResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'full_name' => $this->fullName(),
            'student_code' => $this->student_code,
            'gender' => $this->gender,
            'date_of_birth' => $this->date_of_birth?->toDateString(),
            'attendance' => $this->whenLoaded('attendance', fn (): ?array => $this->attendance === null ? null : [
                'status' => $this->attendance->status,
                'comment' => $this->attendance->comment,
            ]),
        ];
    }
}
