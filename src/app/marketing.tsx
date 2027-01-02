import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { AssetLaneMark } from "@/components/logo";
import styles from "./home.module.css";

export function Questions({ questions }: { questions: readonly (readonly [string, string])[] }) {
  return (
    <section className={`${styles.wrap} ${styles.faq}`} id="faq" aria-labelledby="faq-heading">
      <div>
        <h2 id="faq-heading">Common questions</h2>
        <Link href="/contact" className={styles.textLink}>Get in touch <ArrowRight size={17} /></Link>
      </div>
      <div>
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}<Plus size={20} /></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function MarketingFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className={`${styles.wrap} ${styles.footer}`}>
      <Link href="/" className={styles.logo}><AssetLaneMark className="size-8" />AssetLane</Link>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
        <Link href="/contact">Contact</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        {!signedIn && <Link href="/sign-in">Sign in</Link>}
      </nav>
      <span>© {new Date().getFullYear()} AssetLane</span>
    </footer>
  );
}
