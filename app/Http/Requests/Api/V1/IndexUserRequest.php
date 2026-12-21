<?php

namespace App\Http\Requests\Api\V1;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class IndexUserRequest extends FormRequest
{
    public const int DefaultPerPage = 20;

    public const int MaxPerPage = 100;

    /**
     * Shorter terms cannot use the trigram indexes and would read the whole table.
     */
    public const int MinSearchLength = 3;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', User::class);
    }

    /**
     * Surrounding spaces are not part of the search term.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->query('search'))) {
            $this->merge(['search' => trim($this->query('search'))]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'min:'.self::MinSearchLength, 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:'.self::MaxPerPage],
            'cursor' => ['nullable', 'string'],
        ];
    }
}
