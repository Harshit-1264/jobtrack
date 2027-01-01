"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import TextField from "@/components/ui/TextField";
import SelectField from "@/components/ui/SelectField";

import {jobTypeLabels, statusLabels} from "@/lib/labels";
import TextAreaField from "@/components/ui/TextAreaField";
import type { ApplicationInput } from "@/lib/validations";

// { companyName: "Company name is required", ... }
// Partial, because most fields have no error most of the time.
type FieldErrors = Partial<Record<keyof ApplicationInput, string>>;

// Gives today's date as "2026-10-18". That exact shape is the only thing
// an <input type="date"> accepts.
// We read the local clock instead of toISOString(), which uses UTC and would
// show yesterday's date between midnight and 5:30am in India.
function todayISO() {
    const d = new Date();

    const yyyy = d.getFullYear();
    // getMonth() starts at 0, so October is 9. Always add 1.
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    // getDate() = day of the month (18). getDay() = day of the week (0-6).
    const dd = String(d.getDate()).padStart(2, "0");

    // padStart(2, "0") turns "5" into "05", because the format needs 2 digits.
    return `${yyyy}-${mm}-${dd}`;
}

// All nine field values live HERE, not inside TextField/SelectField.
// Those components only draw what they are given. Keeping the values in one
// place is what makes it possible to send them all to the API in one go later.
// Two separate callbacks on purpose: today both just close the modal, but
// "the user backed out" and "the row was saved" are different events, and
// only onSuccess should ever trigger things like a toast or a redirect.
export default function ApplicationForm({ 
    onCancel,
    onSuccess,
}:{ 
    onCancel: () => void;
    onSuccess: () => void;
}){
    const [companyName, setCompanyName] = useState("");
    const [jobTitle, setJobTitle] = useState("");
    const [location, setLocation] = useState("");

    const [jobType, setJobType] = useState("");   // empty = nothing picked yet
    const [status, setStatus] = useState("APPLIED");        // matches the Prisma default

    // Starts on today, since you usually log an application the day you apply.
    const [applicationDate, setApplicationDate] = useState(todayISO());
    // These three can be left empty — they are optional in schema.prisma.
    // Note: even type="number" gives us a STRING, so we convert before saving.
    const [salary, setSalary] = useState("");
    const [jobUrl, setJobUrl] = useState("");
    const [notes, setNotes] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);

    // fieldErrors go under their own inputs; formError goes in the red band
    // above the buttons, for problems that belong to no single field.
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState("");

    // Needed for router.refresh() below — the list is a Server Component,
    // so only the server can produce updated HTML for it.
    const router = useRouter();

    async function handleSubmit(event: React.FormEvent) {
        // Without this the browser reloads the whole page, which is what
        // forms did before JavaScript existed. We want to send it ourselves.
        event.preventDefault();

        if(isSubmitting) return;  // already sending — ignore this click
        setIsSubmitting(true);
        // Forget the previous attempt, or fixed fields would stay red.
        setFieldErrors({});
        setFormError("");
        try{
            // Collect all nine values into one object, shaped to match
            // applicationSchema in src/lib/validations.ts.
            const payload = {
                companyName,
                jobTitle,
                location,
                jobType,
                status,
                applicationDate, // "2026-10-18"; z.coerce.date() turns it into a Date
                // Blank optional fields must be ABSENT, not "". z.url() rejects an
                // empty string, and z.number() rejects a string of digits.
                salary: salary ? Number(salary) : undefined,
                jobUrl: jobUrl || undefined,
                notes: notes || undefined,
            };

            const response = await fetch("/api/applications", {
                method: "POST",
                headers: { "Content-Type": "application/json"},
                body: JSON.stringify(payload),
            });
            
            const result = await response.json();

            // fetch only rejects on a network failure. A 400 or 500 still counts
            // as "the request worked", so the status has to be checked by hand.
            // response.ok is true for 200-299.
            if(!response.ok) {
                // Returning early leaves the modal open with the user's typing
                // intact. Only a 400 from Zod carries `fields`; a 500 does not.
                const fields: FieldErrors | undefined = result.error?.fields;
                setFieldErrors(fields ?? {});
                setFormError(
                    fields
                        ? "Please fix the highlighted fields."
                        : result.error?.message ?? "Could not save the application."
                );
                return;
            }

            // The list is rendered on the server, so ask the server to run its
            // Prisma query again and send down fresh HTML.
            router.refresh();

            // refresh() does not block, so the modal closes straight away while
            // the fresh HTML is still on its way.
            onSuccess();
        } catch (error) {
            // fetch itself failed (offline, server down), or the reply was not JSON.
            console.error("Save failed:", error);
            setFormError("Could not save. Check your connection and try again.");
        } finally {
            setIsSubmitting(false);
        }
    }

    // A real <form> means the Enter key submits, exactly as people expect.
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {/* using TextField component here */}
            <TextField 
                id="companyName"
                error={fieldErrors.companyName}
                label="Company Name"
                value={companyName}
                onChange={setCompanyName}
                placeholder="e.g. Google"
            />

            <TextField 
                id="jobTitle"
                error={fieldErrors.jobTitle}
                label="Job Title"
                value={jobTitle}
                onChange={setJobTitle}
                placeholder="e.g. Software Engineer"
            />

            <TextField 
                id="location"
                error={fieldErrors.location}
                label="Location"
                value={location}
                onChange={setLocation}
                placeholder="e.g. San Francisco, CA"
            />

            {/* labels.ts is an object: { FULLTIME: "Full Time", ... }
                SelectField wants an array: [{ value, label }, ...]
                Object.entries() gives [key, value] pairs; .map() reshapes them.
                Built from labels.ts every render, so it can never fall out of
                sync with the Prisma enum. */}
            <SelectField 
                id="jobType"
                error={fieldErrors.jobType}
                label ="Job Type"
                value={jobType}
                onChange={setJobType}
                placeholder="Select a job type"
                options={Object.entries(jobTypeLabels).map(
                    ([value, label]) => ({ value, label })
                )}
            />

            {/* No placeholder: status always has a value, so there is no
                "nothing picked yet" row to show. */}
            <SelectField 
                id="status"
                error={fieldErrors.status}
                label ="Status"
                value={status}
                onChange={setStatus}
                options={Object.entries(statusLabels).map(
                    ([value, label]) => ({ value, label })
                )}
            />

            {/* type="date" gives the browser's own calendar picker.
                Its value is always a string like "2026-10-18". */}
            <TextField 
                id="applicationDate"
                error={fieldErrors.applicationDate}
                label="Application Date"
                value={applicationDate}
                onChange={setApplicationDate}
                type="date"
            />

            {/* type="number" shows the number keypad on phones. */}
            <TextField 
                id="salary"
                error={fieldErrors.salary}
                label="Salary (optional)"
                value={salary}
                onChange={setSalary}
                placeholder="e.g. 1200000"
                type="number"
            />

            <TextField 
                id="jobUrl"
                error={fieldErrors.jobUrl}
                label="Job URL (optional)"
                value={jobUrl}
                onChange={setJobUrl}
                placeholder="e.g. https://company.com/jobs/123"
                type="url"
            />

            {/* Notes can be a paragraph, so a textarea instead of an input. */}
            <TextAreaField 
                id="notes"
                error={fieldErrors.notes}
                label="Notes (optional)"
                value={notes}
                onChange={setNotes}
                placeholder="Additional information about the application..."
                rows={4}
            />

            {/* role="alert" makes screen readers read this out when it appears. */}
            {formError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {formError}
                </p>
            )}

            {/* Footer. Cancel MUST say type="button": inside a <form> a button
                defaults to type="submit", so it would save instead of closing. */}
            <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
                <button
                    type="button"
                    onClick={onCancel}
                    className="h-11 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-11 rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-600"
                >
                    {isSubmitting ? "Saving..." : "Save Application"}
                </button>
            </div>
        </form>
    )
}