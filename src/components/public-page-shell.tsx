import Link from "next/link";
import { AssetLaneMark } from "@/components/logo";
import { LEGAL_PAGES_REVIEWED } from "@/lib/site";

interface PublicPageShellProps {
    title: string;
    lastUpdated?: string;
    /** Legal pages show the draft banner and review notes until reviewed. */
    draftNotes?: string[];
    children: React.ReactNode;
}

/** Simple header + footer frame for the public privacy, terms and contact pages. */
export function PublicPageShell({ title, lastUpdated, draftNotes, children }: PublicPageShellProps) {
    const showDraft = Boolean(draftNotes) && !LEGAL_PAGES_REVIEWED;

    return (
        <div className="min-h-screen bg-white dark:bg-zinc-950">
            <header className="border-b border-zinc-100 dark:border-zinc-800">
                <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
                    <Link href="/" className="flex items-center gap-2">
                        <AssetLaneMark className="h-8 w-8" />
                        <span className="text-lg font-bold text-zinc-900 dark:text-white">AssetLane</span>
                    </Link>
                    <nav className="flex gap-5 text-sm text-zinc-600 dark:text-zinc-400">
                        <Link href="/privacy" className="hover:text-violet-600">Privacy</Link>
                        <Link href="/terms" className="hover:text-violet-600">Terms</Link>
                        <Link href="/contact" className="hover:text-violet-600">Contact</Link>
                    </nav>
                </div>
            </header>

            <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
                {showDraft && (
                    <div className="mb-8 rounded-lg border-2 border-amber-400 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                        <p className="font-semibold">Draft, not yet reviewed</p>
                        <p className="mt-1">
                            This page is a working draft and is not legal advice. Items in
                            [brackets] still need to be filled in.
                        </p>
                        {draftNotes && draftNotes.length > 0 && (
                            <ul className="mt-3 list-disc space-y-1 pl-5">
                                {draftNotes.map((note) => (
                                    <li key={note}>{note}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">{title}</h1>
                {lastUpdated && (
                    <p className="mt-2 text-sm text-zinc-500">Last updated: {lastUpdated}</p>
                )}

                <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-zinc-900 dark:[&_h2]:text-white [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:text-violet-600 [&_a]:underline">
                    {children}
                </div>
            </main>

            <footer className="border-t border-zinc-100 py-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
                © {new Date().getFullYear()} AssetLane
            </footer>
        </div>
    );
}
