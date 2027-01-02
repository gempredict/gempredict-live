# APP2 device testing and native Library integration

## First iPhone run without paid signing

Use a computer on the same trusted Wi-Fi as the iPhone. APP2 uses Expo SDK 58 (`expo@58.1.5`). The current npm stable tag resolves to 58.1.5. The installed App Store binary and real device still need the SDK check. Expo confirms each Expo Go binary supports one SDK. Expo's App Store download/API checks were blocked by the workspace proxy. [Expo SDK mismatch guide](https://github.com/expo/expo/blob/main/docs/pages/troubleshooting/expo-go-version-mismatch.mdx)

1. Install **Expo Go** on the iPhone. Unzip the supplied device kit on a computer with Node 24. Keep both the phone and computer on the same trusted Wi-Fi.
2. In the unzipped folder open `apps/mobile`, run `npm ci`, then run `npx expo start --go --offline` with `EXPO_NO_TELEMETRY=1` set in the shell if desired. Keep the terminal open.
3. Point the iPhone Camera app at the QR. Open it in Expo Go and allow Local Network access if prompted. No Library key is necessary for the first run. If the QR hangs, verify both devices are on the same LAN, Expo Go has Local Network permission, and the computer permits the displayed port on that LAN.
4. If Expo Go reports an SDK mismatch, record the exact SDK it asks for. Keep the build and accepted website intact. First try an isolated SDK compatibility update if indicated. On a Mac with Xcode, a free Apple Account **Personal Team** can sign a development build for a paired personal iPhone. From the mobile directory use `npx expo run:ios --device` for the local build, or open the generated workspace in Xcode to select the Personal Team and a unique development bundle identifier. Free provisioning is limited and periodically expires. This is an owner-device path. TestFlight or a reusable distribution build requires separate access and approval. Android can use the matching SDK 58 Expo Go APK or a locally built debug APK. [Apple account and Personal Team limits](https://developer.apple.com/support/compare-memberships/) · [Expo Go for device platforms](https://expo.dev/go)

This workspace has neither a paired physical phone nor Xcode/adb. An iPhone or Android device run, Expo Go compatibility and signing remain unverified. The native exports prove both bundles can be built. The synthetic run does not require cloud deployment, an Expo account, staging changes or a public development tunnel.

### Physical acceptance checklist

| Check | Pass condition |
| --- | --- |
| Device launch | Record device model, OS, Expo Go version, matched SDK and whether the QR opens. |
| Navigation and layout | Open Home, Scan and Collection. Toggle all three themes. Open a report and return from Market Intelligence and Economics. Check for clipping with enlarged text and with the keyboard open. |
| Camera and retakes | Allow camera access, take front and back, verify correct side labels and full-frame review, then retake one side without losing the other. Remove a photo and check the status. |
| Photos and permissions | Select a photo, cancel selection, and try denied camera access. Background and return. Verify the camera restarts only after opening it and that image review remains usable. |
| Optional Library | On the isolated Preview project only, sign in to an existing authorized account. Verify a web-saved report appears, then relaunch and confirm the session restores. Sign out, reopen, and use a second approved test account to confirm no prior records or report title remain. Check rejected credentials and offline/expired sessions. |
| Spending | No native submission or marketplace request is available in APP2. Complete all checks without entering or sharing private photos, secrets or auth logs. |

To report the result, send the model, OS, Expo Go version, and pass/fail for each row. The iPhone check can begin immediately with synthetic data. A second device and approved test account are needed to finish acceptance.

## Read-only shared Library

The native opt-in uses the existing dedicated Supabase Preview project `kcealibcbvnplxpxttcz`. The project origin is fixed in code. Only a publishable key supplied locally at build time enables the feature on iOS/Android. The web bundle and the unconfigured kit remain synthetic. To exercise the opt-in on a trusted LAN, locally set `EXPO_PUBLIC_GEMPREDICT_LIBRARY_PREVIEW_KEY` to the existing Preview **publishable** key and restart Metro. Use an approved Preview account. Never use a service-role key, production project key or password in an environment variable. No keys are included in the device kit. Leave configuration unset for the first smoke test.

Native uses Supabase user authentication and the same `saved_reports` table and RLS policy as web. Reads use that account's token and an explicit owner filter. The bounded list excludes the report body. Opening a report also checks the returned owner, exact report ID and version with the existing saved-snapshot reader. The native screen displays identity and eligible saved preliminary grade context without sending photos or displaying restricted provider rows. Full detail remains available through the accepted website. Direct Supabase reads use credentials the Library already supports. They do not depend on passing a Vercel owner cookie to a native client or adding a protection bypass. No migration, write, delete, signup, provider activation or configuration change is required. Physical hardware and the effective remote Preview RLS policy still need the two-account acceptance test.

Session storage uses Expo SecureStore with device-only unlocked access on iOS and platform-secure storage on Android. The app verifies the user with Supabase before showing Library content and clears visible data on background, invalid session, account switch or sign-out. Only secure storage is used for the session. Storage-write failure clears the previous value, and there is no general-storage fallback. Report rows are held in memory. A direct save or shared multimember collection is outside APP2. [Existing RLS and write restrictions](../supabase/migrations/20261122_saved_reports.sql)

## Native scanner integration

Keep APP1's local capture and photo selection while validating the same card on both platforms. Capture untouched front and back, verify image orientation, content type, dimensions and exact bytes, and keep each side linked to its review. Native must not send a resized preview as grading evidence. Reuse the existing server-side primary/alternate selection, staging/auth checks, request limits, signed preflight, provider token counting, spending reservation, grading evidence and normalization. Implement a thin Preview submission entry point only after CTO review of the native authorization boundary. It must require explicit owner submission, have the same server admission and one-generation limit, use no paid retry or fallback, and leave protected web routes unchanged. First prove payload parity, auth expiry, idempotency and unsafe data rejection against fixtures. Live analysis requires separate approval. A native client's capture or sign-in status cannot authorize spend.

## Reconciled launch estimates

The owner cited an earlier **30–60 hours** estimate. No comparable itemized breakdown was found in the tracked documentation. Treat it as a reference for a focused owner/private beta, not evidence that store billing or distribution work was included. APP1's **96–152 hours** covered work from the foundation through a subscription-ready launch, including 70–108 hours to a closed-loop native beta and 26–44 hours for broader launch readiness. APP2 now supplies the initial read-only Library code, and the narrower recommendation reuses the accepted website for detailed condition and valuation review while the native screens catch up.

| Remaining launch-critical work after APP2 code | Estimate | Main reuse or gate |
| --- | ---: | --- |
| Close physical-device and two-account Preview acceptance | 5–9h | Existing camera foundation and shared Supabase RLS and saved report schema. Device access and matching SDK/signing are prerequisites. |
| Scope the native submission boundary and verify protected scan parity | 10–18h | Reuse existing analysis, staging, grading and spending controls. New work is native authorization, transport and retry-safe integration. |
| Finish essential report continuity and account recovery for beta | 6–11h | Reuse ready-made web reports and the shared worksheet. Add native recovery/deep-link handling only to the extent needed for the invited beta. |
| Package and qualify a closed owner/beta cohort | 5–9h | Sign only with approved accounts, run privacy and rollback checks, and establish feedback and revoke access steps. |
| **Focused closed-loop private beta** | **26–47h** | Device/signing, hosted access, live spend authorization and calendar lead times are separate. A read-only owner smoke can start now. |
| Subscription controls, payment restoration and store release checks | 16–27h after beta | Net-new purchase verification, server entitlements, refunds/restores, usage limits and store/privacy acceptance. |
| **Focused subscription launch path** | **42–74h** | Excludes store review queues, sign-up expenses, licensing negotiations and full native/web parity. |

Defer automatic capture parity, advanced economics UI, commercial charting, portfolio returns, market caching, social collections, a native submission tracker and broad parity until demand and data rights are established. Independently maintain GR6, accepted web operations and the eBay partnership tracks. Keep the broader APP1 forecast on record for that wider scope, and re-estimate after a device run exposes actual capture and auth gaps.

## Pricing and measured AI expense

The earlier strategy proposed **$4.99 and $9.99** as pricing hypotheses. APP1 modeled 10 and 25 monthly scans to make full-usage cost explicit. At the prior `$0.06` analysis assumption and 15% platform deduction, the $9.99 plan leaves about **$6.99** after 25 analyses and before capture and all other costs. Six retained pilot estimates averaged **$0.061917** per analysis, with an observed high of **$0.079**. They include distinct payloads and some failed analyses. These are estimated API usage costs, not current invoices or verified admission limits. [Prior price example](cp1-2027-commercial-plan.md#cto-research-reconciliation) · [Retained usage](gr6-psa-intake.md#revised-live-planning-budget)

| Hypothesis, full use | At historical mean, 15% platform fee, analysis only | At historical high, 15% platform fee, analysis only |
| --- | ---: | ---: |
| $4.99, 10 analyses | $3.62 contribution | $3.45 contribution |
| $9.99, 25 analyses | $6.94 contribution | $6.52 contribution |

The APP1 forecast of **$345–$482 per 100 paying subscribers** remains a separate sensitivity case at $0.07/$0.09 **combined** AI cost, 15%/30% illustrative platform fees and a 60/40 plan mix. It includes a capture allowance that the offline native camera does not consume. Actual combined expense remains to be measured after approval. Hosting, licensing, payment adjustments, storage, taxes, support, acquisition and labor still reduce contribution. Keep the $0.06 analysis and $0.07 combined engineering targets. Neither the estimates nor the hypotheses change the deployed ceiling, any account pricing, or the **$0** incremental spend authorized for APP2.

## Offline verification

The downloadable source kit was extracted into a fresh directory, installed from its lockfile, and passed eight focused checks. The kit exported both iOS and Android bundles, and its Metro server returned valid Expo Go SDK 58 manifests for both platforms. The Chromium QA export at 390 px exercised all themes, report navigation, the local worksheet, mock front/back capture, retake, removal and photo selection with zero external requests. These checks exercise the client and test doubles. Physical capture and remote account-sharing acceptance remain open.

The accepted web application also passed 832 offline regression checks, the production build and both packaging checks. Its application files, schema, lockfile and deployment configuration have no changes in APP2.
