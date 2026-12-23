/**
 * Single Asset Document API
 *
 * DELETE - Remove a document (MANAGER+)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { checkTenantAccessForApi, requireRole } from '@/lib/auth';
import { logAssetActivity, getUserDisplayName } from '@/lib/activity-log';
import { getStorage } from '@/lib/storage';
import { DOCUMENT_TYPE_LABELS, isDocumentType } from '@/lib/asset-document-rules';

interface RouteParams {
    params: Promise<{
        slug: string;
        id: string;
        documentId: string;
    }>;
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        const { slug, id: assetId, documentId } = await params;
        const authResult = await checkTenantAccessForApi(slug);

        if (!authResult.ok) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const { tenant, user } = authResult;

        const roleError = requireRole(user, 'MANAGER');
        if (roleError) {
            return NextResponse.json({ error: roleError.error }, { status: roleError.status });
        }

        const document = await db.assetDocument.findFirst({
            where: { id: documentId, assetId, tenantId: tenant.id },
            include: { asset: { select: { archivedAt: true } } },
        });

        if (!document) {
            return NextResponse.json({ error: 'Document not found' }, { status: 404 });
        }

        if (document.asset.archivedAt) {
            return NextResponse.json({ error: 'Archived assets are read-only' }, { status: 400 });
        }

        // Row first, then the file: a failed file delete leaves an unreachable
        // private file rather than a row pointing at nothing.
        await db.assetDocument.delete({ where: { id: document.id } });
        await getStorage().delete(document.filePath).catch((error) => {
            console.error('Error deleting document file:', error);
        });

        await logAssetActivity({
            action: 'DOCUMENT_REMOVED',
            assetId,
            userId: user.id,
            userName: getUserDisplayName(user),
            tenantId: tenant.id,
            details: {
                fileName: document.fileName,
                documentType: isDocumentType(document.documentType)
                    ? DOCUMENT_TYPE_LABELS[document.documentType]
                    : document.documentType,
            },
        }).catch((error) => console.error('Error logging document removal:', error));

        return NextResponse.json({ message: 'Document deleted' });
    } catch (error) {
        console.error('Error deleting document:', error);
        return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 });
    }
}
