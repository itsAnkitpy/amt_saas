import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ArrowRight, FileSpreadsheet, ScanLine, UsersRound } from "lucide-react";
import { MarketingHeader } from "./marketing-header";
import { MarketingFooter, Questions } from "./marketing";
import { HomeShowcase } from "./home-showcase";
import styles from "./home.module.css";

const steps = [
  [FileSpreadsheet, "Bring in your inventory", "Import a CSV from your spreadsheet or add items one by one. Choose a category and the fields you want to track."],
  [ScanLine, "Label each asset", "Print a QR label from the asset record. Scan it with your phone in AssetLane to open the record wherever you work."],
  [UsersRound, "Keep it up to date", "Invite your team to log handovers, schedule maintenance and attach service reports as work happens."],
] as const;

const questions = [
  ["What kinds of assets can I track?", "Anything you give an asset record to, from laptops and furniture to tools, cameras and lab instruments. Create your own categories and give each one different fields."],
  ["Can I import my existing spreadsheet?", "Yes. Download the CSV template, fill it with your inventory and upload it. You can review any rows that need changes before importing."],
  ["Do I need a scanner or a mobile app?", "No. Open the scanner in AssetLane on your phone and allow camera access. You can also use a USB barcode scanner or type an asset tag or serial number."],
  ["Who can access our records?", "Each team has its own workspace. Invite people by email and choose an Admin, Manager or User role to control what each person can view and manage."],
  ["How much does AssetLane cost?", "AssetLane is free during early access. You don’t need a credit card, and we’ll give you advance notice before introducing paid plans."],
] as const;

export default async function Home() {
  const { userId } = await auth();
  const destination = userId ? "/dashboard" : "/sign-up";
  const action = userId ? "Open dashboard" : "Get started free";

  return (
    <div className={styles.home}>
      <MarketingHeader signedIn={!!userId} />
      <HomeShowcase signedIn={!!userId} destination={destination} action={action}>
        <section className={styles.steps} id="how-it-works" aria-labelledby="steps-heading">
          <div className={styles.wrap}>
            <p className={styles.kicker}>How it works</p>
            <h2 id="steps-heading">From spreadsheet to first scan.</h2>
            <ol className="grid gap-10 md:grid-cols-3 md:gap-12">
              {steps.map(([Icon, title, description], index) => (
                <li key={title}>
                  <div className={styles.stepNumber}>
                    <Icon size={26} strokeWidth={1.7} /> 0{index + 1}
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <Questions questions={questions} />
        <section className={styles.closing} aria-labelledby="start-heading">
          <div className={styles.wrap}>
            <h2 id="start-heading">Start with your first asset.</h2>
            <p>{userId ? "Pick up where you left off in your workspace." : "Try the sample inventory or bring your own."}</p>
            <Link className={styles.primary} href={destination}>{action} <ArrowRight size={18} /></Link>
          </div>
        </section>
      </HomeShowcase>
      <MarketingFooter signedIn={!!userId} />
    </div>
  );
}
