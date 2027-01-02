"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import QRCode from "react-qr-code";
import { ArrowRight, CalendarDays, Check, ChevronRight, FolderOpen, Settings2, Wrench } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { examples, type Example } from "./industries";
import equipment from "../../public/assetlane-equipment.webp";
import styles from "./home.module.css";

const benefits = [
  [Settings2, "Custom categories and fields", "Track memory on a laptop and magnification on a microscope. You decide what matters for each category."],
  [Wrench, "Maintenance and warranty alerts", "Schedule recurring work and see upcoming service dates and expiring warranties on your dashboard."],
  [FolderOpen, "Documents and history", "Find invoices, service reports and previous assignments in the same record."],
] as const;

function Status({ status }: { status: Example["status"] }) {
  return <span className={styles.status} data-status={status}>{status}</span>;
}

type ShowcaseProps = { signedIn: boolean; destination: string; action: string; children: ReactNode };

export function HomeShowcase({ signedIn, destination, action, children }: ShowcaseProps) {
  const [sample, setSample] = useState<Example | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  function showSample(item: Example, button: HTMLButtonElement | null) {
    opener.current = button;
    setSample(item);
  }

  return (
    <>
      <main>
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.wrap}>
            <div className={styles.intro}>
              <h1 id="hero-heading">Any asset.<br />Any industry.<br /><span>One workspace.</span></h1>
              <p>See where each asset is, who has it and when service is due. Use QR labels and custom fields to track any kind of equipment.</p>
              <div className={styles.actions}>
                <Link className={styles.primary} href={destination}>{action} <ArrowRight size={19} /></Link>
                <Link className={styles.secondary} href="/contact"><CalendarDays size={18} /> Book a demo</Link>
              </div>
              {!signedIn && (
                <div className={styles.terms}>
                  <span><Check size={16} /> Free during early access</span>
                  <span><Check size={16} /> No credit card required</span>
                </div>
              )}
            </div>
            <div className={styles.scene} role="group" aria-label="Select an asset tag to explore a sample record">
              <Image src={equipment} alt="A laptop, microscope and camera" className={styles.equipment} preload unoptimized />
              {examples.slice(0, 3).map(item => (
                <button type="button" key={item.tag} className={styles.tag} aria-haspopup="dialog"
                  aria-label={`View sample record for ${item.name}, ${item.tag}, ${item.status}`} onClick={event => showSample(item, event.currentTarget)}>
                  <QRCode value={item.tag} size={34} aria-hidden="true" />
                  <span><strong>{item.tag}</strong><Status status={item.status} /></span>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section id="solutions" className={`${styles.wrap} ${styles.industries}`} aria-labelledby="sectors-heading">
          <h2 id="sectors-heading">Built for teams across industries</h2>
          <div>
            {examples.map(item => (
              <Link key={item.slug} href={`/solutions/${item.slug}`}>
                <item.icon strokeWidth={1.7} /> {item.industry}
              </Link>
            ))}
          </div>
        </section>
        <section className={`${styles.wrap} ${styles.features}`} id="features" aria-labelledby="features-heading">
          <div>
            <p className={styles.kicker}>Features</p>
            <h2 id="features-heading">One inventory, your own fields.</h2>
            {benefits.map(([Icon, title, text]) => (
              <div className={styles.benefit} key={title}>
                <Icon size={22} strokeWidth={1.75} />
                <div><h3>{title}</h3><p>{text}</p></div>
              </div>
            ))}
          </div>
          <div className={styles.preview}>
            <div className={styles.inventory}>
              <h3>Sample inventory</h3>
              <p>Choose an asset to view its record.</p>
              {examples.map(item => (
                <button key={item.tag} type="button" aria-haspopup="dialog" onClick={event => showSample(item, event.currentTarget)}>
                  <item.icon size={19} />
                  <span>{item.name}<small>{item.tag}</small></span>
                  <Status status={item.status} />
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          </div>
        </section>
        {children}
      </main>
      <Dialog open={!!sample} onOpenChange={open => { if (!open) setSample(null); }}>
        {sample && (
          <DialogContent
            className="max-h-[90dvh] gap-5 overflow-y-auto rounded-2xl p-6 sm:p-8"
            onCloseAutoFocus={event => {
              event.preventDefault();
              opener.current?.focus({ preventScroll: true });
            }}
          >
            <div className="flex items-center gap-2 pr-5 text-sm font-medium text-violet-700 dark:text-violet-300">
              <sample.icon size={18} />{sample.industry} · Sample record
            </div>
            <div>
              <DialogTitle className="text-2xl tracking-tight">{sample.name}</DialogTitle>
              <DialogDescription className="mt-2 leading-relaxed">{sample.summary}</DialogDescription>
            </div>
            <dl className="divide-y border-y text-sm">
              {[
                ["Asset tag", sample.tag], ["Status", <Status key="status" status={sample.status} />],
                ["Location", sample.location], [sample.field, sample.value], ["Document", sample.document],
              ].map(([label, value]) => (
                <div className="flex justify-between gap-3 py-3" key={String(label)}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <Link className={styles.primary} href={`/solutions/${sample.slug}`}>Explore {sample.industry} <ArrowRight size={18} /></Link>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
