<?php

namespace App\Http\Resources\Api\V1\Academic;

use App\Models\Turon\SchoolClass;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin SchoolClass
 */
class SchoolClassResource extends JsonResource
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
            'name' => $this->name,
            'level' => $this->level,
            'language' => $this->language,
            'capacity' => $this->capacity,
            'students_count' => (int) $this->students_count,
            'homeroom_teacher' => $this->homeroomTeacher?->fullName(),
            'branch' => $this->whenLoaded('branch', fn (): array => [
                'id' => $this->branch->id,
                'name' => $this->branch->name,
            ]),
        ];
    }
}
