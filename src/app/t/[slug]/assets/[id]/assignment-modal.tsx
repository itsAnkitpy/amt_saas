"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { UserPlusIcon, Loader2Icon } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { assignAsset } from "../actions";

interface User {
    id: string;
    firstName: string;
    lastName: string | null;
    email: string;
}

interface AssignmentModalProps {
    assetId: string;
    tenantSlug: string;
    users: User[];
}

export function AssignmentModal({
    assetId,
    tenantSlug,
    users,
}: AssignmentModalProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState<string>("");
    const [notes, setNotes] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleAssign = async () => {
        if (!selectedUserId) return;

        setIsSubmitting(true);
        setError(null);

        const result = await assignAsset(
            tenantSlug,
            assetId,
            selectedUserId,
            notes || undefined
        );

        if (result?.error) {
            setError(result.error);
            setIsSubmitting(false);
            return;
        }

        setIsOpen(false);
        setSelectedUserId("");
        setNotes("");
        setIsSubmitting(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={open => {
            if (isSubmitting) return;
            setError(null);
            setIsOpen(open);
        }}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm"><UserPlusIcon /> Assign</Button>
            </DialogTrigger>
            <DialogContent aria-describedby={undefined} className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
                <DialogTitle>Assign asset</DialogTitle>
                <div className="min-w-0 space-y-4">
                    {error && (
                        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                            {error}
                        </div>
                    )}
                    <div className="min-w-0 space-y-2">
                        <Label htmlFor="assignee">Assign to</Label>
                        <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                            <SelectTrigger id="assignee" className="min-h-9 w-full whitespace-normal text-left [overflow-wrap:anywhere] data-[size=default]:h-auto">
                                <SelectValue placeholder="Choose a user" />
                            </SelectTrigger>
                            <SelectContent position="popper" className="w-[var(--radix-select-trigger-width)] [overflow-wrap:anywhere]">
                                {users.map((user) => (
                                    <SelectItem key={user.id} value={user.id}>
                                        {user.firstName} {user.lastName} ({user.email})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="min-w-0 space-y-2">
                        <Label htmlFor="assignment-notes">Notes (optional)</Label>
                        <textarea
                            id="assignment-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                            rows={2}
                            placeholder="Add notes about this assignment..."
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={() => {
                            setError(null);
                            setIsOpen(false);
                        }}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleAssign}
                        disabled={!selectedUserId || isSubmitting}
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                                Assigning...
                            </>
                        ) : (
                            "Assign"
                        )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
