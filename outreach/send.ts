/**
 * Cold outreach sender for AssetLane.
 *
 * Reads outreach/leads.csv, works out which email in the sequence each lead is
 * due for, fills in the template, and sends it over SMTP. Follow-ups go out as
 * replies in the same thread. Everything sent is logged to
 * outreach/state/sent.csv so a lead never gets the same step twice.
 *
 * Safe by default: without SEND=1 it only prints what it WOULD send.
 *
 *   npx tsx outreach/send.ts            # dry run, prints the emails
 *   SEND=1 npx tsx outreach/send.ts     # actually sends (respects daily cap)
 *
 * Settings come from outreach/.env (see outreach/.env.example).
 */

import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const LEADS_FILE = path.join(ROOT, "leads.csv");
const STATE_DIR = path.join(ROOT, "state");
const SENT_FILE = path.join(STATE_DIR, "sent.csv");
const TEMPLATES_DIR = path.join(ROOT, "templates");

// ---------- tiny .env loader (keeps outreach settings out of the app's .env) ----------

function loadEnv(file: string) {
    if (!fs.existsSync(file)) return;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
        if (!m || line.trim().startsWith("#")) continue;
        const value = m[2].replace(/^["']|["']$/g, "");
        if (process.env[m[1]] === undefined) process.env[m[1]] = value;
    }
}
loadEnv(path.join(ROOT, ".env"));

const env = (key: string, fallback?: string) => {
    const v = process.env[key] ?? fallback;
    if (v === undefined) throw new Error(`Missing ${key} in outreach/.env`);
    return v;
};

const LIVE = process.env.SEND === "1";
const DAILY_LIMIT = Number(env("DAILY_LIMIT", "25"));
const MIN_DELAY = Number(env("MIN_DELAY_SECONDS", "90"));
const MAX_DELAY = Number(env("MAX_DELAY_SECONDS", "240"));
const WEEKDAYS_ONLY = env("WEEKDAYS_ONLY", "1") === "1";

// ---------- CSV helpers (handles quoted fields with commas) ----------

type Row = Record<string, string>;

function parseCsv(text: string): Row[] {
    const rows: string[][] = [];
    let field = "";
    let row: string[] = [];
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
            else if (c === '"') quoted = false;
            else field += c;
        } else if (c === '"') quoted = true;
        else if (c === ",") { row.push(field); field = ""; }
        else if (c === "\n" || c === "\r") {
            if (c === "\r" && text[i + 1] === "\n") i++;
            row.push(field); field = "";
            if (row.some((f) => f.trim() !== "")) rows.push(row);
            row = [];
        } else field += c;
    }
    row.push(field);
    if (row.some((f) => f.trim() !== "")) rows.push(row);
    const [header, ...body] = rows;
    if (!header) return [];
    return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

// ---------- sequence + templates ----------

interface Step { file: string; waitDays: number }
interface Sequence { steps: Step[] }

function loadSequence(segment: string): Sequence | null {
    const file = path.join(TEMPLATES_DIR, segment, "sequence.json");
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

function render(segment: string, stepFile: string, lead: Row) {
    const raw = fs.readFileSync(path.join(TEMPLATES_DIR, segment, stepFile), "utf8");
    const vars: Row = {
        ...lead,
        first_name: lead.first_name || "there",
        sender_name: env("SENDER_NAME"),
        sender_title: env("SENDER_TITLE", "Founder, AssetLane"),
        demo_link: env("DEMO_LINK"),
        site_link: env("SITE_LINK", "https://assetlane.app"),
    };
    const filled = raw.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
    const [first, ...rest] = filled.split(/\r?\n/);
    if (!first.startsWith("Subject:")) throw new Error(`${segment}/${stepFile} must start with "Subject:"`);
    return { subject: first.replace("Subject:", "").trim(), body: rest.join("\n").trim() + "\n" };
}

// ---------- state ----------

interface Sent { email: string; step: number; sent_at: string; message_id: string; subject: string }

function loadSent(): Sent[] {
    if (!fs.existsSync(SENT_FILE)) return [];
    return parseCsv(fs.readFileSync(SENT_FILE, "utf8")).map((r) => ({
        email: r.email, step: Number(r.step), sent_at: r.sent_at, message_id: r.message_id, subject: r.subject,
    }));
}

function appendSent(s: Sent) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
    if (!fs.existsSync(SENT_FILE)) fs.writeFileSync(SENT_FILE, "email,step,sent_at,message_id,subject\n");
    fs.appendFileSync(SENT_FILE, [s.email, String(s.step), s.sent_at, s.message_id, s.subject].map(csvCell).join(",") + "\n");
}

