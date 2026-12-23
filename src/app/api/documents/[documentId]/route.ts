/**
 * Document Serving API
 *
 * GET - Stream a PDF after checking the caller belongs to its workspace.
 * Mirrors /api/images/[imageId]: the file is never redirected to storage, so
 * access ends the moment someone leaves the workspace.
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getStorage } from '@/lib/storage';

interface RouteParams {
    params: Promise<{
        documentId: string;
    }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const { documentId } = await params;

        const user = await getCurrentUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const document = await db.assetDocument.findUnique({
            where: { id: documentId },
            // Authorize against the owning asset's tenant, not only the copy on the row.
            select: { filePath: true, fileName: true, asset: { select: { tenantId: true } } },
        });

        if (!document) {
            return NextResponse.json({ error: 'Document not found' }, { status: 404 });
        }

        if (!user.isSuperAdmin && user.tenantId !== document.asset.tenantId) {
            return NextResponse.json({ error: 'Access denied' }, { status: 403 });
        }

        const buffer = await getStorage().getBuffer(document.filePath);
        if (!buffer) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        const download = request.nextUrl.searchParams.get('download') === '1';
        // fileName was cleaned at upload (no quotes or control characters);
        // filename* carries the exact UTF-8 name for browsers that read it.
        const asciiName = document.fileName.replace(/[^\x20-\x7e]/g, '_');
        const disposition = `${download ? 'attachment' : 'inline'}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(document.fileName)}`;

        return new NextResponse(new Uint8Array(buffer), {
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Length': buffer.length.toString(),
                'Content-Disposition': disposition,
                'X-Content-Type-Options': 'nosniff',
                'Cache-Control': 'private, no-cache',
            },
        });
    } catch (error) {
        console.error('Error serving document:', error);
        return NextResponse.json({ error: 'Failed to serve document' }, { status: 500 });
    }
}
