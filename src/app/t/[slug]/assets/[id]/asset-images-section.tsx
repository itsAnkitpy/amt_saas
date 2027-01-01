'use client';

/**
 * Asset Images Section
 * 
 * Client wrapper for ImageGallery that handles data fetching and refresh.
 */

import { useState, useEffect, useCallback } from 'react';
import { ImageGallery, GalleryImage } from '@/components/image-gallery';
import { ImageUpload } from '@/components/image-upload';
import Image from 'next/image';
import { Box, Camera, Images, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface AssetImagesSectionProps {
    tenantSlug: string;
    assetId: string;
    isAdmin: boolean;
}

export function AssetImagesSection({ tenantSlug, assetId, isAdmin }: AssetImagesSectionProps) {
    const [images, setImages] = useState<GalleryImage[]>([]);
    const [loading, setLoading] = useState(true);

    const [loadFailed, setLoadFailed] = useState(false);
    const fetchImages = useCallback(async () => {
        try {
            const response = await fetch(
                `/api/tenants/${tenantSlug}/assets/${assetId}/images`
            );
            setLoadFailed(!response.ok);
            if (response.ok) {
                const data = await response.json();
                setImages(data.images);
            }
        } catch (error) {
            setLoadFailed(true);
            console.error('Failed to fetch images:', error);
        } finally {
            setLoading(false);
        }
    }, [tenantSlug, assetId]);

    useEffect(() => {
        fetchImages();
    }, [fetchImages]);

    const primary = images.find(image => image.isPrimary) ?? images[0];
    const tile = "relative flex size-20 shrink-0 max-[380px]:size-[4.5rem] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border bg-muted text-muted-foreground sm:size-28";
    if (loading) return <div className={tile}><Loader2 aria-label="Loading images" className="size-5 animate-spin" /></div>;
    if (loadFailed) return <button type="button" onClick={fetchImages} className={`${tile} text-xs`}>Retry images</button>;
    if (!primary && !isAdmin) return <div className={tile}><Box className="size-8" aria-label="No photo" /></div>;

    return (
        <Dialog>
            <DialogTrigger asChild>
                <button type="button" className={`${tile} cursor-pointer text-xs font-medium transition-colors hover:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-500`}>
                    {primary ? (
                        <>
                            <Image src={`/api/images/${primary.id}/thumb`} alt="" unoptimized fill className="object-cover" />
                            <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded bg-black/70 px-1.5 py-1 text-white">
                                <Images className="size-3" /> <span className="sr-only">View images</span>{images.length}
                            </span>
                        </>
                    ) : (
                        <>
                            <Camera className="size-6" strokeWidth={1.6} />
                            Add image
                        </>
                    )}
                </button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
                <DialogTitle>Asset images</DialogTitle>
                <DialogDescription>
                    {primary ? "Select a photo to enlarge it." : "Add a photo to help your team recognise this asset."}
                </DialogDescription>
                {primary && (
                    <ImageGallery
                        images={images}
                        tenantSlug={tenantSlug}
                        assetId={assetId}
                        editable={isAdmin}
                        onImageDeleted={fetchImages}
                        onPrimaryChanged={fetchImages}
                    />
                )}
                {isAdmin && <ImageUpload tenantSlug={tenantSlug} assetId={assetId} onUploadComplete={fetchImages} />}
            </DialogContent>
        </Dialog>
    );
}
