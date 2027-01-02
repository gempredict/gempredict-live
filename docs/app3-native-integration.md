# APP3 native integration and combined acceptance

APP3 starts from APP2 at `9cd38116140fe4f6cd116328940263a8e73d3c4b`. Physical testing was deferred at the owner's request. The native client and the accepted website have separate interfaces and use the same Library and analysis contracts. No configuration, deployment, database, credential, spend limit or production change is part of APP3.

## Implemented boundary

- **Scan.** Capture, pick, retake and review both originals on the device. Check whether distinct files fit the existing direct multipart limits. Only already prepared JPEG, PNG or WebP photos of at most 1,600 KiB each and at most 2,560 pixels per side pass this check. Compare the bytes to detect exact duplicates. Preserve the originals. Native does not resize, crop, rotate, transcode or independently prove that the two sides belong to the same card. Use the accepted web scanner for its existing preparation workflow when the native check fails. The shared contract exports the existing constants and header inspection unchanged.
- **Backend integration.** The offline serializer prepares the exact `mode`, `cardType`, `image` and `backImage` parts expected by the existing `/api/predict` handler. In the offline integration test, that handler rejects missing owner authorization and insufficient spend admission before generation. The admitted fixture reaches the real ingest, normalization, grading and save logic with one mocked Gemini generation and one mocked token-count response. The native reader opens the same saved row with no second generation. The device rehearsal instead displays a labeled fixture and sends no photos. There is no live native transport or alternative route in this build.
- **Shared collection.** With the optional APP2 Preview Library configuration, the same account can refresh and reopen reports saved on the website. The native reader remains read-only. It checks Supabase ownership, exact row ID and the existing saved snapshot version. It shows identity, per-side condition summaries and the existing guarded preliminary grade. It does not recompute a grade from a title or from confidence alone.
- **Market and economics.** Keep Report, Market and Economics in the same selected card. Market shows permitted asking-price candidates already attached to the owned saved report and labels them as saved research. Completed sale amounts and valuation remain unavailable. There are no marketplace requests or imported prices. The shared worksheet uses editable manual USD assumptions. Worksheet entries survive switching report sections during the open report and are cleared when that report closes or the account changes. Licensed research and independent settlement standards are unchanged.

Browser cookies, preview authorization and owner diagnostics currently gate the live Full Analysis route. A Supabase account grants Library access only. Before connecting the native button to the existing backend, obtain approval for a scoped native Preview authorization channel, verify photo orientation and byte parity on device, bind both photos and category to the admitted submission, prove idempotent recovery without a second Gemini call, and verify current pricing and the existing ceiling. No bypass token, service role key, provider credential, cap increase, fallback or native writes are part of this implementation.

## Exact-card review

The offline review uses the accepted shared matcher, with synthetic listing titles and two existing card identities. No marketplace data was downloaded. McGonigle BCP-79 keeps Reptilian Refractor distinct from Blue Geo /150, generic refractor wording stays unresolved and a PSA qualifier is excluded from the standard cohort. Fraxure #155/236 keeps the full collector fraction and distinguishes Reverse Holo from Holo. Title agreement remains candidate evidence. Card API provider-reported prices, independently settled comparables and active eBay asks retain their existing distinct paths. APP3 changes no identity or qualification rules.

## Combined APP2 and APP3 physical acceptance

Use the same trusted-LAN SDK 58 Expo Go setup from APP2 when the MacBook or another computer becomes available. The synthetic run needs no key. If the iPhone reports an SDK mismatch, record that message and use the documented owner-device fallback. [Device setup](app2-device-and-library.md#first-iphone-run-without-paid-signing)

1. On iPhone and Android, record device and OS, Expo Go version, whether the QR opens, and any large-text or keyboard clipping. Navigate Home, Scan and Collection, switch themes and use system Back.
2. Capture, retake, pick, remove and cancel each side in turn. Deny camera permission once, then restore it. Background and reopen the app. Verify distinct photo review and that the second side survives a retake of the first.
3. Try **Check photo upload limits** for an eligible prepared pair and an unprepared original. Verify the actual size/format message, and confirm neither check leaves the device. Open the offline scan rehearsal in both categories. Review identity, condition, unavailable market data and manual worksheet values. Switch sections and confirm the worksheet retains your values for that report.
4. Optionally enable the existing authorized Preview Library configuration. Sign in to a test account, refresh Collection and reopen a web-saved report. Verify that Report, Market and Economics stay on that card. Relaunch, sign out and switch to a second approved test account. Confirm the first account's report and worksheet data cannot be reopened.
5. Report only the checklist outcomes and non-sensitive device details. This session requires no paid analysis. Real submission and live market calls remain outside this acceptance.

Physical results, Expo Go compatibility on the installed phone and real Preview account isolation remain pending.

## Estimates after APP3

| Focused remaining work | Estimate |
| --- | ---: |
| One combined device and two-account session, including fixes demonstrated on device | 5–9h |
| Authorized native Preview transport, evidentiary parity and admission validation | 7–13h |
| Essential native account recovery and report QA | 5–9h |
| Approved signed beta packaging, access and rollback | 5–9h |
| **Closed-loop private beta** | **22–40h** |
| Subscription controls and store readiness after beta | 16–27h |
| **Focused subscription launch path** | **38–67h** |

The APP2 estimate was 26–47 hours to beta and 42–74 through focused launch readiness. The reduction credits the offline transport contract and native report screens. These are engineering hours and exclude device/signing access, licensing negotiations, provider spend approvals and review queues. A synthetic device smoke can start independently. GR6, licensed market estimates and eBay partnership work stay parallel. Historical sales and collection performance charts remain deferred. APP2's pricing hypotheses, measured AI costs and the $0 authorization for this release remain unchanged. [Prior forecast](app2-device-and-library.md#pricing-and-measured-ai-expense)

## Offline verification results

The downloaded kit passed 13 native checks from a fresh extraction. Expo exported iOS, Android and web bundles. Chromium at 320 and 390 CSS pixels passed theme switching, simulated camera and picker, retakes, local photo-limit checks, fixture reports, market headings and worksheet restoration with zero external requests. The existing web suite passed all 832 checks, the build and both packaging checks. Five GR6 intake checks passed. The end-to-end fixture used one mock Gemini generation, one mock token count and an owner-scoped mock Library. No actual provider request was made.
