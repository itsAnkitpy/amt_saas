# Cold outreach kit

A small tool that sends short, personal-looking emails to potential customers,
then follows up twice if they don't reply. It runs from your laptop, one email
every few minutes, so it looks like a person writing, not a blast.

## What's in here

| File | What it is |
| --- | --- |
| `leads.csv` | Your list of people to email. One row per business. |
| `templates/labs/` | Emails for diagnostic labs and hospital labs |
| `templates/offices/` | Emails for offices, coworking spaces, IT-heavy companies |
| `templates/hotels/` | Emails for hotels, resorts, homestays |
| `send.ts` | The sender |
| `.env.example` | Settings to copy into `.env` |

Each group gets three emails: the first one, a nudge 3 days later, and a polite
last note 5 days after that. The nudges arrive as replies in the same thread.

## One-time setup (about an hour)

1. **Buy a second domain** close to your brand, for example `getassetlane.com`.
   Never send cold email from the domain your app sends invites and alerts from.
   If people mark cold emails as spam, it's this spare domain that takes the hit.
2. **Make a mailbox on it** with Zoho Mail or Google Workspace.
3. **Turn on SPF, DKIM and DMARC** for that domain. Your mail provider walks you
   through it. Without these, most emails land in spam.
4. **Warm the mailbox for two weeks.** Send normal emails to friends and get
   replies. Start the tool at 10 to 15 a day and go up slowly.
5. **Record a 2 minute video** of the app (Loom is fine): scan a QR sticker,
   show the service history, show the overdue alert email. Put the link in `.env`.
6. Copy `.env.example` to `.env` and fill it in.

## Daily use

1. Add leads to `leads.csv`. Find the right person's name where you can.
   "Hi Dr. Mehta" gets far more replies than "Hi there".
2. Check each email is real and current, then set its `status` to `ready`.
   **Only `ready` rows get emailed.** Rows marked `verify` are skipped.
3. Preview what will go out (nothing is sent):

   ```bash
   npx tsx outreach/send.ts
   ```

4. Send for real:

   ```bash
   SEND=1 npx tsx outreach/send.ts
   ```

5. **When someone replies, change their `status` to `replied`** (or
   `not_interested`, `bounced`). That stops all further emails to them.
   This step is manual, so do it every day before you run the tool.

The tool keeps a record in `outreach/state/sent.csv` so nobody gets the same
email twice. That folder is not saved to git.

## Where to find more leads

- **Labs:** NABL publishes a list of every accredited medical lab in India,
  grouped by state, on nabl-india.org. Skip the big chains (Dr Lal, SRL, Metropolis)
  at first. Single-city labs with 2 to 10 branches are the sweet spot: they have
  real audit pressure and the owner reads their own email.
- **Hospital labs:** the person to reach is the biomedical engineering head or the
  quality manager. Find them on LinkedIn.
- **Offices:** companies with 30 to 300 staff hiring an "IT admin" or "office
  manager" on Naukri or LinkedIn. That job post is a sign they're feeling the pain.
- **Hotels:** local properties you can visit in person. Walking in with a printed
  QR sticker on a room heater beats any email.

## Rules worth keeping

- Keep each email short and about their problem, not your features.
- Every first email offers an easy "reply no" opt-out. Honour it the same day.
- Email business addresses about a work problem only. Don't buy lists of personal
  addresses.
- 25 to 40 emails a day per mailbox is the ceiling. Need more? Add a second mailbox.
