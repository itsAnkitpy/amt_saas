"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import QRCode from "react-qr-code";
import {
  ArrowRight, CalendarDays, Camera, Check, ChevronDown, ChevronRight, Factory,
  FolderOpen, GraduationCap, HeartPulse, Laptop, Menu, Microscope, Settings2, Wrench,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AssetLaneMark } from "@/components/logo";
import equipment from "../../public/assetlane-equipment.webp";
import styles from "./home.module.css";

const examples = [
  {
    industry: "IT & Technology", icon: Laptop, name: "Design laptop", tag: "IT-0042", status: "Assigned",
    location: "Design studio", field: "Memory", value: "32 GB", document: "Warranty card",
    summary: "Keep hardware specifications and warranty documents with each laptop as it changes hands.",
  },
  {
    industry: "Labs & Research", icon: Microscope, name: "Optical microscope", tag: "LAB-018", status: "Available",
    location: "Imaging lab", field: "Magnification", value: "40–1000×", document: "Calibration certificate",
    summary: "Keep calibration certificates and service history with each instrument, even when it moves between labs.",
  },
  {
    industry: "Media & Creative", icon: Camera, name: "Mirrorless camera", tag: "CAM-012", status: "Maintenance",
    location: "Studio A", field: "Sensor size", value: "Full frame", document: "Camera manual",
    summary: "Check which cameras are available for the next shoot and who last took each one out.",
  },
  {
    industry: "Healthcare", icon: HeartPulse, name: "Patient monitor", tag: "MED-032", status: "Available",
    location: "Ward 3", field: "Service interval", value: "6 months", document: "Service report",
    summary: "Find equipment by ward and keep service reports and recurring maintenance together.",
  },
  {
    industry: "Manufacturing", icon: Factory, name: "CNC mill", tag: "MFG-105", status: "Maintenance",
    location: "Workshop B", field: "Spindle speed", value: "8,000 rpm", document: "Maintenance manual",
    summary: "See which machines are being serviced and keep a record of work completed and costs.",
  },
  {
    industry: "Education", icon: GraduationCap, name: "Projector", tag: "EDU-021", status: "Available",
    location: "Lecture hall", field: "Brightness", value: "4,000 lm", document: "Purchase invoice",
    summary: "Organise shared classroom equipment by room and keep the purchase record close at hand.",
  },
] as const;

type Example = typeof examples[number];
const links = [["Features", "#features"], ["Solutions", "#solutions"], ["How it works", "#how-it-works"], ["FAQ", "#faq"]];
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
  const solutions = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  function showSample(item: Example, button: HTMLButtonElement | null) {
    opener.current = button;
    setSample(item);
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.logo} aria-label="AssetLane home">
            <AssetLaneMark className="size-9" />AssetLane
          </Link>
          <nav className={styles.links} aria-label="Main">
            <a href="#features">Features</a>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger ref={solutions} className="flex cursor-pointer items-center gap-1">
                Solutions <ChevronDown size={15} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" sideOffset={14} className="w-56 p-2">
                {examples.map((item) => (
                  <DropdownMenuItem key={item.tag} className="cursor-pointer py-2.5" onSelect={() => showSample(item, solutions.current)}>
                    <item.icon /> {item.industry}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <a href="#how-it-works">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className={styles.account}>
            {!signedIn && <Link href="/sign-in" className={styles.signIn}>Sign in</Link>}
            <Link className={styles.primary} href={destination}>
              {signedIn ? "Dashboard" : "Get started"} <ArrowRight size={16} />
            </Link>
            <div className={styles.mobileMenu}>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger aria-label="Navigation" className="grid size-10 place-items-center">
                  <Menu size={23} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={10} className="w-52 p-2">
                  {links.map(([label, href]) => (
                    <DropdownMenuItem key={href} className="py-3" asChild><a href={href}>{label}</a></DropdownMenuItem>
                  ))}
                  {!signedIn && <DropdownMenuItem className="py-3" asChild><Link href="/sign-in">Sign in</Link></DropdownMenuItem>}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>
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
              <button key={item.tag} type="button" aria-haspopup="dialog" onClick={event => showSample(item, event.currentTarget)}>
                <item.icon strokeWidth={1.7} /> {item.industry}
              </button>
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
            <Link className={styles.primary} href={destination}>{action} <ArrowRight size={18} /></Link>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
