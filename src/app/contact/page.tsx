import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PublicPageShell } from "@/components/public-page-shell";
import { CONTACT_EMAIL, OPERATOR_LOCATION, OPERATOR_NAME } from "@/lib/site";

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
                    AssetLane is run by {OPERATOR_NAME}, an independent developer based in{" "}
                    {OPERATOR_LOCATION}. Email me to book a demo, discuss a pilot or get help
                    with your workspace.
                </p>
            </section>

            <section className="space-y-4">
                <p>
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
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
