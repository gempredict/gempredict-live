# CQ5 staged photo uploads

## Confirmed size defect

The existing client measures the serialized multipart body and rejects it above 3,584,000 bytes (3,500 KiB). The optional server multipart path separately limits file bytes to the same number and each prepared file to 1,638,400 bytes (1,600 KiB). Multipart headers and boundaries count against the client ceiling. The browser does not base64-encode those uploads. Base64, when used by the server for Gemini or database writes, adds roughly one third to the binary size. [Vercel Functions limits](https://vercel.com/docs/functions/limitations) documents a 4.5 MB function body limit. Fresh access to that page was blocked, and the specific isolated deployment was not load-tested. Raising the client cap alone would still leave the hosting boundary.

A no-network 12 MP stress replay used six 4,032 × 3,024 simulations derived from retained trading-card images. No native owner iPhone originals were available. The existing prepare policy was exercised with a Sharp canvas adapter at the same dimensions and JPEG quality decisions. Raw originals were about 6–6.7 MB. Measured serialized requests were 5,919,870 bytes for the former two-primary/two-alternate multipart and 8,699,181 bytes for the six-photo multipart. The staged binary requests were 1,194,726–1,634,809 bytes each, and the six-photo manifest body was 576 bytes. Multipart overhead was 706 and 995 bytes respectively. The first 1,426,075-byte binary upload would occupy 1,901,436 bytes as base64 before JSON wrapping. These are actual serialized offline payload sizes. They are not hosted or native device measurements.

## Staging and recovery

The existing accepted scanner and standard non-alternate multipart path are unchanged. A CQ5 review stages each prepared photo through an individually bounded binary request. The browser retains each unmodified original in the current tab for download. Existing normalization is retained. This fix adds no further resizing, JPEG recompression, or aggregate quality reduction. Only the prepared version is staged, and neither the review nor the Library persists the local raw originals.

Staging is scoped to the existing isolated Preview flags, same-origin Scan Diagnostics authorization, and the authenticated Preview My Card Library owner. The existing dedicated Supabase Preview database supplies storage. A service-only table scopes rows by owner, random bundle ID and one of six permitted slots. It keeps each uploaded version's SHA-256. Upserts are restricted to the service role, serialized per owner, and limit each owner to four active bundles. Access expires after 30 minutes. The reviewed migration schedules deletion of expired rows every five minutes using the database's pg_cron extension. Browser privileges do not permit direct table access. No new paid vendor is introduced. Activation requires CTO authorization to apply the SQL on the dedicated Preview database and verify pg_cron and RLS. Confirm Preview database backup retention before staging private photos. The scheduled purge removes live rows and does not establish deletion from backups. No migration is applied by this work.

The client sequentially transfers only missing or changed files and keeps receipts in memory. On a network error or diagnostic/session expiry, retry resumes at the first unconfirmed file. Renew authorization in the same tab. The same Library owner can recover unexpired staged bytes across a diagnostic session renewal. Different owners cannot access the same bundle. Closing or reloading the tab can lose the in-memory draft. Originals can be downloaded before that. If a specific server row has expired, the response names the affected slot, and the client clears only that receipt so the original prepared file can be restaged.

## Review and analysis

The six-slot JSON manifest hydrates individually hash-checked rows. Automatic review evaluates all available alternates. The signed owner preflight binds the two primaries, selected alternates and intended evidence plan. Final analysis can hydrate at most two primaries and one selected alternate per side, with CQ4 crop fallback as before. It rejects changed bytes and unreviewed selections and runs existing exact token admission before generation. No provider request happens during staging or review. Scanner behavior, grading rules and spending controls stay frozen.

## Acceptance before release

Verify the migration and scheduled purge on the isolated Preview database before testing private photos. In Safari, use six actual iPhone originals and record individual and manifest request sizes. Let authorization expire mid-upload, restore owner access in the same tab, and verify only the failed or expired slot is retransmitted. Verify the full-resolution download is unchanged, all four alternates are evaluated, and the final plan still has at most four images. Stop before the paid step. The offline tests cover cross-owner access, expiry, partial failure recovery and six-to-four request assembly. No deployment, hosted staging or paid analysis was used.

## CTO migration and cost review

The migration requires `pg_cron` on the dedicated Supabase Preview project. Its transaction creates a table with RLS and no anonymous or authenticated grants. The service role alone can query staged rows or call the write function. Application access additionally requires same-origin owner diagnostics and the same verified Library user. The function uses a per-owner transaction lock and a unique owner/bundle/slot key for idempotent writes. The job `gempredict-preview-expired-surface-photos` runs `*/5 * * * *` and deletes rows where `expires_at <= now()`. Server reads stop at 30 minutes even if the job is delayed. Live row deletion normally follows within five minutes of expiry when the job is healthy. Database files, replication logs and backups have separate retention and billing behavior.

For 1,000 scans with all six slots, using the measured replay bytes and one review plus one four-photo analysis per scan:

| Payload or storage | Decimal GB per 1,000 scans |
| --- | ---: |
| Browser to Preview, six binary images | 8.70 |
| Preview to Supabase, six base64 writes | 11.60 |
| Supabase to Preview, six review reads plus four final reads | 19.49 |
| Total logical encoded bytes written | 11.60 |
| Average live logical storage at 1,000 evenly spaced scans over 30 days and 35 minutes retention | 0.0094 |

Estimates exclude JSON/HTTP overhead, retries, database indexes, write-ahead logs, backups, provider requests and model charges. Disk is provisioned and usage varies with PostgreSQL compression and cleanup. If included project quotas cover the traffic and disk, incremental platform charges may be zero. For illustration only, at $0.09 per GB of additional egress, 19.49 GB would cost about $1.75. At $0.125 per additional provisioned GB-month, each extra GB of disk costs $0.125 per month. Those rates are planning assumptions. The workspace proxy blocked live Supabase pricing verification, and the project's plan and remaining quota were not inspected. Verify current plan terms and job execution before enabling Preview storage. [Supabase pricing](https://supabase.com/pricing)
