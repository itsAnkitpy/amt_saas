'use client';

/**
 * Image Gallery Component
 * 
 * Displays asset images with lightbox, primary indicator, and management controls.
 */

import { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Star, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';

export interface GalleryImage {
    id: string;
    fileName: string;
    isPrimary: boolean;
}

interface ImageGalleryProps {
    images: GalleryImage[];
    tenantSlug: string;
    assetId: string;
    editable?: boolean;
    onImageDeleted?: () => void;
    onPrimaryChanged?: () => void;
}

export function ImageGallery({
    images,
    tenantSlug,
    assetId,
    editable = false,
    onImageDeleted,
    onPrimaryChanged
}: ImageGalleryProps) {
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [settingPrimary, setSettingPrimary] = useState<string | null>(null);

    if (images.length === 0) {
        return (
            <div className="text-center py-8 text-zinc-500">
                <p>No images uploaded</p>
            </div>
        );
    }

    const openLightbox = (index: number) => {
        setCurrentIndex(index);
        setLightboxOpen(true);
    };

    const nextImage = () => {
        setCurrentIndex((prev) => (prev + 1) % images.length);
    };

    const prevImage = () => {
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    const handleDelete = async (imageId: string) => {
        if (!confirm('Delete this image?')) return;

        setDeleting(imageId);
        try {
            const response = await fetch(
                `/api/tenants/${tenantSlug}/assets/${assetId}/images/${imageId}`,
                { method: 'DELETE' }
            );

            if (response.ok) {
                onImageDeleted?.();
            }
        } catch (error) {
            console.error('Failed to delete image:', error);
        }
        setDeleting(null);
    };

    const handleSetPrimary = async (imageId: string) => {
        setSettingPrimary(imageId);
        try {
            const response = await fetch(
                `/api/tenants/${tenantSlug}/assets/${assetId}/images/${imageId}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ isPrimary: true })
                }
            );

            if (response.ok) {
                onPrimaryChanged?.();
            }
        } catch (error) {
            console.error('Failed to set primary:', error);
        }
        setSettingPrimary(null);
    };

    return (
        <>
            {/* Image Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {images.map((image, index) => (
                    <div
                        key={image.id}
                        className="relative aspect-square rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800"
                    >
                        <button type="button" className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2" onClick={() => openLightbox(index)} aria-label={`Enlarge ${image.fileName}`}>
                            <Image
                                src={`/api/images/${image.id}/thumb`}
                                alt={image.fileName}
                                fill
                                unoptimized
                                sizes="(max-width: 768px) 50vw, 25vw"
                                className="object-cover"
                                onError={(e) => {
                                    // Show placeholder on error
                                    e.currentTarget.style.display = 'none';
                                    const placeholder = e.currentTarget.parentElement?.querySelector('.placeholder');
                                    if (placeholder) placeholder.classList.remove('hidden');
                                }}
                            />
                            {/* Placeholder for broken images */}
                            <span className="placeholder hidden absolute inset-0 flex items-center justify-center text-zinc-400">
                                <Star className="h-8 w-8" />
                            </span>
                        </button>
                        {/* Primary Badge */}
                        {image.isPrimary && (
                            <div className="pointer-events-none absolute top-2 left-2 bg-zinc-900/80 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                                <Star className="h-3 w-3 fill-current" />
                                Primary
                            </div>
                        )}

                        {editable && (
                            <div className="absolute bottom-2 right-2 flex gap-1">
                                {!image.isPrimary && (
                                    <Button
                                        size="sm"
                                        aria-label="Set as primary image"
                                        variant="secondary"
                                        className="h-8 w-8 p-0"
                                        onClick={(e) => { e.stopPropagation(); handleSetPrimary(image.id); }}
                                        disabled={settingPrimary === image.id}
                                    >
                                        <Star className="h-4 w-4" />
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    aria-label="Delete image"
                                    variant="destructive"
                                    className="h-8 w-8 p-0"
                                    onClick={(e) => { e.stopPropagation(); handleDelete(image.id); }}
                                    disabled={deleting === image.id}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
                <DialogContent aria-describedby={undefined} className="max-h-[95dvh] overflow-y-auto sm:max-w-[94vw]">
                    <DialogTitle className="truncate pr-6">{images[currentIndex]?.fileName}</DialogTitle>
                    {lightboxOpen && images[currentIndex] && (
                        <div className="relative h-[70dvh]">
                            <Image src={`/api/images/${images[currentIndex].id}`} alt={images[currentIndex].fileName} fill unoptimized className="object-contain" />
                        </div>
                    )}
                    {images.length > 1 && (
                        <div className="flex items-center justify-center gap-4 text-sm">
                            <Button variant="outline" size="icon" onClick={prevImage} aria-label="Previous image"><ChevronLeft /></Button>
                            {currentIndex + 1} / {images.length}
                            <Button variant="outline" size="icon" onClick={nextImage} aria-label="Next image"><ChevronRight /></Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
