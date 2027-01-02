"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown, Menu } from "lucide-react";
import { AssetLaneMark } from "@/components/logo";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { examples } from "./industries";
import styles from "./home.module.css";

const links = [["Features", "#features"], ["How it works", "#how-it-works"], ["FAQ", "#faq"]];

function SolutionLinks() {
  return examples.map(({ slug, industry, icon: Icon }) => (
    <DropdownMenuItem key={slug} className="cursor-pointer py-2.5" asChild>
      <Link href={`/solutions/${slug}`}><Icon />{industry}</Link>
    </DropdownMenuItem>
  ));
}

export function MarketingHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className={styles.header}>
      <div className={styles.wrap}>
        <Link href="/" className={styles.logo} aria-label="AssetLane home">
          <AssetLaneMark className="size-9" />AssetLane
        </Link>
        <nav className={styles.links} aria-label="Main">
          <a href="#features">Features</a>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="flex cursor-pointer items-center gap-1">
              Solutions <ChevronDown size={15} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={14} className="w-56 p-2">
              <SolutionLinks />
            </DropdownMenuContent>
          </DropdownMenu>
          <a href="#how-it-works">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className={styles.account}>
          {!signedIn && <Link href="/sign-in" className={styles.signIn}>Sign in</Link>}
          <Link className={styles.primary} href={signedIn ? "/dashboard" : "/sign-up"}>
            {signedIn ? "Dashboard" : "Get started"} <ArrowRight size={16} />
          </Link>
          <div className={styles.mobileMenu}>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger aria-label="Navigation" className="grid size-10 place-items-center">
                <Menu size={23} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={10} className="w-56 p-2">
                {!signedIn && <DropdownMenuItem className="py-3" asChild><Link href="/sign-in">Sign in</Link></DropdownMenuItem>}
                {links.map(([label, href]) => (
                  <DropdownMenuItem key={href} className="py-3" asChild><a href={href}>{label}</a></DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Solutions</DropdownMenuLabel>
                <SolutionLinks />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
