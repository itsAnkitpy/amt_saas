'use client';

import { useState, useEffect, useCallback } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
    HistoryIcon,
    PlusCircleIcon,
    PencilIcon,
    UserPlusIcon,
    UserMinusIcon,
    RefreshCwIcon,
    ArchiveIcon,
    RotateCcwIcon,
    ImagePlusIcon,
    ImageMinusIcon,
    FilePlusIcon,
    FileMinusIcon,
    Loader2Icon,
    AlertCircleIcon,
    CalendarClockIcon,
    PlayCircleIcon,
    CircleCheckBigIcon,
    BanIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatActivityDetails, getActivityActionLabel } from '@/lib/activity-format';

interface Activity {
    id: string;
    action: string;
    details: Record<string, unknown> | null;
    createdAt: string;
}

interface ActivityTimelineProps {
    assetId: string;
    tenantSlug: string;
}

const actionConfig: Record<string, { icon: typeof PlusCircleIcon; color: string }> = {
    CREATED: { icon: PlusCircleIcon, color: 'text-green-600' },
    UPDATED: { icon: PencilIcon, color: 'text-blue-600' },
    ASSIGNED: { icon: UserPlusIcon, color: 'text-violet-600' },
    UNASSIGNED: { icon: UserMinusIcon, color: 'text-orange-600' },
    STATUS_CHANGED: { icon: RefreshCwIcon, color: 'text-yellow-600' },
    DELETED: { icon: ArchiveIcon, color: 'text-orange-600' },
    RESTORED: { icon: RotateCcwIcon, color: 'text-green-600' },
    IMAGE_ADDED: { icon: ImagePlusIcon, color: 'text-blue-500' },
    IMAGE_REMOVED: { icon: ImageMinusIcon, color: 'text-zinc-500' },
    DOCUMENT_ADDED: { icon: FilePlusIcon, color: 'text-blue-500' },
    DOCUMENT_REMOVED: { icon: FileMinusIcon, color: 'text-zinc-500' },
    MAINTENANCE_SCHEDULED: { icon: CalendarClockIcon, color: 'text-violet-600' },
    MAINTENANCE_UPDATED: { icon: PencilIcon, color: 'text-blue-600' },
    MAINTENANCE_DISABLED: { icon: BanIcon, color: 'text-zinc-500' },
    MAINTENANCE_STARTED: { icon: PlayCircleIcon, color: 'text-amber-600' },
    MAINTENANCE_COMPLETED: { icon: CircleCheckBigIcon, color: 'text-green-600' },
    MAINTENANCE_CANCELLED: { icon: BanIcon, color: 'text-red-600' },
};

export function ActivityTimeline({ assetId, tenantSlug }: ActivityTimelineProps) {
    const [activities, setActivities] = useState<Activity[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);

    const fetchActivities = useCallback(async (pageNum: number) => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(
                `/api/tenants/${tenantSlug}/assets/${assetId}/activity?page=${pageNum}`
            );

            if (!res.ok) {
                throw new Error('Failed to load activities');
            }

            const data = await res.json();

            if (pageNum === 1) {
                setActivities(data.activities);
            } else {
                setActivities(prev => [...prev, ...data.activities]);
            }
            setHasMore(pageNum < data.totalPages);
        } catch (err) {
            console.error('Failed to fetch activities:', err);
            setError('Failed to load activity history');
        } finally {
            setIsLoading(false);
        }
    }, [assetId, tenantSlug]);

    useEffect(() => {
        fetchActivities(1);
    }, [fetchActivities]);

    const loadMore = () => {
        const nextPage = page + 1;
        setPage(nextPage);
        fetchActivities(nextPage);
    };

    if (isLoading && activities.length === 0) {
        return (
            <div className="flex items-center justify-center py-8">
                <Loader2Icon className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (error && activities.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <AlertCircleIcon className="h-6 w-6 text-red-500 mb-2" />
                <p className="text-sm text-muted-foreground">{error}</p>
                <Button variant="ghost" size="sm" onClick={() => fetchActivities(1)} className="mt-2">
                    Try again
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <h2 className="flex items-center gap-2 font-semibold tracking-tight">
                <HistoryIcon className="size-4 text-muted-foreground" /> Activity
            </h2>

            <div className="space-y-3">
                {activities.map((activity) => {
                    const config = actionConfig[activity.action] || actionConfig.UPDATED;
                    const Icon = config.icon;
                    const details = activity.details;

                    return (
                        <div key={activity.id} className="flex items-start gap-3">
                            <div className={`mt-0.5 ${config.color}`}>
                                <Icon className="size-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm">
                                    <span className="font-medium">{getActivityActionLabel(activity.action, 'title')}</span>
                                    {' '}
                                    <span className="text-muted-foreground">{formatActivityDetails(activity.action, details)}</span>
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    {details?.performedBy as string || 'System'} · {' '}
                                    {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {hasMore && (
                <Button variant="ghost" size="sm" onClick={loadMore} disabled={isLoading}>
                    {isLoading ? 'Loading...' : 'Load more'}
                </Button>
            )}

            {activities.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                    No activity recorded yet
                </p>
            )}
        </div>
    );
}
