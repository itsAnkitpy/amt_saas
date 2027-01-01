'use client';

/**
 * Asset documents: PDFs such as calibration certificates, service reports,
 * invoices and manuals, attached to one asset. Files are private and are
 * opened through /api/documents/[documentId] behind the workspace check.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCalendarDate, formatEventDate } from '@/lib/dates';
import { toast } from 'sonner';
import { FileTextIcon, Loader2Icon, Trash2Icon, UploadIcon, PlusIcon, FolderOpenIcon, ArrowUpRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
    ASSET_DOCUMENTS_CHANGED_EVENT,
    DOCUMENT_CONFIG,
    DOCUMENT_TYPES,
    DOCUMENT_TYPE_LABELS,
    formatFileSize,
    isDocumentType,
    type DocumentType,
} from '@/lib/asset-document-rules';

interface AssetDocumentRow {
    id: string;
    documentType: string;
    fileName: string;
    size: number;
    uploadedByName: string;
    createdAt: string;
    maintenanceJob: {
        id: string;
        status: string;
        dueAt: string;
        completedAt: string | null;
    } | null;
}

export const SELECT_CLASS =
    'h-9 w-full rounded-md border bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 dark:bg-zinc-950';

/** Check a file in the browser before sending it, so the user gets a quick, clear error. */
export function validateDocumentFile(file: File): string | null {
    const looksLikePdf =
        file.type === DOCUMENT_CONFIG.mimeType || file.name.toLowerCase().endsWith('.pdf');
    if (!looksLikePdf) {
        return 'Only PDF files can be uploaded';
    }
    if (file.size > DOCUMENT_CONFIG.maxFileSize) {
        return `File too large. Maximum size: ${formatFileSize(DOCUMENT_CONFIG.maxFileSize)}`;
    }
    return null;
}

