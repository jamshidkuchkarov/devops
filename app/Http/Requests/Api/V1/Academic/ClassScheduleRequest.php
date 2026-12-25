<?php

namespace App\Http\Requests\Api\V1\Academic;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;

class ClassScheduleRequest extends FormRequest
{
    /**
     * Access is checked by the EnsureAcademicAccess middleware.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'week' => ['nullable', 'date_format:Y-m-d'],
        ];
    }

    /**
     * Monday of the requested week; this week when none is given.
     */
    public function weekStart(): Carbon
    {
        $day = $this->filled('week') ? Carbon::parse($this->validated('week')) : Carbon::today();

        return $day->startOfWeek(Carbon::MONDAY);
    }
}
