import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public-page-shell";
import { CONTACT_EMAIL, LEGAL_PAGES_UPDATED, OPERATOR_LOCATION, OPERATOR_NAME } from "@/lib/site";

export const metadata: Metadata = {
    title: "Privacy Policy | AssetLane",
    description: "How AssetLane collects, uses and protects your data.",
};

export default function PrivacyPage() {
    return (
        <PublicPageShell title="Privacy Policy" lastUpdated={LEGAL_PAGES_UPDATED}>
            <section>
                <p>
                    AssetLane is run by {OPERATOR_NAME}, an independent developer based in{" "}
                    {OPERATOR_LOCATION}. This page explains what we collect when you use AssetLane,
                    why, and the choices you have.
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
                        servicing records, photos and PDF documents such as calibration certificates.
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
                    <li><strong>Vercel:</strong> hosting and storage for uploaded photos and documents.</li>
                    <li><strong>Resend:</strong> delivering the emails described above.</li>
                </ul>
                <p className="mt-3">
                    We also use a hosted database to store account and workspace records.
                    Some providers may process data outside India. We share only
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
                    We keep workspace records while the workspace is active. You can request
                    deletion of your account or workspace by email. We will confirm the scope
                    and timing of deletion, including any retention in backups or records
                    we need to keep by law.
                </p>
            </section>

            <section>
                <h2>Your choices</h2>
                <ul>
                    <li>You can export your assets at any time from the asset list.</li>
                    <li>You can ask us for a copy of your data, to correct it, or to delete it.</li>
                    <li>Workspace admins choose a role for each teammate they invite.</li>
                </ul>
                <p className="mt-3">
                    For privacy questions, requests or complaints, contact {OPERATOR_NAME} at{" "}
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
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
