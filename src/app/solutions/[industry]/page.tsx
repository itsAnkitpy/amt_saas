import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { ArrowDown, ArrowDownRight, ArrowRight, Check, FileText, ScanLine, UsersRound, Wrench } from "lucide-react";
import { AssetQRCode } from "@/components/asset-qr-code";
import { examples } from "../../industries";
import { MarketingHeader } from "../../marketing-header";
import { MarketingFooter, Questions } from "../../marketing";
import { solutions } from "../content";
import { SampleRecord } from "./sample-record";
import home from "../../home.module.css";
import styles from "./solution.module.css";

type Props = { params: Promise<{ industry: string }> };

function getSolution(industry: string) {
  const asset = examples.find(item => item.slug === industry);
  if (!asset) notFound();
  return { asset, content: solutions[asset.slug], image: `/solutions/${asset.slug}.webp` };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { industry } = await params;
  const { asset, content, image } = getSolution(industry);
  const title = `${content.title} | AssetLane`;
  const url = `/solutions/${industry}`;
  const images = [{ url: image, alt: asset.name, width: 1536, height: 1024 }];
  return {
    title, description: content.description, alternates: { canonical: url },
    openGraph: { title, description: content.description, url, images, siteName: "AssetLane", type: "website" },
    twitter: { card: "summary_large_image", title, description: content.description, images },
  };
}

export default async function SolutionPage({ params }: Props) {
  const { industry } = await params;
  const { asset, content, image } = getSolution(industry);
  const { userId } = await auth();
  // Keep QR previews on the site being viewed. Only encode known public hosts or local development.
  const host = (await headers()).get("host") ?? "";
  const origin = /^localhost(:\d+)?$/.test(host) ? `http://${host}`
    : host === "staging.assetlanehq.com" ? "https://staging.assetlanehq.com"
    : "https://assetlanehq.com";
  const exampleUrl = `${origin}/solutions/${industry}#how-it-works`;
  const handovers = ["education", "it", "media"].includes(industry);
  const icons = [ScanLine, handovers ? UsersRound : Wrench, FileText];

  return (
    <div className={home.home}>
      <MarketingHeader signedIn={!!userId} />
      <main>
        <section className={home.hero} aria-labelledby="hero-heading">
          <div className={`${home.wrap} ${styles.hero}`}>
            <div className={styles.intro}>
              <div className={styles.sector}><asset.icon size={18} />{asset.industry}</div>
              <h1 id="hero-heading">{content.heading[0]} <span>{content.heading[1]}</span></h1>
              <p>{content.description}</p>
              <div className={home.actions}>
                <Link href="/contact" className={home.primary}>Book a demo <ArrowRight size={18} /></Link>
                <a href="#how-it-works" className={home.secondary}>See an example <ArrowDown size={17} /></a>
              </div>
              {!userId && <div className={home.terms}>
                <span><Check size={16} /> Free during early access</span>
                <span><Check size={16} /> No credit card required</span>
              </div>}
            </div>
            <div className={styles.scene} data-industry={industry}>
              <Image src={image} alt={asset.name} width={1536} height={1024} preload unoptimized />
              <a className={styles.label} href="#how-it-works" aria-label={`Explore the sample record for ${asset.name}`}>
                <AssetQRCode assetId={exampleUrl} size={74} />
                <div>
                  <strong>{asset.name}</strong>
                  <div className={styles.meta}>
                    <span>{asset.tag}</span>
                    <span className={home.status} data-status={asset.status}>{asset.status}</span>
                  </div>
                  <small>Scan or tap to preview <ArrowDownRight size={14} /></small>
                </div>
              </a>
            </div>
          </div>
        </section>

        <section id="features" aria-label={`${asset.industry} features`} className={`${home.wrap} ${styles.benefits}`}>
          {content.features.map(([title, text], index) => {
            const Icon = icons[index];
            return (
              <div key={title}>
                <Icon size={27} strokeWidth={1.7} />
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            );
          })}
        </section>

        <section id="how-it-works" className={home.steps} aria-labelledby="example-heading">
          <div className={`${home.wrap} ${styles.example}`}>
            <div>
              <p className={home.kicker}>How it works</p>
              <h2 id="example-heading">{content.scenario}</h2>
              <p className={styles.story}>{content.story}</p>
              <Link className={home.textLink} href={userId ? "/dashboard" : "/sign-up"}>
                {userId ? "Open dashboard" : "Get started free"} <ArrowRight size={17} />
              </Link>
            </div>
            <SampleRecord key={industry} slug={asset.slug} service={content.service} interval={content.interval} note={content.note} />
          </div>
        </section>

        <Questions questions={content.questions} />
        <section className={home.closing} aria-labelledby="start-heading">
          <div className={home.wrap}>
            <h2 id="start-heading">See how it fits your team.</h2>
            <p>Request a walkthrough using examples from your industry.</p>
            <Link className={home.primary} href="/contact">Book a demo <ArrowRight size={18} /></Link>
          </div>
        </section>
      </main>
      <MarketingFooter signedIn={!!userId} />
    </div>
  );
}
