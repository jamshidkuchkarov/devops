<?php

namespace App\Http\Resources\Api\V1\Academic;

use App\Models\Turon\Branch;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Branch
 */
class BranchResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array{id: int, name: string, type: string|null, students_count: int}
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'type' => $this->branch_type,
            'students_count' => (int) $this->students_count,
        ];
    }
}