/** Upload one PDF to an asset. Used by the Documents section and the maintenance dialog. */
export async function uploadAssetDocument(params: {
    tenantSlug: string;
    assetId: string;
    file: File;
    documentType: DocumentType;
    maintenanceJobId?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
    const clientError = validateDocumentFile(params.file);
    if (clientError) {
        return { ok: false, error: clientError };
    }

    const body = new FormData();
    body.set('file', params.file);
    body.set('documentType', params.documentType);
    if (params.maintenanceJobId) {
        body.set('maintenanceJobId', params.maintenanceJobId);
    }

    try {
        const response = await fetch(
            `/api/tenants/${params.tenantSlug}/assets/${params.assetId}/documents`,
            { method: 'POST', body }
        );
        if (!response.ok) {
            const data = await response.json().catch(() => null);
            return { ok: false, error: data?.error ?? 'Failed to upload document' };
        }
    } catch {
        return { ok: false, error: 'Failed to upload document' };
    }

    window.dispatchEvent(
        new CustomEvent(ASSET_DOCUMENTS_CHANGED_EVENT, { detail: { assetId: params.assetId } })
    );
    return { ok: true };
}

function documentTypeLabel(value: string) {
    return isDocumentType(value) ? DOCUMENT_TYPE_LABELS[value] : value;
}

interface AssetDocumentsSectionProps {
    tenantSlug: string;
    assetId: string;
    canManage: boolean;
}

export function AssetDocumentsSection({ tenantSlug, assetId, canManage }: AssetDocumentsSectionProps) {
    const [documents, setDocuments] = useState<AssetDocumentRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [documentType, setDocumentType] = useState<DocumentType>('CALIBRATION_CERTIFICATE');
    const [adding, setAdding] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [pendingDelete, setPendingDelete] = useState<AssetDocumentRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    // Only the newest list request may update the list, so a slow older
    // response can't bring back a document that was just deleted.
    const latestRequestRef = useRef(0);

    const fetchDocuments = useCallback(async () => {
        const requestId = ++latestRequestRef.current;
        try {
            const response = await fetch(`/api/tenants/${tenantSlug}/assets/${assetId}/documents`);
            if (requestId !== latestRequestRef.current) return;
            if (!response.ok) {
                setLoadFailed(true);
                return;
            }
            const data = await response.json();
            if (requestId !== latestRequestRef.current) return;
            setDocuments(data.documents);
            setLoadFailed(false);
        } catch {
            if (requestId === latestRequestRef.current) setLoadFailed(true);
        } finally {
            if (requestId === latestRequestRef.current) setLoading(false);
        }
    }, [tenantSlug, assetId]);

    useEffect(() => {
        fetchDocuments();

        const onChanged = (event: Event) => {
            const detail = (event as CustomEvent<{ assetId?: string }>).detail;
            if (!detail?.assetId || detail.assetId === assetId) {
                fetchDocuments();
            }
        };
        window.addEventListener(ASSET_DOCUMENTS_CHANGED_EVENT, onChanged);
        return () => window.removeEventListener(ASSET_DOCUMENTS_CHANGED_EVENT, onChanged);
    }, [assetId, fetchDocuments]);

    const handleUpload = async () => {
        if (!file) {
            toast.error('Choose a PDF first');
            return;
        }
        setUploading(true);
        const result = await uploadAssetDocument({ tenantSlug, assetId, file, documentType });
        setUploading(false);

        if (!result.ok) {
            toast.error(result.error);
            return;
        }
        toast.success('Document uploaded');
        setFile(null);
        setAdding(false);
    };

    const handleDelete = async () => {
        if (!pendingDelete) return;
        setDeleting(true);
        try {
            const response = await fetch(
                `/api/tenants/${tenantSlug}/assets/${assetId}/documents/${pendingDelete.id}`,
                { method: 'DELETE' }
            );
            if (!response.ok) {
                const data = await response.json().catch(() => null);
                toast.error(data?.error ?? 'Failed to delete document');
                return;
            }
            toast.success('Document deleted');
            setPendingDelete(null);
            await fetchDocuments();
        } finally {
            setDeleting(false);
        }
    };

    return (
        <section className="min-w-0 rounded-xl border bg-card shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
                <h2 className="flex items-center gap-2 font-semibold tracking-tight">
                    <FolderOpenIcon className="size-4 text-muted-foreground" /> Documents
                    {!loading && !loadFailed && <span className="text-sm font-normal text-muted-foreground">({documents.length})</span>}
                </h2>
                {canManage && (
                    <Dialog open={adding} onOpenChange={open => {
                        if (uploading) return;
                        setFile(null);
                        setAdding(open);
                    }}>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm"><PlusIcon /> Add document</Button>
                        </DialogTrigger>
                        <DialogContent className="max-h-[90dvh] overflow-y-auto">
                            <DialogTitle>Add document</DialogTitle>
                            <DialogDescription>PDF only, up to {formatFileSize(DOCUMENT_CONFIG.maxFileSize)}.</DialogDescription>
                            <div className="min-w-0 space-y-2">
                                <Label htmlFor={`document-file-${assetId}`}>PDF file</Label>
                                <input
                                    id={`document-file-${assetId}`}
                                    type="file"
                                    accept="application/pdf,.pdf"
                                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                                    className="block w-full min-w-0 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-zinc-100 file:px-3 file:py-2 file:text-sm dark:file:bg-zinc-800"
                                />
                            </div>
                            <div className="min-w-0 space-y-2">
                                <Label htmlFor={`document-type-${assetId}`}>Type</Label>
                                <select
                                    id={`document-type-${assetId}`}
                                    value={documentType}
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        if (isDocumentType(value)) setDocumentType(value);
                                    }}
                                    className={SELECT_CLASS}
                                >
                                    {DOCUMENT_TYPES.map((type) => (
                                        <option key={type} value={type}>
                                            {DOCUMENT_TYPE_LABELS[type]}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <Button type="button" onClick={handleUpload} disabled={uploading || !file}>
                                {uploading ? (
                                    <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <UploadIcon className="mr-2 h-4 w-4" />
                                )}
                                Upload
                            </Button>
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            {loading ? (
                <Loader2Icon className="mx-auto my-6 size-5 animate-spin text-muted-foreground" aria-label="Loading documents" />
            ) : loadFailed ? (
                <p className="px-5 pb-5 text-sm text-muted-foreground">Documents couldn&apos;t be loaded. <button className="underline" onClick={fetchDocuments}>Try again</button></p>
            ) : documents.length === 0 ? (
                <p className="px-5 pb-5 text-sm text-muted-foreground">No documents attached.</p>
            ) : (
                <ul className="divide-y border-t">
                    {documents.map(doc => (
                        <li key={doc.id} className="flex items-center gap-2 px-4 py-3 sm:px-5">
                            <a
                                href={`/api/documents/${doc.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group flex min-w-0 flex-1 items-center gap-3 rounded-md focus-visible:ring-2"
                            >
                                <span className="rounded-lg bg-red-50 p-2 text-red-600 dark:bg-red-950/50 dark:text-red-300"><FileTextIcon className="size-4" /></span>
                                <div className="min-w-0">
                                    <p className="flex items-center gap-1 text-sm font-medium group-hover:text-violet-600 dark:group-hover:text-violet-300">
                                        {documentTypeLabel(doc.documentType)}
                                        <ArrowUpRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
                                        <span className="sr-only">Opens in a new tab</span>
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">{doc.fileName} · {formatFileSize(doc.size)}</p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Uploaded by {doc.uploadedByName} on {formatEventDate(doc.createdAt)}
                                        {doc.maintenanceJob && <> · Service due {formatCalendarDate(doc.maintenanceJob.dueAt)}</>}
                                    </p>
                                </div>
                            </a>
                            {canManage && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-muted-foreground hover:text-destructive"
                                    onClick={() => setPendingDelete(doc)}
                                    aria-label={`Delete ${doc.fileName}`}
                                >
                                    <Trash2Icon />
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <AlertDialog
                open={!!pendingDelete}
                onOpenChange={(open) => !deleting && !open && setPendingDelete(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete this document?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {pendingDelete?.fileName} will be removed from this asset for
                            everyone. The asset&apos;s history keeps a note that it was removed.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                handleDelete();
                            }}
                            disabled={deleting}
                        >
                            {deleting ? 'Deleting...' : 'Delete'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}
