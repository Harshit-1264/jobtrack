"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import Modal from "@/components/ui/Modal";
import ApplicationForm from "./ApplicationForm";

// The button and the modal it opens live together, because they share isOpen.
// Only this small piece is a Client Component — the page around it stays on
// the server, where it can query Prisma directly.
export default function AddApplicationButton() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="flex h-11 shrink-0 items-center gap-2 rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-600"
            >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Application</span>
                <span className="sm:hidden">Add</span>
            </button>

            <Modal
                open={isOpen}
                onClose={() => setIsOpen(false)}
                title="Add Application"
            >
                <ApplicationForm
                    onCancel={() => setIsOpen(false)}
                    onSuccess={() => setIsOpen(false)}
                />
            </Modal>
        </>
    );
}
