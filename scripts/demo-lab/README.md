# Precision Research Laboratories

Sign in as a staging superadmin and [open the demo](https://staging.assetlanehq.com/t/precision-research-labs/dashboard). Start with PRL-001 to show a custodian, overdue maintenance, earlier service, a calibration certificate and an invoice. The [scanner](https://staging.assetlanehq.com/t/precision-research-labs/scan) accepts the printed asset tags.

## Creating the demo

`npm run seed:demo` creates this one fictional client. A repeat run preserves all edits, dates, attachments and asset IDs. It stops if another client has the same slug or ID. The five staff records have no login or email delivery.

The command checks the staging branch, Vercel Preview environment and staging database. The first run needs the project's private Blob access and Python 3 with ReportLab. For a one-time Preview build from `staging`, set the build command in a temporary copy of `vercel.json` to the following line.

```sh
uv venv /tmp/prl-venv && uv pip install --python /tmp/prl-venv/bin/python reportlab==4.4.10 && npm run build && PATH=/tmp/prl-venv/bin:$PATH TZ=UTC npm run seed:demo
```

Use the copy for that deployment only. Run from the project root with the Vercel CLI linked to AssetLane.

```sh
test "$(git branch --show-current)" = staging && vercel deploy --environment preview --local-config vercel.demo.json --build-env DEMO_SOURCE_BRANCH="$(git branch --show-current)" --logs
```

## Local checks

Use an empty disposable PostgreSQL database named `demo_test` on `127.0.0.1`. Set `DEMO_TEST_DATABASE_URL` to its connection string. The tests use in-memory file storage and require the same Python dependency.

```sh
DATABASE_URL="$DEMO_TEST_DATABASE_URL" npx prisma migrate deploy
node --import tsx --test scripts/demo-lab/seed.test.ts
```
