"use client";

// One entry in the dropdown: `value` is what gets saved to the database,
// `label` is what the user reads on screen.
type Option = { value: string; label: string }

type SelectFieldProps = {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: Option[];          // the list of choices
    placeholder?: string;       // optional "nothing picked yet" row
    error?: string;             // message shown in red under the field
}

export default function SelectField({
    id,
    label,
    value,
    onChange,
    options,
    placeholder,
    error,
} : SelectFieldProps) {
    return (
        <div>
            <label htmlFor={id} className="block text-sm font-medium text-gray-700">
                {label}
            </label>

            {/* Controlled exactly like an <input>: React owns the value,
                and onChange is the only way it ever changes. */}
            <select
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                className={`mt-1 h-11 w-full rounded-lg border bg-white px-3 text-base outline-none focus:ring-2 ${
                    error
                        ? "border-red-500 focus:border-red-500 focus:ring-red-200"
                        : "border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                }`}
            >
                {/* Only renders when a placeholder was passed. Its value is ""
                    so "nothing chosen" is distinguishable from a real choice. */}
                {placeholder && <option value="">{placeholder}</option>}

                {/* Turn each option in the array into one <option> element. */}
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>

            {/* The id links this message to the input via aria-describedby,
                so screen readers announce it along with the field. */}
            {error && (
                <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
                    {error}
                </p>
            )}
        </div>
    )
}