// ---------- main ----------

const DAY_MS = 24 * 60 * 60 * 1000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
    const today = new Date();
    if (WEEKDAYS_ONLY && (today.getDay() === 0 || today.getDay() === 6)) {
        console.log("Weekend: nothing sent. Set WEEKDAYS_ONLY=0 to override.");
        return;
    }

    const leads = parseCsv(fs.readFileSync(LEADS_FILE, "utf8"));
    const sent = loadSent();
    const sentToday = sent.filter((s) => s.sent_at.slice(0, 10) === today.toISOString().slice(0, 10)).length;
    let budget = Math.max(0, DAILY_LIMIT - sentToday);

    // Work out what each lead is due for. Follow-ups first: they matter most.
    const due: { lead: Row; step: number; seq: Sequence; prev?: Sent }[] = [];
    for (const lead of leads) {
        if (!lead.email || !lead.email.includes("@")) continue;
        // Only leads you've checked and marked "ready" get email. Anything else
        // (blank, "verify", "replied", ...) is skipped.
        if ((lead.status || "").toLowerCase() !== "ready") continue;
        const seq = loadSequence(lead.segment);
        if (!seq) { console.warn(`No templates for segment "${lead.segment}" (${lead.email})`); continue; }

        const history = sent.filter((s) => s.email.toLowerCase() === lead.email.toLowerCase()).sort((a, b) => a.step - b.step);
        const last = history.at(-1);
        const nextStep = last ? last.step + 1 : 0;
        if (nextStep >= seq.steps.length) continue;
        if (last && Date.now() - new Date(last.sent_at).getTime() < seq.steps[nextStep].waitDays * DAY_MS) continue;
        due.push({ lead, step: nextStep, seq, prev: history[0] });
    }
    due.sort((a, b) => b.step - a.step);

    console.log(`${LIVE ? "LIVE" : "DRY RUN"}: ${due.length} due, ${budget} left in today's cap of ${DAILY_LIMIT}.\n`);
    if (due.length === 0 || budget === 0) return;

    const transport = LIVE
        ? nodemailer.createTransport({
            host: env("SMTP_HOST"),
            port: Number(env("SMTP_PORT", "587")),
            secure: Number(env("SMTP_PORT", "587")) === 465,
            auth: { user: env("SMTP_USER"), pass: env("SMTP_PASS") },
        })
        : null;

    for (const { lead, step, seq, prev } of due) {
        if (budget === 0) break;
        const { subject: freshSubject, body } = render(lead.segment, seq.steps[step].file, lead);
        // Follow-ups reply in the first email's thread so the context stays visible.
        const subject = step > 0 && prev ? `Re: ${prev.subject}` : freshSubject;

        if (!transport) {
            console.log(`--- To: ${lead.email} (${lead.company}) | step ${step + 1}/${seq.steps.length}\nSubject: ${subject}\n\n${body}`);
            budget--;
            continue;
        }

        try {
            const info = await transport.sendMail({
                from: env("FROM"),
                to: lead.email,
                subject,
                text: body,
                ...(step > 0 && prev ? { inReplyTo: prev.message_id, references: [prev.message_id] } : {}),
            });
            appendSent({ email: lead.email, step, sent_at: new Date().toISOString(), message_id: info.messageId, subject });
            console.log(`Sent step ${step + 1} to ${lead.email} (${lead.company})`);
            budget--;
        } catch (err) {
            console.error(`Failed for ${lead.email}:`, (err as Error).message);
        }

        // Human-like gap between sends; mailbox providers flag bursts.
        if (budget > 0) await sleep((MIN_DELAY + Math.random() * (MAX_DELAY - MIN_DELAY)) * 1000);
    }
}

main().catch((e) => { console.error(e); process.exit(1); });
