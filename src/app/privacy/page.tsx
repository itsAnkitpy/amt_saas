import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public-page-shell";
import { CONTACT_EMAIL, LEGAL_PAGES_UPDATED, OPERATOR_NAME } from "@/lib/site";

export const metadata: Metadata = {
    title: "Privacy Policy | AssetLane",
    description: "How AssetLane collects, uses and protects your data.",
};

// Things the owner must check before this stops being a draft. Shown on the
// page itself while LEGAL_PAGES_REVIEWED is false.
const DRAFT_NOTES = [
    "Fill in the business name, address and contact email.",
    "Confirm where the database is hosted (provider and region) and name it below.",
    "Check obligations under India's Digital Personal Data Protection Act, 2023, including whether you need a named grievance officer.",
    "Decide how quickly you delete a workspace after a deletion request, and how long backups are kept.",
    "Re-check the service provider list whenever you add a new one (analytics, payments, support chat).",
];

function ContactLine() {
    return CONTACT_EMAIL ? (
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
    ) : (
        <span>[contact email]</span>
    );
}

export default function PrivacyPage() {
    return (
        <PublicPageShell title="Privacy Policy" lastUpdated={LEGAL_PAGES_UPDATED} draftNotes={DRAFT_NOTES}>
            <section>
                <p>
                    AssetLane is run by {OPERATOR_NAME}, [address], India (&quot;we&quot;,
                    &quot;us&quot;). This page explains what we collect when you use AssetLane,
                    why, and the choices you have. If anything here is unclear, write to us
                    at <ContactLine />.
                </p>
            </section>

            <section>
                <h2>What we collect</h2>
                <ul>
                    <li>
                        <strong>Account details:</strong> your name and email address when you
                        sign up or are invited. Sign-in is handled by Clerk, so we never see or
                        store your password.
                    </li>
                    <li>
                        <strong>Workspace data:</strong> what you and your team enter, such as
                        assets, categories, custom fields, locations, prices, assignments,
                        servicing records and photos.
                    </li>
                    <li>
                        <strong>Activity history:</strong> a record of who created, changed,
                        assigned or archived each asset, and when. This is part of the product
                        and is visible to your workspace.
                    </li>
                    <li>
                        <strong>Technical data:</strong> basic request logs (such as IP address,
                        browser and time) kept by our hosting provider to run and secure the
                        service.
                    </li>
                </ul>
            </section>

            <section>
                <h2>How we use it</h2>
                <ul>
                    <li>To run AssetLane for your workspace and keep each workspace&apos;s data separate.</li>
                    <li>To send emails the product needs: invitations, and the alerts and daily summary you can turn off in your notification settings.</li>
                    <li>To answer you when you contact us, and to fix problems.</li>
                    <li>To keep the service secure and prevent misuse.</li>
                </ul>
                <p className="mt-3">
                    We don&apos;t sell your data, and we don&apos;t use your workspace data for
                    advertising.
                </p>
            </section>

            <section>
                <h2>Who else handles your data</h2>
                <p>We use a small number of service providers to run AssetLane:</p>
                <ul className="mt-2">
                    <li><strong>Clerk:</strong> sign-in and account management.</li>
                    <li><strong>Vercel:</strong> hosting, and storage for photos you upload.</li>
                    <li><strong>Resend:</strong> delivering the emails described above.</li>
                    <li><strong>[database provider]:</strong> our database, hosted in [region].</li>
                </ul>
                <p className="mt-3">
                    Some of these providers may process data outside India. We share only
                    what each one needs to do its job.
                </p>
            </section>

            <section>
                <h2>Cookies</h2>
                <p>
                    We use the cookies needed to keep you signed in. Your light or dark theme
                    choice is saved in your browser. We don&apos;t use advertising cookies.
                </p>
            </section>

            <section>
                <h2>How long we keep it</h2>
                <p>
                    We keep your workspace data while your workspace is active. If you ask us
                    to delete your workspace or account, we delete it within [number] days,
                    apart from anything we must keep by law. Backups are cleared within
                    [number] days after that.
                </p>
            </section>

            <section>
                <h2>Your choices</h2>
                <ul>
                    <li>You can export your assets at any time from the asset list.</li>
                    <li>You can ask us for a copy of your data, to correct it, or to delete it.</li>
                    <li>Workspace admins can remove teammates and change what each person can see and do.</li>
                </ul>
                <p className="mt-3">
                    To make a request, email <ContactLine />. [Grievance officer name and
                    contact, if required.]
                </p>
            </section>

            <section>
                <h2>Changes</h2>
                <p>
                    If we change this policy in a way that matters, we&apos;ll update the date
                    above and tell workspace admins by email. See also our{" "}
                    <Link href="/terms">Terms of Service</Link>.
                </p>
            </section>
        </PublicPageShell>
    );
}
