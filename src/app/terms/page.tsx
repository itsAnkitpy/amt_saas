import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public-page-shell";
import { CONTACT_EMAIL, LEGAL_PAGES_UPDATED, OPERATOR_NAME } from "@/lib/site";

export const metadata: Metadata = {
    title: "Terms of Service | AssetLane",
    description: "The terms for using AssetLane.",
};

const DRAFT_NOTES = [
    "Fill in the business name, address, contact email, and the city whose courts handle disputes.",
    "Have a lawyer check the liability limit and the 'as is' wording for Indian law.",
    "Before charging anyone, add pricing, billing, refund and cancellation terms.",
    "If pilots get a separate written agreement, say here which one wins when they differ.",
];

export default function TermsPage() {
    const contact = CONTACT_EMAIL ? (
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
    ) : (
        <span>[contact email]</span>
    );

    return (
        <PublicPageShell title="Terms of Service" lastUpdated={LEGAL_PAGES_UPDATED} draftNotes={DRAFT_NOTES}>
            <section>
                <p>
                    These terms apply when you or your organisation use AssetLane, which is
                    run by {OPERATOR_NAME}, [address], India. By creating a workspace or
                    accepting an invitation, you agree to them on behalf of yourself and,
                    if you sign up for an organisation, that organisation.
                </p>
            </section>

            <section>
                <h2>Early access</h2>
                <p>
                    AssetLane is in early access and free to use for now. Features may change
                    while we improve it. If we introduce paid plans, we&apos;ll tell workspace
                    admins before anything changes, and nothing will be charged without your
                    agreement.
                </p>
            </section>

            <section>
                <h2>Your account and workspace</h2>
                <ul>
                    <li>Keep your sign-in details safe. You&apos;re responsible for what happens in your account.</li>
                    <li>Workspace admins decide who joins and what each person can do.</li>
                    <li>Give accurate details when you sign up and keep them up to date.</li>
                </ul>
            </section>

            <section>
                <h2>Your data stays yours</h2>
                <p>
                    You own everything you put into AssetLane. You give us permission to store
                    and process it only to run the service for you, as described in our{" "}
                    <Link href="/privacy">Privacy Policy</Link>. You can export your assets at
                    any time.
                </p>
            </section>

            <section>
                <h2>Acceptable use</h2>
                <p>Please don&apos;t:</p>
                <ul className="mt-2">
                    <li>use AssetLane for anything illegal, or to store data you have no right to hold;</li>
                    <li>try to reach another workspace&apos;s data or get around access controls;</li>
                    <li>overload, probe or disrupt the service, or upload malicious files.</li>
                </ul>
                <p className="mt-3">We may suspend a workspace that does these things.</p>
            </section>

            <section>
                <h2>Availability</h2>
                <p>
                    We work to keep AssetLane running and your data safe, but during early
                    access the service is provided &quot;as is&quot;, without a guaranteed
                    uptime. Keep your own export of anything you can&apos;t afford to lose.
                </p>
            </section>

            <section>
                <h2>Liability</h2>
                <p>
                    To the extent the law allows, we aren&apos;t liable for indirect or
                    consequential losses, and our total liability is limited to [amount, for
                    example the fees you paid in the last 12 months].
                </p>
            </section>

            <section>
                <h2>Ending your use</h2>
                <p>
                    You can stop using AssetLane at any time and ask us to delete your
                    workspace. We may end the service with reasonable notice, and will give
                    you time to export your data first.
                </p>
            </section>

            <section>
                <h2>Governing law</h2>
                <p>
                    These terms are governed by the laws of India. Disputes go to the courts
                    of [city].
                </p>
            </section>

            <section>
                <h2>Contact</h2>
                <p>Questions about these terms: {contact}.</p>
            </section>
        </PublicPageShell>
    );
}
