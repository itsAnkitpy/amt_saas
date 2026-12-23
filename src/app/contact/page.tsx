import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PublicPageShell } from "@/components/public-page-shell";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
    title: "Contact | AssetLane",
    description: "Book a demo, ask about a pilot, or get help with AssetLane.",
};

function mailto(subject: string) {
    return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

export default function ContactPage() {
    return (
        <PublicPageShell title="Contact us">
            <section>
                <p>
                    Want to see AssetLane with your own equipment, ask about a pilot, or need
                    help with your workspace? Write to us and a real person will reply.
                </p>
            </section>

            {CONTACT_EMAIL ? (
                <section className="space-y-4">
                    <p>
                        Email: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Button asChild>
                            <a href={mailto("AssetLane demo request")}>Book a demo</a>
                        </Button>
                        <Button asChild variant="outline">
                            <a href={mailto("AssetLane support")}>Get help</a>
                        </Button>
                    </div>
                </section>
            ) : (
                <section>
                    <p className="rounded-lg border-2 border-amber-400 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                        [Contact email not set. Add NEXT_PUBLIC_CONTACT_EMAIL to the
                        environment to show it here.]
                    </p>
                </section>
            )}

            <section>
                <h2>Try it yourself</h2>
                <p>
                    You can also <Link href="/sign-up">create a free workspace</Link> and load
                    sample data from the dashboard to explore it.
                </p>
            </section>
        </PublicPageShell>
    );
}
