<?php

namespace App\Http\Requests\Api\V1\Academic;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;

class ClassAttendanceRequest extends FormRequest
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
            'date' => ['nullable', 'date_format:Y-m-d'],
        ];
    }

    /**
     * The requested day; today when none is given.
     */
    public function day(): Carbon
    {
        return $this->filled('date') ? Carbon::parse($this->validated('date'))->startOfDay() : Carbon::today();
    }
}
