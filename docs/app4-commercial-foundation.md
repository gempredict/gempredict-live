# APP4 commercial foundation

APP3 is approved for a combined device session. The commercial foundation is isolated from the accepted web pilot, native scanner, Preview Library and licensed market flows. APP4 is authorized for **$0 external spending**. Server simulation uses generated fixture access codes and an isolated local SQLite ledger. No store accounts, SDK purchases, real billing, provider credentials, hosted database changes or production activation are required.

## Local membership and account rehearsal

Start the Expo web export and loopback simulator from the repository with Node 24. Use the exact `127.0.0.1` address. The native build displays the same three branded plan previews. Authenticated simulator actions are available only in the local browser build.

```sh
EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 npm --prefix apps/mobile run export:web
export GEMPREDICT_APP4_ACCESS_CODE="$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("base64url"))')"
node apps/commercial-sandbox/server.mjs
```

In a browser on the same computer, open `http://127.0.0.1:3284`, choose **Explore membership** and enter that locally generated simulator code. Use a separate terminal in the same shell setup or copy the code before starting the server. Keep it local. Do not enter a GemPredict password. Review tiers, choose a simulated plan, simulate a scan, restore the plan, sign out and confirm deletion by re-entering the code and typing `DELETE`.

The default database is in memory. To test restart continuity, set `GEMPREDICT_APP4_SQLITE_FILE` to a writable path outside the repository. Use the same code on restart. Using a different code for the same fixture revokes existing sessions. A deleted fixture remains tombstoned in a persistent database and cannot sign back in. Use only synthetic fixtures. The reproduction command is for a local machine. This server binds to loopback and rejects other host headers and cross-origin writes.

## Configurable plans and usage gate

| Tier | Illustrative monthly USD price | Included scans | Simulated account exposure ceiling |
| --- | ---: | ---: | ---: |
| Free | $0.00 | 2 | $0.15 |
| Collector | $4.99 | 10 | $0.75 |
| Pro | $9.99 | 25 | $1.875 |

These are customer-validation hypotheses and simulated ceilings. Set `GEMPREDICT_APP4_POLICY_FILE` to an untracked local JSON policy to change the values. The policy validates all three tiers at startup. Fields are `plans.{free,collector,pro}.{priceCents,scans,capMicros}`, `perScanMicros`, and `siteMonthlyMicros`. Prices use integer cents. Risk uses integer USD millionths. Example:

```json
{
  "plans": {
    "free": {"priceCents": 0, "scans": 2, "capMicros": 150000},
    "collector": {"priceCents": 499, "scans": 10, "capMicros": 750000},
    "pro": {"priceCents": 999, "scans": 25, "capMicros": 1875000}
  },
  "perScanMicros": 75000,
  "siteMonthlyMicros": 25000000
}
```

The sandbox authorizes a fixture account using a random, expiring server session. The client holds the bearer token in memory. The ledger stores token and access-code digests. Every mutation and read resolves the account from that session. The application derives allowance from authoritative plan events and reservations. A single transaction checks account quota, per-scan maximum, account-period spend and shared-period spend before creating an idempotent reservation. The fixture uses a $0.075 server bound and records $0.061917 of simulated usage. A result with unknown usage retains its bound. Reopening a report, restoring a subscription and retrying a prior request consume no scan. Changes in tier never reset the same period's usage. Month boundaries use server UTC and simulated upgrades expire at the end of that month. Real renewals and plan periods need verified store events before launch.

Current scanner provider admission, existing price expiry and capture reservations remain separate and intact. The sandbox cannot authorize a Gemini request. Future Preview activation must add a separately reviewed native authorization channel that verifies Supabase identity, image scope and explicit consent. It must combine a durable account reservation with the accepted scanner's documented provider-specific token bound, authorization and global safety ceilings before submitting. A lost response must keep the attempt's reservation until trusted reconciliation. Record any confirmed overruns and suspend new submissions under the affected cap. Use the existing Supabase transactional/RLS infrastructure for a reviewed deployment adapter once authorized. Local SQLite locking demonstrates the model without creating a new hosted dependency.

## Apple, Google and account management

