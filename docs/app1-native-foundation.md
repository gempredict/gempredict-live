# APP1 native mobile foundation

The owner accepted MI5 and MI6 on Preview commit `a6ca0a55e7d2198efb215c5f6e7500ccae1512c8`. APP1 is isolated on `feature/app1-native-foundation` and starts from the existing pilot and its documentation. The web package, scanner, Vercel configuration, database, shared grading rules, market permissions and charges remain unchanged. The three original UX2.1 concepts remain on the design branch at `5bd9d485e8ac27c92f0eab4ff4f583c3ea63e206`. [Accepted web Preview](https://gempredict-live-ke4bc09ox-gempredicts-projects.vercel.app) · [UX2.1 review](https://gempredict-live-d3jqk7kmj-gempredicts-projects.vercel.app)

## Architecture decision

Use Expo SDK 58 and React Native with React Navigation for the development client. A native stack keeps system back behavior and report context, with Home, Scan and Collection as tabs. Report, Market Intelligence and Economics are subordinate views. Expo provides camera and system photo picking from one TypeScript/JavaScript ecosystem. React Navigation was selected for the small explicit route tree and avoids introducing file routing to the accepted web application. Dependency versions come from the installed Expo SDK compatibility manifest and public package metadata. The workspace proxy denied direct access to Expo's documentation site. [Expo camera](https://docs.expo.dev/versions/latest/sdk/camera/) · [React Navigation](https://reactnavigation.org/docs/getting-started/)

Separate Swift and Kotlin clients would give more control over native capture, device imaging and platform UI. They would also duplicate client work and increase cross-platform parity testing. Use small native modules if real-device evidence later shows a concrete capture problem that Expo cannot solve. The existing website remains the fastest distribution channel for the accepted scanner. A mobile web wrapper would be a poor baseline for camera behavior, secure device credentials and store billing. Retain the web fallback during native validation.

## Working offline scope

- A separate package and lockfile under `apps/mobile` keep Expo dependencies out of the web build. Classic defaults to the approved cream, black and gold palette. Modern Luxury and Modern Collector are selectable and share the same navigation.
- The camera spike uses an unmodified frame presentation with a 5:7 on-screen guide, manual front/back capture, native photo picking, preview, retake and removal. It avoids an application crop or edit. The camera releases when its screen loses focus or the app backgrounds. The prototype holds references in memory, removes app-created camera copies when discarded where supported, and never deletes the user's library original. Expo and the operating system control the source representation, temporary caching, auto-exposure and focus. Real-device file characteristics and cleanup after crashes need validation.
- Collection, saved reports and market screens use fictional fixtures. Prices, grades and unverifiable records are withheld. The editable USD worksheet imports the existing pure scenario engine and fee-reference data through Metro. Shipping and other costs are omitted from this spike. No login, requests to GemPredict or its providers, photo uploads, analytics, store billing or new infrastructure are enabled.

## Reuse and security boundaries

| Area | Native client responsibility | Existing service or next integration gate |
| --- | --- | --- |
| Capture and Full Analysis | Own platform permissions, show review and freeze the selected bytes. Validate device orientation, front/back identity, pixel coverage, glare and focus with matched photos before proposing native automatic capture. | Reuse the existing server-side admission, payload limits, evidence staging and Gemini grading flow. The web pilot requires owner diagnostics and browser-bound conditions. A future scoped native route must preserve owner checks, server authorization, explicit submission, current limits, idempotency and no automatic paid retries. Do not forward a browser bypass credential into the app. |
| Library and Collection | Render approved report DTOs and show sign-in and unavailable states. Keep open-report context account-scoped and clear it when authorization changes. | Reuse Supabase Auth and the existing Library's ownership and RLS policies. Current endpoints are Preview-scoped. Verify the native login, session and host contract before using them. Keep report writes and historical schema unchanged. Reopening a report must make zero analysis or marketplace requests. |
| Market Intelligence | Keep eBay asking prices, licensed provider-reported estimates, qualified comparables and manual assumptions visibly separate. Show missing input and current coverage explicitly. | Reuse the authorized server endpoints. Preserve explicit owner request, Free Sales research limits and no provider cache without rights. Only eligible independently qualified, licensed data may fill the worksheet. Native beta can use fixtures and manual values while rights are unresolved. |
| Grading Economics | Keep card context and allow manual costs and prices. Reuse the platform-neutral cents arithmetic. Device UI can expose advanced fields after parity is demonstrated. | Continue the existing independent price/settlement gates. Keep model grades separate from resale assumptions and do not infer grade probabilities. Browser-saved fee preferences are not account sync. Plan explicit choice before adding native persistence or synchronization. |

### Authentication and subscriptions

Use Supabase Auth with an allowlisted HTTPS environment, publishable client configuration and verified redirect association. Use PKCE for browser-based sign-in when added, with explicit redirect allowlisting and validation of state and destination. Reserve linking domains, application identifiers and recovery redirects for a later approved environment change. Persist tokens with iOS Keychain and Android Keystore through a reviewed SecureStore adapter. Test large sessions, storage failure, refresh/rotation, revoked sessions, account switching, reinstall and device backup/restore. Handle expired or inaccessible sessions by requiring fresh sign-in. Avoid storing tokens in general preferences, logs or crash reports. On sign-out, clear the secure session, in-memory restricted data, drafts and photo references, and verify server-side revocation behavior. Recheck authorization server-side on every protected operation. [Supabase React Native authentication](https://supabase.com/docs/guides/auth/quickstarts/react-native) · [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)

Defer purchases until demand, rights, store policies and usage economics are reviewed. Plan StoreKit and Google Play Billing sandbox tests with a reviewed React Native bridge before choosing any paid broker. A shared backend verifies platform transactions and idempotently reconciles renewals, cancellations, refunds, billing retries, upgrades and restore-purchase state. Account-bound server entitlements govern quota and spending. Test restored subscriptions and sign-out/account switching before store review. No purchase credentials, products, revenue SDK or subscription service are registered by APP1. [Apple in-app purchase](https://developer.apple.com/in-app-purchase/) · [Google Play Billing](https://developer.android.com/google/play/billing)

## Five launch checkpoints

Planning ranges are engineering hours for one engineer. They exclude signing-account procurement, device access, store review queues and licensing negotiations. The checkpoint completion gates are proposed. They are not results from a real-device or commercial launch.

| Checkpoint | Estimated engineering time | Release gate |
| --- | ---: | --- |
| 1 · Native foundation | 8–12h planned | Both platform bundles export. The three themes share common navigation. Local camera and picker, sample reports and the shared worksheet are exercised without a provider request. |
| 2 · Device capture and accounts | 16–24h remaining | Run on an actual iPhone and Android phone. Verify permission denial, backgrounding and retakes. Add separately authorized Preview sign-in, recovery, rotation and secure storage. Prove two-account report and shared collection isolation. |
| 3 · Capture to grading report | 24–36h remaining | Compare actual photos against the accepted web scanner. Add an authorized native submission boundary and prove front/back provenance, identical cost admission, a single generation and saved-report recovery. Keep live analysis gated by separate spend authorization. |
| 4 · Collector workflow and private beta | 30–48h remaining | Verify report continuity, manual economics, accessible market states and zero automatic requests. Complete signed beta builds, privacy review, device acceptance, invite revocation and rollback. Keep restricted data, commercial estimates and autofill gated. |
| 5 · Subscription and launch readiness | 26–44h remaining | Implement approved sandbox billing and server entitlements, reconcile restore/refund and quota behavior, confirm store disclosures and release operations, and review beta evidence, costs and commercial rights before any launch. |

Estimated remaining work is **70–108 hours to closed-loop private beta** and **96–152 hours through subscription and launch readiness**. Historical chart delivery is a separate estimate after rights and required data are known. GR6 calibration remains parallel. Withhold measured grading accuracy and any automated financial claims until their independent gates pass.

The fastest path is an owner device smoke test using a compatible installed Expo Go build if it supports the selected SDK and modules, or a locally signed development client with existing approved signing access. An earlier read-only feedback beta can follow APP2 plus roughly 8–14 hours of packaging/QA, for **24–38 hours after APP1**, with the accepted web scanner as a fallback. The closed-loop native beta is **70–108 engineering hours after APP1**. A local Android APK can be distributed directly to trusted testers subject to their device policy. TestFlight distribution requires appropriately authorized Apple signing and App Store Connect access; external testing can require beta review. Google Play closed testing is an optional later distribution path with account-specific gates. Verify accounts, tests and signing availability before promising device installs. APP1 creates no store accounts, EAS builds or public releases. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/) · [TestFlight](https://developer.apple.com/testflight/) · [Google Play testing](https://support.google.com/googleplay/android-developer/answer/9845334)

## Illustrative financial forecast

APP1 is authorized for **$0 incremental external spending**. The following is an engineering sensitivity model. Subscriber counts, realized usage, selling price, fees and costs are planning assumptions. They do not establish billing, demand or profit.

| Monthly plan illustration | Included scans modeled at full use | Base contribution per subscriber | Stress contribution per subscriber |
| --- | ---: | ---: | ---: |
| $4.99 | 10 | $3.54 | $2.59 |
| $9.99 | 25 | $6.74 | $4.74 |

Contribution here is gross subscription price less an illustrative platform fee and combined AI expense. Base assumes a 15% platform fee and **$0.07 per completed scan** ($0.06 analysis and $0.01 capture engineering targets). Stress assumes a 30% platform fee and $0.09 AI expense per scan. Model the stress rate to allow for higher observed analyses and capture variation. Six historical pilot analysis estimates averaged $0.061917 before capture, and the observed high was $0.079. Production readiness still requires measured usage, charge failures, refunds and spend limits. No native cloud-capture expense is incurred in the offline app. [Historical cost and readiness](gr6-psa-intake.md#revised-live-planning-budget)

With a hypothetical 60/40 mix of the $4.99 and $9.99 plans, full use is 16 scans per subscriber per month. Multiply contribution by the hypothetical subscriber count for the following planning cases:

| Paying subscribers | Gross monthly revenue | Base post-fee and AI contribution | Stress post-fee and AI contribution |
| ---: | ---: | ---: | ---: |
| 100 | $699.00 | $482.15 | $345.30 |
| 500 | $3,495.00 | $2,410.75 | $1,726.50 |

Hosting, snapshots and storage, licensed data, support, acquisition, taxes, payment adjustments, signing fees and labor are unpriced. For illustration, if all other operating expenses came to $500 a month, the model would require 104 paying subscribers in the base case or 145 in stress. That is a sensitivity example with full usage and unchanged plan mix. There is no current licensed data price or tested platform fee to plug in. Before committing to a plan, measure usage and retention in the approved private beta, obtain commercial quotes, and confirm platform rules and eligibility. Keep billing disabled until separately approved.

## Deferred charts and parallel work

- **Historical sales charts.** Add exact-printing and cohort filters, dated samples, coverage gaps, currency/price-basis labels and source attribution. Distinguish settlement-unverified market estimates from independently settled evidence. Show sparse samples and missing intervals without interpolation or extrapolated dollar amounts. Activate only under explicit derived display, storage and retention rights.
- **Collection performance charts.** Separate acquisition cost, user estimates, licensed snapshots and realized proceeds. Use dated per-card values in the same currency and show how much of the collection is covered. Keep cost basis and private notes account-owned. Do not synthesize portfolio history or gains from missing prices.
- **GR6 and marketplace partnerships.** Continue prospective blind raw-to-graded calibration and linked professional outcomes. Continue eBay Marketplace Insights access review, EPN and authorized data licensing as separate commercial opportunities. Chart release and mobile beta do not depend on completing GR6 or obtaining new provider access. [Calibration workflow](gr6-psa-intake.md) · [Commercial opportunities](mi4-integrated-valuation.md#parallel-commercial-opportunities)

## Verification

The Expo exports produced JavaScript bundles for iOS and Android and a web QA export from the same React Native source. Three foundation checks verified fixture lookup, shared break-even arithmetic and withholding for blank inputs. A 390 px Chromium smoke test exercised the three themes, report navigation and back, manual estimates, simulated front/back capture, retake, removal and file selection with zero external requests. Expo introspection confirmed the camera permissions and exclusion of microphone access. All 832 existing web regression checks, the web production build and both packaging checks passed. Native installation, iPhone and Android camera behavior, Expo Go compatibility and signing remain unverified on physical devices.
