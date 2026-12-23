/**
 * Asset Documents API
 *
 * GET  - List an asset's PDF documents (any workspace member)
 * POST - Upload one PDF (MANAGER+), optionally linked to a maintenance job
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { checkTenantAccessForApi, requireRole } from '@/lib/auth';
import { logAssetActivity, getUserDisplayName } from '@/lib/activity-log';
import { getStorage } from '@/lib/storage';
import {
    DOCUMENT_CONFIG,
    DOCUMENT_TYPE_LABELS,
    buildAssetDocumentPath,
    cleanDocumentFileName,
    isDocumentType,
    isPdfBuffer,
} from '@/lib/asset-document-rules';

interface RouteParams {
    params: Promise<{
        slug: string;
        id: string;
    }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const { slug, id: assetId } = await params;
        const authResult = await checkTenantAccessForApi(slug);

        if (!authResult.ok) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const { tenant } = authResult;

        const asset = await db.asset.findFirst({
            where: { id: assetId, tenantId: tenant.id },
            select: { id: true },
        });

        if (!asset) {
            return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
        }

        const documents = await db.assetDocument.findMany({
            where: { assetId, tenantId: tenant.id },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                documentType: true,
                fileName: true,
                size: true,
                uploadedByName: true,
                createdAt: true,
                maintenanceJob: {
                    select: { id: true, status: true, dueAt: true, completedAt: true },
                },
            },
        });

        return NextResponse.json({ documents });
    } catch (error) {
        console.error('Error listing documents:', error);
        return NextResponse.json({ error: 'Failed to list documents' }, { status: 500 });
    }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
    try {
        const { slug, id: assetId } = await params;
        const authResult = await checkTenantAccessForApi(slug);

        if (!authResult.ok) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const { tenant, user } = authResult;

        const roleError = requireRole(user, 'MANAGER');
        if (roleError) {
            return NextResponse.json({ error: roleError.error }, { status: roleError.status });
        }

        const asset = await db.asset.findFirst({
            where: { id: assetId, tenantId: tenant.id },
            select: { id: true, archivedAt: true, _count: { select: { documents: true } } },
        });

        if (!asset) {
            return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
        }

        if (asset.archivedAt) {
            return NextResponse.json({ error: 'Archived assets are read-only' }, { status: 400 });
        }

        if (asset._count.documents >= DOCUMENT_CONFIG.maxDocumentsPerAsset) {
            return NextResponse.json(
                { error: `Maximum ${DOCUMENT_CONFIG.maxDocumentsPerAsset} documents per asset` },
                { status: 400 }
            );
        }

        const formData = await request.formData();
        const file = formData.get('file');
        const rawType = formData.get('documentType');
        const rawJobId = formData.get('maintenanceJobId');

        if (!(file instanceof File)) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        if (file.size > DOCUMENT_CONFIG.maxFileSize) {
            const maxMB = DOCUMENT_CONFIG.maxFileSize / (1024 * 1024);
            return NextResponse.json(
                { error: `File too large. Maximum size: ${maxMB} MB` },
                { status: 400 }
            );
        }

        const documentType = isDocumentType(rawType) ? rawType : 'OTHER';

        // A job link must point at a job on this same asset.
        let maintenanceJobId: string | null = null;
        if (typeof rawJobId === 'string' && rawJobId.trim()) {
            const job = await db.maintenanceJob.findFirst({
                where: { id: rawJobId.trim(), assetId },
                select: { id: true },
            });
            if (!job) {
                return NextResponse.json({ error: 'Maintenance job not found' }, { status: 400 });
            }
            maintenanceJobId = job.id;
        }

        const buffer = Buffer.from(await file.arrayBuffer());

        // The browser's declared type is a label the uploader controls; the
        // bytes decide. Only real PDFs are stored, and always served as PDF.
        if (!isPdfBuffer(buffer)) {
            return NextResponse.json({ error: 'Only PDF files can be uploaded' }, { status: 400 });
        }

        const fileName = cleanDocumentFileName(file.name);
        const filePath = buildAssetDocumentPath(
            tenant.id,
            assetId,
            crypto.randomUUID().replace(/-/g, '').slice(0, 16)
        );

        const storage = getStorage();
        await storage.upload(buffer, filePath);

        let document;
        try {
            document = await db.assetDocument.create({
                data: {
                    assetId,
                    tenantId: tenant.id,
                    maintenanceJobId,
                    documentType,
                    fileName,
                    filePath,
                    mimeType: DOCUMENT_CONFIG.mimeType,
                    size: buffer.length,
                    uploadedById: user.id,
                    uploadedByName: getUserDisplayName(user),
                },
                select: { id: true, documentType: true, fileName: true, size: true, createdAt: true },
            });
        } catch (error) {
            // Don't leave an orphaned file behind if the row couldn't be written.
            await storage.delete(filePath).catch(() => undefined);
            throw error;
        }

        // The document is saved at this point; a failed history write must not
        // turn that into an error (a retry would upload a duplicate).
        await logAssetActivity({
            action: 'DOCUMENT_ADDED',
            assetId,
            userId: user.id,
            userName: getUserDisplayName(user),
            tenantId: tenant.id,
            details: {
                fileName,
                documentType: DOCUMENT_TYPE_LABELS[documentType],
                ...(maintenanceJobId ? { maintenanceJobId } : {}),
            },
        }).catch((error) => console.error('Error logging document upload:', error));

        return NextResponse.json({ document }, { status: 201 });
    } catch (error) {
        console.error('Error uploading document:', error);
        return NextResponse.json({ error: 'Failed to upload document' }, { status: 500 });
    }
}