| Integration | Preparation and required evidence |
| --- | --- |
| Apple | Map each storefront product ID and subscription group to a GemPredict tier in server configuration. A StoreKit client presents localized App Store price and account-scoped purchase or restore flow. Use the official App Store Server API library and Notifications V2 for verified bundle, product, transaction, environment and renewal facts. Reconcile refunds, expiry and account transfer policy before activating. Test locally with Xcode StoreKit configuration where available. Signed Apple sandbox testing and TestFlight require separately authorized accounts. [Apple server library](https://github.com/apple/app-store-server-library-node) · [StoreKit](https://developer.apple.com/documentation/storekit) |
| Google | Map product and base-plan IDs to tiers. Use Play Billing for localized pricing and pending transactions. Confirm purchase, package and account binding with the Google Play Developer API before granting entitlement. Acknowledge verified purchases, use Real-time Developer Notifications to trigger reconciled reads, and test restore, cancellation, refunds and revocation. Use separately authorized Play license testers and an internal test build when available. [Play Billing security](https://developer.android.com/google/play/billing/security) |
| Verification and ownership | A verified store record must bind to one account and one store environment. Keep sandbox and production credentials and ledgers separate. Deduplicate by store transaction or notification ID and reconcile out-of-order events from canonical store state. Do not grant scans from client status strings, offline receipts or screenshots. Include entitlements during grace, billing retry and expiry acceptance. Restore only records already verified and associated with the signed-in account. |
| Account management | The simulator supports expiring sessions, sign-out, authoritative restore and reauthenticated deletion. Deletion removes simulated account, sessions, billing history and per-account attempts. The non-identifying shared spend counter remains to prevent re-enrollment or budget reclamation. The actual Supabase account and report records are untouched. A production deletion flow requires fresh account authentication, in-app deletion initiation, session revocation, report/staged photo cleanup, retention disclosure and separate verified billing and deletion reconciliation. Explain how to manage or cancel store subscriptions independently. [Apple account deletion guidance](https://developer.apple.com/support/offering-account-deletion-in-your-app/) · [Google account deletion policy](https://support.google.com/googleplay/android-developer/answer/13327111) |

The workspace proxy blocked direct access to the platform documentation pages. The Apple public server library was reachable. Verify current store terms and the exact product/notification contracts before approval. No store verifier, merchant account, billing bridge or remote deletion job was activated.

## Financial forecast

This model preserves the earlier $4.99 and $9.99 hypotheses, full allowances of 10 and 25 scans, and the observed analysis mean of $0.061917 and high of $0.079. Those are historical per-analysis estimates, with incomplete production billing evidence. Base uses a 15% illustrative store deduction and $0.07 combined AI cost. Stress uses 30% and $0.09. The lack of AI localization cost in APP4's offline capture does not establish a launch-wide combined cost. [Prior cost reconciliation](app2-device-and-library.md#pricing-and-measured-ai-expense)

| Full-usage cohort | Gross monthly revenue | Base contribution after platform and AI | Stress contribution after platform and AI |
| --- | ---: | ---: | ---: |
| 100 paying accounts, 60 Collector and 40 Pro | $699.00 | $482.15 | $345.30 |
| Same paying cohort, plus 100 Free accounts using 2 scans each | $699.00 | $468.15 | $327.30 |

The added Free cohort costs $14 in base and $18 in stress, before hosting, storage, support, refunds, taxes, acquisition and licensing. At the measured analysis mean and assumed 15% fee, the combined cohort contributes about $482.70 after analysis **before** capture and other operating expenses. Neither licensing nor a store fee or customer conversion rate is verified. Validate actual usage and free-to-paid conversion during an approved beta before changing tier allowances or committing to recurring cost. No prices, limits, ceiling changes or subscription expenses are approved for live use.

## Remaining launch work

Keep APP2 and APP3 physical acceptance, native submission authorization, and a privately signed beta on the critical path. The prior **22–40 engineering hours** to closed-loop beta remains the estimate because store simulation does not complete these requirements. APP4's local implementation narrows the additional billing and launch work from 16–27 to **13–22 engineering hours** for a focused release, for **35–62 hours total** from here. Time for device access, signing, provider approval, external purchase approval, rights and store review is separate. Defer social collections, expanded analytics, historical charts and native storefront integrations beyond the first required flow. Continue GR6, commercial market-data rights and eBay opportunities separately.

## Verification

Seven commercial tests covered policy validation, authoritative restoration, period rollover, pending spend across two durable database connections, duplicate requests, session expiry, code rotation, and deletion without releasing shared spend. Thirteen existing native tests, the iOS and Android bundle exports, and the web QA export passed. A 320 px Chromium run exercised themed onboarding, checkout, quota denial, restoration, sign-out, and reauthenticated sandbox deletion with zero external requests. The accepted website passed 832 regression checks, the production build and both packaging checks. The five GR6 checks passed. No physical-device run, store sandbox account or real billing was exercised.
