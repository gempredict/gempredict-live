# GemPredict decisions

These decisions govern new work. Reopen one only when Matt approves a change based on a concrete blocker, new evidence, or a revised product requirement.

| Decision | Evidence and limits |
| --- | --- |
| Gemini is the primary AI engine. | Gemini 4 Carbon is wired into the protected Full Analysis path with one generation, price admission and no automatic retry or fallback. A legacy path exists for explicit rollback. Integrate future model improvements through the existing response and saved-report boundaries. [Gemini Preview](docs/phase5a-gemini-preview.md) |
| The Card API is the selected completed-sales provider. | Preserve the existing adapter and provider-independent evidence flow. Free sales access remains limited to permitted private, ephemeral, noncommercial research. No persistence, exports or valuation from restricted results. Commercial activation requires the appropriate paid entitlement and separately verified rights for the intended calculations, display, and any retention. Catalog and Sales access are separate. [Pilot](docs/phase5d-card-api-sales-pilot.md) · [Sales Intelligence](docs/phase5p-sales-intelligence.md) · [Commercial readiness](docs/phase7a-market-valuation.md) |
| eBay Browse prices are asking prices. | Keep active listings separate from historical transactions and graded cohorts separate from raw. Final amounts, Best Offer prices, settlement, quantity and price inclusions require their own evidence. Unsupported data is withheld. [Comparable-sales audit](docs/phase5k-comparable-sales.md) |
| Physical printing and identity have separate trust levels. | AI proposals, owner confirmation, printed characteristics and independently supported catalog claims are distinct. A catalog match alone cannot authenticate the physical variant or qualify a historical sale. [Identity evidence](docs/phase5j-catalog-evidence.md) · [Crosswalk](docs/phase5m-catalog-sales-crosswalk.md) |
| Photo quality differs from card condition. | Glare, blur, shadow and perspective are limitations. Localized material findings may support a lower range when adequate photos remain. Scope and uncertainty must be visible. Ground approximate manual or AI centering in its actual method. [Grading](docs/phase6c-collector-grading.md) · [Conditional Gem Mint](docs/phase7a-market-valuation.md) |
| AI-assisted grades are preliminary. | Use supported ranges, clear side-only labels and inspection guidance. Never promise a professional grade, infer authenticity, or invent a grade probability or confidence percentage. Numerical suggestions are uncalibrated. Actual professional outcomes require separate evidence. [Grading](docs/phase6c-collector-grading.md) · [Calibration evidence policy](benchmarks/identity/phase5q/README.md) |
| Physical grading and economics are independent. | Approved qualified-sale medians may be copied explicitly as editable assumptions. Keep costs, grade outcomes, comparable values and returns separate. A grade range provides no probability distribution, expected return or automatic submission recommendation. [Economics](docs/phase5l-grading-economics.md) · [Phase 7A](docs/phase7a-market-valuation.md) |
| Historical reports retain their original methods and evidence. | Keep provider, model, schema and interpretation versions when available. Preserve observations and uncertainty. Reopening never triggers a provider request or recalculates a historical grade under a new method. [Library](docs/phase5c-saved-reports.md) · [Versioned interpretation](docs/phase6b3-tentative-grading.md) |
| Reuse before replacing. | Extend existing report, library, grading and Sales Intelligence components. Avoid another benchmarking, calibration or provider abstraction project unless it resolves a demonstrated customer blocker or Matt approves a new scope. [Roadmap](ROADMAP.md) |
| Historical browser capture implementation. | Use pinned Apache-2.0 OpenCV.js for on-device contour candidates and keep the existing photo preparation and permission controls. A separate stability check gates hands-free capture. Apple Vision and AVFoundation remain options if iPhone testing shows browser limits. Capacitor would package the web product but native capture still requires a native bridge, an iOS build/signing path and device testing. No trained card model or paid SDK has approved rights and validation for this deployment. [Capture implementation](lib/cardContour.mjs) |
| Material engineering decisions require comparative evidence. | Inventory existing capabilities, research established solutions before developing custom functionality, and compare realistic alternatives for implementation complexity, licensing and costs. Challenge the preferred architecture, validate critical assumptions in isolation before integration, distinguish observations from assumptions, and use real-world product results ahead of synthetic test counts. |
| Checkpoint 2 scanner technology review. | The owner rejected CP2.5 as an acceptable scanning experience and suspended incremental OpenCV detector changes. The recommendation is an isolated browser pilot of Cornelius proposals with physical-edge and complete-frame verification, conditional on written proprietary deployment rights and target-iPhone acceptance. DocAligner is a permissively published comparison. No replacement is approved for customer integration. |
| Historical Gemini-assisted live-tracking pilot. | Gemini 3.8 Flash proposes four physical points in Google’s [y,x] convention. The current scene must still match the submitted frame, then existing local edge, tracking, capture and centering safeguards govern acceptance. Live localization requires a separate owner spending authorization and a durable reservation per side. Customer integration requires pilot acceptance. |
| Capture-First is the accepted scanner baseline. | The owner reported that all three cards captured successfully and almost immediately on iPhone Safari. Freeze camera acquisition, automatic capture, stability thresholds, and the front-to-back workflow at `889771424043b311059680cc912117d3ce150a9a`. Require a documented defect and explicit owner approval for any scanner change. Validate integrated Gemini grading against this baseline. [Rollback commit](https://github.com/gempredict/gempredict-live/commit/889771424043b311059680cc912117d3ce150a9a) |

## CQ3 review boundary

Use passive camera auto controls and capability reporting for the isolated CQ3 pilot. Treat lighting findings as image-quality cues rather than card-condition evidence. Exposure, brightness, contrast and white-balance corrections are review experiments. Preserve the uncorrected JPEG for capture review and grading.

## Adaptive capture timing

Consider early capture only after sustained qualifying sharpness and exposure with no lighting warnings. Keep the CQ3 quality thresholds, framing and motion checks, full-resolution JPEG, and 4.5-second fallback. Treat early-exit timing thresholds as pilot settings pending paired device review.

## CQ4 evidence boundary

Preserve the CQ3.1 workflow at `8f2ed919e55778a7a58b91c413217ce2beb0170d` with CQ3 `216b1a1b938ed59cca427a382f57db2de33d79a3` as the image-quality reference and rollback. Keep untouched full frames as primary grading evidence. Consider verified-margin, native-pixel crops as optional supplemental inputs only after paired validation and exact-input budget checks. Keep orientation and perspective derivatives and color adjustments separate for review. Withhold geometric derivatives when the full physical boundary or protective margin cannot be established.

For the isolated CQ4 trial, allow only OpenCV-verified native-pixel crops with a protective margin. Apply EXIF orientation only to the supplemental copy. Match the token-count payload to the complete generation payload and preserve existing admission and output reserves. Restrict the pilot to the existing owner diagnostics and branch-specific enablement. [CQ4 review](docs/cq4-supplemental-input.md)

## CQ4 technical acceptance and next evidence

Preserve accepted CQ3.1 capture and technically accepted CQ4 crops. Resolve the first numerical withholding stage from the existing export before changing any validation. Keep proposed category routing distinct from condition evidence and independent identity verification. Treat Gemini design interpretation as a suggestion for locally measured centering, and keep optional CQ5 surface views within one generation. These are review proposals, not enabled features. [Review](docs/grading-reliability-cq5-feasibility.md)

## GR1 review boundaries

Preserve existing photo-coverage and Gem Mint safeguards. Export bounded rule codes, usable attributes by side and whether resolution evidence was supplied by Gemini or measured from prepared dimensions through the existing owner-only diagnostics. A conflicting category recommendation is a collector review prompt. Confirmation does not confer independent verification or unlock catalog and marketplace routing for that report. No secondary generation is needed. Hybrid centering remains an offline experiment. [GR1 review](docs/gr1-grading-reliability.md)

## CQ5.1 and GR2

Retain both standard views in the request and keep one supplemental slot per side. Prompt the collector to preserve and review unique evidence in unsent angles. Keep the 0–4 defect scale experimental with explicit abstention. Model-photo agreement and suspected residue do not establish physical truth or change grading thresholds. [Review](docs/cq51-gr2-review.md)

## Automatic supplemental evidence selection

Rank qualifying alternates by complementary local visibility before general sharpness, and show the planned image roles and selection reason before paid submission. Keep both primaries, optional override, the signed input and plan binding, the four-image cap, and current grading and spending safeguards. Local image comparison does not independently verify defects. [Review](docs/cq5-automatic-evidence-review.md)

## CQ5 photo staging

Use individually bounded binary uploads and owner-scoped temporary rows in the existing Supabase Preview database. Preserve originals locally, stage the unchanged prepared evidence, and require expiry and scheduled purge. Resume individual uploads after authorization renewal. Keep the six-slot review and four-image provider limits distinct. [Design](docs/cq5-staged-upload.md)

## GR3 response contract

Apply bounded recovery to optional description and experimental metadata after validating the response envelope. Keep material identity and photo-side contradictions fail closed. Missing identity context cannot promote catalog or market confidence. Retain valid condition evidence separately from numerical grade eligibility. Record only allowlisted classifications and bounded indexes in the owner export. [Validation policy](docs/gr3-response-reliability.md)

## GR3 acceptance and centering evidence

Record response delivery and Library save acceptance separately from camera and numerical grading acceptance. Keep CQ3.1 frozen while investigating the back-side automatic capture failures. Hybrid centering may use a same-image model design reference to guide independent geometric verification. A proposed reference does not warrant a numeric ratio without verified physical and printed edges. Preserve separately attributed manual adjustments and abstain where evidence is insufficient. [Evidence and review gates](docs/gr3-acceptance-hybrid-centering.md)

HC1 treats Gemini design references as selection guidance. Independent physical and printed edge evidence governs ratios. Reviewed adjustments remain attributed, session-only and excluded from grading and saved snapshots. [HC1 decision](docs/hc1-hybrid-centering.md)

GR4 separates sourced standards from experimental severity descriptions. Only reviewer-linked physical marks count toward cumulative evidence. Professional outcomes stay separate from independently assessed defects and blind input images. The offline prototype emits no grade and does not change grading safeguards. [GR4 boundaries](docs/gr4-defect-impact.md)

MI1 distinguishes reviewed catalog suggestions from physical verification. Saved reports may fill missing market identity fields through exact printed evidence and owner confirmation, while retaining conflicts and historical content. Naming aliases require source support. Qualified comparable sales, explicit cost scenarios and any future calibrated probabilities remain separate evidence. [MI safeguards](docs/mi1-market-identity.md)

## MI4 evidence and assumptions

Seller title and grade evidence can organize research but cannot qualify a comparable. Explicit competing McGonigle printings remain conflicts. Cohort medians and averages describe only eligible, compatible transactions. Live calculator imports require compatible independently settled samples and explicit user action. Imported medians remain editable assumptions. Manual scenarios never imply a professional grade, probability or submission recommendation. [MI4 evidence policy](docs/mi4-integrated-valuation.md)

### MI4.2 marketplace boundaries

Retain Browse for active eBay listings and The Card API for owner-only recent sales research. Marketplace Insights requires restricted access and is outside the approved plan. Share the strict post-retrieval identity matcher across the saved-card routes. Search filters narrow discovery and carry no independent evidence weight. Keep asking prices separate from completed-sale prices and require independently qualified, properly licensed evidence before importing live market prices.

The CTO approved one isolated MI4–MI4.2 Preview release at `3398e952d7f4f3f2e5c194e385831353a24ac376`. Deployment approval leaves live marketplace calls subject to separate authorization and keeps the zero-new-recurring-expense policy in effect. Accept the workflow only after protection and the saved-report checks are confirmed. [Owner checklist](MASTER_HANDOFF.md#consolidated-mi4-owner-acceptance)

### MI4.3 refresh boundary

Keep Free Sales responses in page-session memory under the reviewed Free terms. An expiry on a browser cache would still retain provider responses in client storage. Preserve the current Library authentication model pending review of any cross-refresh sign-in proposal. Recovery of owner-entered worksheet assumptions and report preferences can be considered separately from market data retention.

### MI4.3 approved first-party draft

Store one owner-bound, 30-minute draft in tab session storage. It can contain an opaque saved-report ID, cohort, lookback, worksheet step and manual numeric assumptions. Restore a report only through an authenticated Library read. Sign-out, password recovery, explicit report close and owner mismatch clear the draft. Tokens, report payloads, market rows, provider-derived prices and continuation tokens stay out of storage. Draft recovery never triggers Gemini or a marketplace request.

The CTO approved isolated Preview deployment of MI4.3 at `60e74a3585d5962511a304a40d2fbf4491e31f7c`. Keep the approved tab-only draft and current marketplace expiry. Defer persistent authentication and licensed marketplace caching until commercial readiness. Live marketplace checks remain subject to separate authorization.

### Mobile product architecture

Design GemPredict for eventual iOS and Android distribution as a subscription app. Use a small set of top-level destinations and keep report, market and economics within the selected card context. Design for touch, safe areas, accessible text scaling and platform back behavior. Keep camera permission and capture local to the platform; pass prepared front/back evidence through the existing analysis boundary and preserve quality and spending controls. Keep account ownership, authoritative subscription entitlements, secrets and provider calls on the shared backend. Future mobile authentication must support platform-appropriate secure session storage, revocation and owner isolation. The native stack, billing integration and commercial cache remain open for later review.

### CP1 commercial strategy for CTO approval

Lead with evidence-backed PSA pre-grading and an understandable collector decision. Preserve accepted capture, grade withholding, report history, spending limits and marketplace separation. Run web refinement and eventual downloadable iOS and Android development as separate tracks with shared account, report, evidence and entitlement services. Keep all three UX2.1 concepts through owner selection. Treat paid rights, native technology, persistent authentication, commercial caching and automatic submission integrations as separate decisions requiring approval. [Proposed strategy and acceptance targets](docs/cp1-2027-commercial-plan.md)

### CP2 and commercial sequence

Keep cream, black and gold on web and preserve all UX2.1 design concepts for mobile. Use the existing server Preview eligibility and authorization for owner diagnostics. Keep web and native clients separate with shared backend services. Run GR6 preparation in parallel, with 30–50 development cards and a separate blind holdout. Require written marketplace rights, qualified evidence and separate approval before commercial activation. [Research reconciliation](docs/cp1-2027-commercial-plan.md#cto-research-reconciliation)

### CP2 pilot integration

Use the existing pilot branch for the approved integrated CP2 candidate. Its established branch eligibility remains the source of access. Keep the underlying authorization and spending checks and scoped Vercel bindings. Preserve the exact accepted UX1 rollback and separate CP2 and UX2.1 review branches. Deployment requires CTO approval of the local candidate.

### GR6 eligibility and trial boundaries

Keep raw-to-graded and slab-image evaluation separate. Require image-hash linkage, independently verified PSA outcome and a confirmed blind, locked trial before scoring. Preserve historical scans as context until eligible. Report point and interval evidence separately and withhold numerical accuracy claims pending adequate independent evidence. Paid trials require separate authorization and verified admission. [GR6 workflow](docs/gr6-psa-intake.md)

### GR6 activation boundaries

Serve intake only through the existing pilot Preview owner session. Imports copy prepared hashes and scan reference only. Distinguish raw, slab and unresolved provenance before scoring. Keep the current per-scan admission ceiling and $0.06 analysis target. The previous $0.80 proposal is withdrawn. No scanner threshold, grading eligibility, database or entitlement changes are approved by activation preparation.

### MI5 and MI6 evidence and cost preferences

Keep asking prices, provider-reported sales, independent comparables and manual prices distinct. Automatically use medians only as editable scenario assumptions from an independently verified, compatible, commercially permitted batch bound to the current report. Preserve manual inputs and existing recommendation gates. Store only explicitly saved grading and selling costs under the signed-in Library account and currency on the current browser. Live activation requires separate approval of source rights and evidence, with no new recurring expenses authorized.

### Proposed licensed market-estimate evidence

A commercially licensed provider-reported final amount may be suitable for a separately labeled descriptive consumer estimate after CTO approval and documented sample, identity and transaction controls. It carries an explicit settlement-unverified label. Keep it outside the independently verified comparable pool, automated grading economics and recommendations. Consider direct eBay Marketplace Insights, EPN affiliate participation and authorized data licensing on separate tracks. No activation or expense was approved in this release. [Evidence and commercial paths](docs/mi4-integrated-valuation.md#proposed-standard-for-licensed-market-estimates)

### APP1 native architecture and launch gates

Use an isolated Expo/React Native client with React Navigation. Preserve the accepted web scanner and existing server policies. Reuse the existing calculation engine and add native access to shared Library and analysis services only after scoped authentication and provider boundaries are reviewed. Keep synthetic and live data distinct. Follow five product checkpoints through signed private beta and subscription readiness. The forecast uses illustrative fee and usage assumptions and confers no purchasing or deployment authority. [Architecture and financial assumptions](docs/app1-native-foundation.md)

### APP2 no-spend device path

Use matching Expo Go on a trusted LAN or a locally signed personal development build. Prefer the existing Preview Auth and RLS read contract for shared Library access. Pin the dedicated project, accept only its publishable client configuration, and use secure native session storage with explicit owner filtering. Preserve the website's origin, routes, authorization, snapshots and spending rules. Native report writes and graded submission remain gated. Keep pricing hypotheses and measured analysis estimates separate from paid activation and launch authority. [APP2 decision and scope](docs/app2-device-and-library.md)

### APP3 native analysis boundary

Reuse the web upload constants, Full Analysis request fields, grading normalization and Library snapshot schema. Preserve the browser-based owner gate and current spending controls. Limit APP3 to local capture checks, synthetic analysis integration tests and an owned read-only report projection. Enabling live submission requires separately reviewed native authorization and device evidence. Keep saved asking prices outside completed-sale evidence and automated economics. [Boundary and acceptance](docs/app3-native-integration.md)

### APP4 subscription and spend authority

Keep subscription authority and scan reservations server-side. Use local SQLite for durable simulation, with the reviewed Supabase reservation approach as the future hosted boundary. Separate actual and simulated entitlements, treat customer prices and allowances as hypotheses, and require verified store events plus independently reviewed deletion and spend handling before live activation. Plan choice, purchase and restore never grant access to restricted marketplace data. [Architecture and activation gates](docs/app4-commercial-foundation.md)

### APP5 release, collection and evidence boundaries

Package the reviewed APP1–APP4 runtime without introducing new app behavior. Keep participant feedback local and pseudonymous, separate private invite contact details, and measure reported price intent without charging. Record simulations, device rehearsals and explicitly authorized live attempts separately. Require verified device, ownership, spend, and privacy gates before live native grading or subscription launch. [Audit and launch gates](docs/app5-private-beta.md)
