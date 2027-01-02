# GemPredict commercial roadmap

Use these milestones to prioritize work. See [Project status](PROJECT_STATUS.md) for the evidence, [Product vision](PRODUCT_VISION.md) for customer outcomes, and [Decisions](DECISIONS.md) for constraints.

## 1. Integrated scanning and grading intelligence

- **Exists:** Pokémon and sports identification, photo preparation, Gemini Full Analysis, condition summaries, overall and side-only grading screens, and owner diagnostics.
- **Remaining and blockers:** The owner confirmed live numerical display and saved-report access on the Checkpoint 1 revision. The unassessable centering result and earlier intermittent response-validation failure have unresolved causes. Owner-authorized spend and effective credentials, pricing, limits and protection are dependencies for a fresh scan. Known individual identity gaps are tracked in Project status.
- **Accept when:** The owner completes an ordinary iPhone scan, understands identity, grade or withholding, and photo limitations, then reopens the same saved outcome without another generation.
- **Checkpoint 1:** Accepted as the development baseline. Zamazenta displayed a preliminary PSA 7–9 range and reopened from the Card Library after one generation.

## 2. Market and financial intelligence

- **Exists:** eBay active listings, protected Card API research, comparable qualification, synthetic Raw and PSA 8/9/10 valuations, compatible median import and manual break-even. Checkpoint 1 verified profitable, unprofitable and break-even scenarios offline and corrected the transfer of half-cent historical medians into whole-cent editable assumptions.
- **Remaining and blockers:** Qualified live data and commercial rights are required for real valuations. Provider entitlement, exact variant/grade links, transaction and settlement evidence, price basis, attribution, retention and cost need verification. The existing net-versus-raw calculator passed offline verification. Owner acceptance on a real device remains open.
- **Accept when:** Pokémon and sports reports show evidence-backed values by cohort where licensed and available, explain sparse or unresolved results, and let collectors compare net outcomes with itemized costs without assuming grade probabilities.
- **Next assignment after acceptance:** Complete the Phase 7B customer-facing economics workflow on the existing calculator. Matt can review the selected provider’s commercial terms in parallel. Keep examples synthetic or manual until live commercial access is authorized.

## 3. Mobile application and collection experience

- **Exists:** Responsive scanner/report, iPhone image preparation and Preview Card Library with sign-in and recovery. Checkpoint 2 adds guided front/back capture, review and retake, on-device card framing and advisory feedback, optional review-confirmed border ratios, and the existing photo-library fallback.
- **Remaining and dependencies:** Validate the scan, library and economics flows on real devices. Where needed, improve only documented mobile friction, then package for the intended distribution channel. Native or store distribution readiness is unverified. Production collection access depends on a separately approved data and activation plan.
- **Accept when:** An invited collector can sign in, capture or upload photos, understand the report, and find and reopen it without rescanning on the target device.
- **Capture accepted:** All three cards captured successfully and almost immediately on iPhone Safari, as reported by the owner. The accepted revision is the rollback baseline. Camera acquisition, automatic capture, stability thresholds, and front-to-back behavior are frozen. Changes require a documented defect and explicit owner approval. [Accepted commit](https://github.com/gempredict/gempredict-live/commit/889771424043b311059680cc912117d3ce150a9a)
- **Integrated grading:** Three owner-reported December 26 Full Analyses completed on the accepted Capture-First workflow. The CTO confirmed explicit surface abstentions and model-reported resolution limits despite 1920 × 1920 frames. Numerical grading acceptance remains open.
- **Grading acceptance evidence:** After spending approval, use the approved test card and verify a single Gemini generation, identity and condition findings, a preliminary grade or clear withholding reason, and saved-report reopening without another generation. Record latency, usage and estimated cost. Document any defect before proposing a scanner change.

## 4. Commercial infrastructure, subscriptions and billing

- **Provisional AI cost targets per card:** Intelligent capture under $0.01, Full Grading Analysis under $0.06, and combined AI expense under $0.07 per completed scan. Measure both sides and billed thinking where applicable. These are engineering targets. Each pilot still uses its own owner-approved spending ceiling.


- **Exists:** Preview deployment protection, isolated library authorization, model spending admission and bounded marketplace access.
- **Remaining and dependencies:** Customer onboarding, production account and entitlement rules, paid subscription and billing lifecycle, provider usage budgets, support and data lifecycle controls, and release approval. Choose a billing and distribution path only after Matt approves plan, pricing, and spend. Do not expose Preview owner tooling as customer Auth.
- **Accept when:** An authorized customer can obtain and manage access, quotas and spend are enforced, and failure or cancellation leaves a predictable customer experience.
- **Next assignment:** Define the smallest launch entitlement and billing acceptance criteria against the approved distribution channel, then implement the approved flow.

## 5. Private beta, validation and public launch

- **Exists:** Protected Preview, owner diagnostics, repeatable offline regressions and evidence review tools.
- **Remaining and dependencies:** The owner must accept the integrated workflow before inviting friends and family. Confirm permitted data use, spending limits and support for invited accounts. Collect actionable feedback without treating beta usage as professional grading calibration. Public launch depends on approved commercial rights, billing, operational readiness and a separate Production authorization.
- **Accept when:** Invited testers can finish the core workflow without assistance, the team can reproduce and address launch-blocking issues, and Matt approves public scope and release.
- **Next assignment:** Run a small invite-only pilot with a written pass/fail checklist after the integrated Preview is accepted.

## Shortest path

1. Validate the pilot-only surface prompt with one separately authorized Carbon Full Analysis. Prefer an existing December 26 prepared pair to isolate the prompt change. Review localized surface findings and the evidence for grading or withholding before considering further changes.
2. Fix confirmed blockers and finish the minimum Phase 7B economics workflow. In parallel, verify the selected provider’s commercial entitlement and data coverage. An invited scanning and collection beta can proceed once those flows and access controls are accepted, with restricted sales research and live valuations excluded from customer access until rights are established.
3. Validate mobile distribution and customer access, then add the approved subscription lifecycle. Launch publicly only when the advertised capabilities, including any live valuation, have passed acceptance and Matt authorizes Production release.

## CQ3 device acceptance

Before deployment, review the CQ3 offline comparison and validate both sides on iPhone Safari with sports and trading cards across matte, glossy, dark and bright designs. Compare scanned and native Camera photos at full resolution for printed-border, corner, edge and surface visibility. Record capture time and actual exposed camera capabilities. Keep grading eligibility and the accepted rollback unchanged.

## CQ3.1 acceptance

Compare CQ3.1 with the frozen CQ3 reference on iPhone. Record elapsed time and compare the original downloaded JPEGs, especially fine detail and lighting on reflective cards. Treat repeatedly late autofocus improvements as a reason to revisit early termination before deployment.

## CQ4 next evidence

CQ3.1 is owner-accepted. Compare matched full-resolution CQ3 and CQ3.1 captures privately before attributing differences to adaptive timing. At CTO review, evaluate the offline CQ4 comparison and decide whether an unmodified native-pixel crop warrants a separately authorized Gemini trial. Preserve existing inputs, safeguards and historical reports during review.

## CQ5 surface lighting research

Keep the normal diffuse, evenly lit front/back pair as primary evidence. Explore optional low-angle directional illumination or a second angle for suspect surface regions. Apply the useful distinction from PSA condition guidance between surface defects and grading-visible condition, and use TAG's instrumented imaging approach as a research reference for controlled, repeatable illumination. Compare agreeing and moving marks across diffuse and directional views to distinguish possible scratches or impressions from glare or foil texture. Directional images can also intensify reflections or cast shadows. Preserve the original pair and withhold unsupported conclusions. Review the [PSA grading standards](https://www.psacard.com/gradingstandards) and [TAG technology materials](https://taggrading.com/pages/technology) before specifying hardware or carrying professional claims into the product. CQ5 is research only and requires separate approval. [Existing raking-light inspection protocol](docs/phase2d-foil-glare-validation.md)

## Grading reliability and CQ5 review

Review the retained CQ4 scan export, then decide whether targeted owner-only gate diagnostics are necessary. Review automatic category mismatch handling and hybrid centering using local verification. Evaluate an optional alternate-angle surface view in one request with preserved original photos and existing admission. [Pilot criteria](docs/grading-reliability-cq5-feasibility.md) · [Master handoff](MASTER_HANDOFF.md)

## GR1 and CQ5 validation

Review the GR1 implementation offline. Validate category conflicts, report reopening and owner diagnostics before enabling them beyond the pilot. Review hybrid centering against manually reviewed, photo-linked physical and printed boundaries. Separately test optional alternate-angle CQ5 evidence with the original diffuse pair preserved and the same one-generation admission. Keep the $0.06 analysis and $0.07 combined targets. [GR1 criteria](docs/gr1-grading-reliability.md) · [CQ5 protocol](docs/grading-reliability-cq5-feasibility.md)

## CQ5 isolated prototype

GR1 was published to the isolated pilot. CQ5 stays on a local prototype branch for CTO and owner review. Compare an optional directional view against the unchanged diffuse originals, retain the four-image and one-generation limits, and verify exposure and detail measurements remain diagnostic only. Real iPhone acceptance requires independent defect references and a no-spend interaction pass before considering a bounded model request. [CQ5 prototype and test plan](docs/cq5-surface-prototype.md)

## CQ5.1 and GR2 review

CQ5.1 keeps the four-image limit and supports local comparison of two alternate angles per side. GR2 introduces optional bounded defect evidence with photo provenance. Before GR3 scoring, verify current grader references and calibrate severity against independently reviewed, professionally graded cards. [Implementation and acceptance](docs/cq51-gr2-review.md)

CQ5.1 and GR2 were approved for isolated Preview testing at `282c8cf3b63954e865eac182a78d31a171914b92`. Keep the four-image cap and verify the iPhone workflow without spending. Await separate approval for one Bryce Harper analysis. [Acceptance and six-image feasibility](docs/cq51-harper-acceptance.md)

## Automated evidence selection and complete-view evaluation

Research locally verified coverage, lighting, sharpness and complementary-region cues to recommend supplemental views. An automatic selector should explicitly report exclusions and preserve the ability to review unique evidence outside the selected views. Prototype analyzing all usable photographs only after measuring marginal defect coverage, token costs and latency with exact admission. Keep the four-image cap, one-generation architecture and $0.06 analysis / $0.07 combined targets pending separate approval. [Scan triage](docs/cq51-scan-triage.md)

Alternate surface photos now have a dedicated local linkage and quality check. Inspect the no-generation result before submitting an analysis. Validate on real iPhone angles before interpreting defects or expanding the image limit. [Surface evidence validation](docs/cq5-surface-angle-validation.md)

The automatic alternate review ranks complementary visibility and usable detail locally, keeps manual override, and displays the final four-image-or-fewer plan before generation. Validate on representative iPhone images and reconcile resolution and centering signals with preserved originals before another paid test. [Evidence review](docs/cq5-automatic-evidence-review.md)

The CTO approved the automatic selection build for the isolated Preview. Next verify the exact image plan and optional override on iPhone without generation. [Owner evidence review](docs/cq5-automatic-evidence-review.md)

Review the staged upload migration and test the six-photo workflow on protected iPhone Safari before deployment. Verify exact bytes, interrupted upload recovery, scheduled expiry and the final four-image plan without generation. [Acceptance](docs/cq5-staged-upload.md)

The CTO confirmed the staging migration on the dedicated Supabase Preview project `kcealibcbvnplxpxttcz`, including pg_cron, permissions, duplicate prevention and a successful purge. Do not reapply the migration. The approved application revision is `2b242cec8fceab8da6d90a000c0e46238be73547`. Next, verify six-photo staging and interrupted-upload recovery on iPhone without generation. [Acceptance checklist](docs/cq5-staged-upload.md)

Vercel reported deployment success at the [immutable testing Preview](https://gempredict-live-3peyhj8le-gempredicts-projects.vercel.app).

After CTO-approved observation recovery deployment, verify owner diagnostics and preserved partial reports in the protected pilot. Keep grading withheld whenever observation validation discards evidence. Live generation requires separate authorization. [Observation contract](docs/cq5-observation-contract.md)

## Current engineering gate

GR3 response reliability precedes further feature development and paid testing. The CTO approved isolated Preview deployment after offline verification. Next comes live response reliability acceptance, followed by hybrid centering, defect severity calibration, and numerical grading. Preserve CQ3.1 capture, CQ4/CQ5 evidence and staged uploads. Resume live validation only after separate approval. [GR3 review](docs/gr3-response-reliability.md)

## After initial GR3 response acceptance

Initial live response delivery and Library saving passed. Investigate back-side automatic capture, unverified crop boundaries and grading contradictions using retained diagnostics and no-spend replays. Hybrid centering begins offline with independently supported border geometry. Defect severity calibration and numerical grading remain later milestones. [GR3 acceptance and centering investigation](docs/gr3-acceptance-hybrid-centering.md)

HC1 is implemented offline for CTO review. Next validate on varied, independently annotated front/back views and real-device manual review before considering deployment. Professional grading calibration and the CQ3.1 back capture diagnosis remain separate work. [HC1 review](docs/hc1-hybrid-centering.md)

GR4 now has offline qualitative severity and cumulative evidence controls. Collect authorized physical-card annotations, separately verified grader outcomes and readable current official standards before training or adopting scoring thresholds. Preserve the existing accepted capture workflow. [Calibration protocol](docs/gr4-defect-impact.md)

## GR5 offline numerical grading

The CTO confirmed HC1 is activated on protected Preview. GR5 now combines session-linked HC1 ratios, independently reviewed GR4 marks and the existing eligible grading interval. Next is CTO review of the experimental ceilings and collection of independently annotated professional outcomes. No live GR5 testing, deployment or adoption of numerical thresholds is authorized. [GR5 review](docs/gr5-preliminary-grading.md)

## GR5.1 integrated offline review

The HC1-enabled pilot code now contains a disabled-by-default independent evidence section alongside Gemini screening. The next gate is a professionally graded, hash-linked holdout with blind defect reviews. The current evidence can test experimental ceilings and abstention, but cannot establish an independent preliminary grade interval. [GR5.1 coverage and scope](docs/gr51-integrated-grading.md)

## Parallel market intelligence track

MI1 covers saved identity, naming evidence and exclusion diagnosis. MI2 covers authorized, independently qualified Raw and PSA 8/9/10 evidence. MI3 connects qualified price cohorts and explicit graded/raw break-even scenarios in the report. MI4 verifies end-to-end behavior on protected Preview under separate approval. GR6 PSA calibration remains open in parallel. [Milestones and acceptance criteria](docs/mi1-market-identity.md)

### MI2.1 marketplace activation and visibility

The capture pilot keeps its saved-report marketplace dashboard visible when a feature is unavailable. The sections explain Preview diagnostics, branch opt-in, provider configuration or saved-report identity issues. Chromium verified the saved-report rendering path and cohort selector with synthetic data and no provider requests. Live activation requires the existing branch-scoped Free Sales bindings and owner authorization. Current account attribution and effective Vercel settings still require an authenticated check.

### MI3 market search precision

The offline pilot supports exact-first eBay discovery, audited fallback and bounded automatic Card API windows for saved reports. CTO review precedes deployment and separately authorized live acceptance. Qualified transactions and approved rights remain prerequisites for valuation. [MI3 design and acceptance](docs/mi3-market-search.md)

### MI3.1 sold price contract correction

The offline pilot normalizes the CTO-verified Card API transaction enum and explains why amounts are unavailable. Verify the provider-reported display under separate owner authorization after review. Qualifying transactions, independent settlement evidence and commercial rights remain prerequisites for valuation. [MI3.1 review](docs/mi31-sold-price-contract.md)

MI3.1 is approved for isolated Preview acceptance. The next gate is one owner-run, separately authorized 30-day Recent Sales lookback for the existing Kevin McGonigle BCP-79 Reptilian Refractor PSA 10 report. Compare the provider-reported and unknown price states, identity mismatches, and commercial qualification independently. MI4 remains paused pending review.

### MI4 integrated valuation and grading economics

The offline pilot joins reviewed identity, existing condition and preliminary grading, eligible Raw/PSA samples and editable net-proceeds scenarios. Deployment awaits CTO approval. Commercial rights, independent transaction and printing evidence, valid fee inputs, and real cohort coverage gate live valuation. GR6 calibration and the accepted scanner baselines remain separate. [MI4 workflow and launch gates](docs/mi4-integrated-valuation.md)

### MI4.1 no-cost market workflow

The owner has deferred new paid subscriptions and recurring expenses until GemPredict’s commercial potential is validated. Continue with permitted, ephemeral owner research, explicitly labeled synthetic valuations and manual market assumptions. Keep the current REST adapters. Review exact-ID lookup and commercial activation only after contract, entitlement and rights verification and a separate owner decision. [MI4.1 workflow and provider findings](docs/mi4-integrated-valuation.md#mi41-no-cost-workflow)

### MI4.2 unified marketplace matching

MI4, MI4.1 and MI4.2 form one candidate for protected pilot Preview review. Browse discovery is more specific, and both feeds share strengthened saved-card identity checks. Manual economics and synthetic valuation remain available within the zero-new-recurring-expense policy. [Consolidated acceptance plan](docs/mi4-integrated-valuation.md#mi42-unified-marketplace-acceptance)

MI4–MI4.2 deployed together to the isolated Preview at `3398e952d7f4f3f2e5c194e385831353a24ac376`. Next verify signed-out protection, saved-report and grading preservation, and manual break-even. Live eBay relevance and Card API evidence checks require separate owner authorization. [Owner checklist](MASTER_HANDOFF.md#consolidated-mi4-owner-acceptance)

### MI4.3 saved-report continuity

The owner accepted improved eBay and Card API retrieval on `3398e952d7f4f3f2e5c194e385831353a24ac376` and reported loss of context in the standalone calculator. MI4.3 keeps the worksheet inside the report and preserves the active research session and inputs through Back, Forward, and Return to Report. Owner acceptance of the new flow awaits CTO review. Existing marketplace expiry and rights limits still apply. [Validation and acceptance](MASTER_HANDOFF.md#mi43-report-continuity)

MI4.3 refresh recovery is paused for a scope decision. A permitted next slice could reopen the saved report after Library sign-in, restore owner-scoped preferences and manual-only assumptions, and show that market results require an explicit new request. Retaining Free Sales rows across page exit is outside the existing terms. [Recovery boundary](MASTER_HANDOFF.md#mi43-refresh-recovery-boundary)

### MI4.3 scoped recovery and commercial follow-up

The pilot restores the current report and manual worksheet in the same tab after sign-in and ownership verification. Keep persistent authentication and commercially permitted marketplace caching as separate future commercial-readiness work. Persistent authentication needs a session lifecycle and revocation review. Marketplace caching requires written provider rights and approved account isolation, retention and deletion rules. The Preview Free tier remains session-memory only. [Acceptance](MASTER_HANDOFF.md#mi43-scoped-refresh-acceptance)

MI4.3 deployed to isolated Preview at `60e74a3585d5962511a304a40d2fbf4491e31f7c`. Owner acceptance now covers the integrated worksheet, in-report navigation, and authenticated same-tab refresh recovery. Persistent authentication and licensed marketplace caching remain deferred until commercial readiness. [Owner checklist](MASTER_HANDOFF.md#consolidated-mi43-owner-acceptance)

### UX1 unified saved-report experience

Owner live feedback accepted MI4.3. UX1 replaces the guided economics steps with an editable single-screen worksheet, a PSA 8–10 comparison, and an Advanced Options disclosure. Report links jump to condition, market evidence and economics. The first-party draft continues to recover the worksheet after sign-in. Persistent authentication and licensed marketplace caching remain deferred. [CTO acceptance](MASTER_HANDOFF.md#ux1-compact-grading-economics)

UX1 deployed to isolated Preview at `fa0f474977d06a5f38f91ce9f1bcd9f1247f4331` after reconciliation of the 834-to-828 transition. Owner acceptance of the compact worksheet and same-tab recovery is pending. The workspace proxy prevented independent signed-out confirmation. [Immutable Preview](https://gempredict-live-kluzgfhsn-gempredicts-projects.vercel.app) · [Coverage reconciliation](MASTER_HANDOFF.md#ux1-regression-reconciliation)

### UX2 customer interface design review

The CTO accepted UX1 after owner testing. UX2 proposes a shared Home, Scan and Collection shell, report-context Market and Economics tabs, and a separate protected Owner Tools surface. An offline prototype is available for owner review before any application redesign. Existing engines, licensing restrictions and MI4.3 recovery remain the integration baseline. [Design and review flow](docs/ux2/README.md)

### Downloadable mobile app direction

GemPredict is intended to become a downloadable iOS and Android subscription app. UX2 should validate a phone-first navigation shell and card-specific report flow that can carry into both platforms. Keep camera acquisition behind a replaceable capture boundary and retain the shared backend for accounts, reports, analysis, marketplace eligibility and entitlements. Native implementation and subscription activation are deferred. Persistent authentication and licensed marketplace caching remain future commercial-readiness work.

### CP1 2027 commercial product plan

Proposed approval sequence is customer UX and professional grading evidence intake in parallel, followed by qualified market evidence and economics, first-party collection management and submission tracking, then commercial readiness. Keep the working website and all three UX2.1 designs. The web track should reuse accepted runtime components. The native iOS and Android track shares backend services and remains a design and contract effort until separately authorized. Validation targets and spend boundaries are defined per milestone. [Consolidated plan](docs/cp1-2027-commercial-plan.md)

### CTO-approved 2027 sequence

CP2 web experience and GR6 calibration preparation run in parallel. Follow with exact identity and qualified markets, eligible economics, collection and submission tracking, beta demand validation, native development and commercial subscription readiness. Use CP1 acceptance gates, updated GR6 sample stages and the dated research as inputs for later reviews. [Research and milestones](docs/cp1-2027-commercial-plan.md#cto-research-reconciliation)

CP2 is on isolated Vercel Preview at `5a8ced31f57fb5c775b8b152e5f7e9678a47bba1`, pending owner protection confirmation and mobile acceptance. GR6 is at offline intake preparation. [Immutable Preview](https://gempredict-live-a7983smmw-gempredicts-projects.vercel.app) · [GR6 checklist](docs/gr6-psa-intake.md)

### CP2 Preview alignment

Full pilot parity is blocked by the exact CP2 revision's branch checks and unverified Vercel bindings. Preserve the existing pilot and database. Verify owner-side protection and bindings before reviewing a narrow eligibility revision. No paid acceptance is authorized. [Consolidated checklist](docs/cp2-preview-alignment.md)

### CP2 on the accepted pilot branch

The previous CP2 configuration-alignment proposal is superseded by local integration into the existing pilot branch. The CTO reviews that candidate before any push. Follow with mobile acceptance on the approved protected deployment and continue GR6 offline intake. [Integration handoff](MASTER_HANDOFF.md#cp2-integrated-pilot-review)

The integrated CP2 pilot deployed at `354b97799ed77a672eb041715e8a9dae97e144b6`. Await no-spend owner acceptance before further work. The accepted UX1 rollback and all three UX2.1 design concepts remain available. [Integrated Preview](https://gempredict-live-hfj9gojl6-gempredicts-projects.vercel.app) · [Acceptance checklist](MASTER_HANDOFF.md#integrated-cp2-owner-acceptance)

### GR6 calibration review

With CP2 usability accepted, prepare 30–50 development cards and a separate holdout. Start with offline intake and reuse eligible historical predictions. Review a bounded six-request activation proposal after verified intake, pricing and spend admission. Preserve the integrated pilot, scanner and existing grading rules. Native mobile remains a separate track. [Intake and acceptance](docs/gr6-psa-intake.md)

### GR6, GR7 and GR8 consolidated offline package

Review the protected intake candidate, qualify retained PSA outcomes, and use centering axis comparisons and withholding classifications to guide evidence-led refinements. Keep live work deferred until the existing price and token admissions and a bounded tranche receive approval. [Intake and follow-up](docs/gr6-psa-intake.md#protected-preview-intake-and-eligibility)

### Parallel calibration and collector economics

GR6 is deployed on the existing pilot at `63552817197e0ae59c9ca2faadc3287422cc89ce`. Collect prospective raw front/back photos ahead of PSA submissions and lock blind assessments before recording verified outcomes. Keep this workstream open while advancing exact-card matching, compatible qualified-sale cohorts and eligible economics imports offline. Keep manual inputs and labeled synthetic scenarios available while commercial data rights are unresolved. [Preview](https://gempredict-live-r7eppu2d1-gempredicts-projects.vercel.app) · [Market and economics acceptance gates](docs/mi4-integrated-valuation.md#consolidated-market-intelligence-and-grading-economics-preparation)

MI5 and MI6 provide the offline report comparison and worksheet integration. Commercial activation requires written rights, exact variant and transaction proof, and authenticated delivery of eligible samples. Run GR6 independently while those gates are resolved. [MI5 and MI6 release candidate](docs/mi4-integrated-valuation.md#mi5-and-mi6-release-candidate)

Evaluate direct eBay Marketplace Insights access, EPN affiliate participation and authorized historical-data licensing in parallel. Validate rights and sample quality before considering a standalone provider-reported market estimate. Continue GR6 calibration and preserve strict independent settlement requirements for qualified sales and automated grading economics. [Acceptance gates](docs/mi4-integrated-valuation.md#parallel-commercial-opportunities)

MI5 and MI6 are on the isolated pilot Preview at `a6ca0a55e7d2198efb215c5f6e7500ccae1512c8`, pending owner acceptance. The estimate proposal remains separate from deployment, and GR6 remains active in parallel. [Immutable Preview](https://gempredict-live-ke4bc09ox-gempredicts-projects.vercel.app)

### APP1 native mobile foundation

MI5 and MI6 owner acceptance is complete. Start the separate Expo/React Native client with the three UX2.1 concepts, native navigation, local camera review and the existing manual worksheet arithmetic. Next validate device capture and secure Library access, then move through scoped native submission, report parity and private beta. Estimate 24–38 engineering hours after APP1 for an early read-only feedback beta, or 70–108 hours for a closed-loop native beta. Signing access, licensing, store review and live acceptance remain separate gates. Plan exact-printing historical sales charts and account-scoped collection performance charts once their evidence and display rights are established. GR6 and eBay partnership work proceed independently. [Architecture, estimates and acceptance gates](docs/app1-native-foundation.md)

Use the consolidated five-checkpoint sequence for native delivery: foundation, devices and accounts, capture to report, collector workflow and private beta, then subscriptions and launch readiness. Remaining estimated engineering work is 70–108 hours to closed-loop beta and 96–152 through launch readiness, excluding review queues and unresolved commercial rights. Model subscription economics against full-use allowances and measured AI cost before any pricing decision. [Five checkpoints and forecast](docs/app1-native-foundation.md#five-launch-checkpoints)

### APP2 device and account validation

Run the synthetic native build on an SDK-matched phone first. Then enable the existing dedicated Preview Library as a read-only native connection and verify secure session storage, account isolation and reopening of web-saved reports. Keep analysis off until a separately approved native Preview submission passes parity and the same spending gates. The focused remaining path is 26–47 engineering hours to closed-loop beta or 42–74 through a limited subscription launch. The broader APP1 estimate remains the reference for full parity and commercial scope. [Device and Library plan](docs/app2-device-and-library.md)

### APP3 native report and scan integration

APP3 connects the native capture rehearsal and owned Library reports to native report, market and economics views. The existing grading handler is exercised offline with native-format multipart and mocked responses. Combine APP2 and APP3 owner checks on iPhone and Android before authorizing a live native submission. Remaining focused estimates are 22–40 engineering hours to closed-loop private beta and 38–67 through limited subscription launch readiness. GR6 and commercial data licensing remain parallel. [APP3 estimate and acceptance](docs/app3-native-integration.md)

### APP4 commercial foundation

The isolated commercial simulator adds Free, Collector and Pro, server-side allowance and spend reservation, authoritative restoration and sandbox account deletion. Physical acceptance and native submission authorization remain the critical path to closed-loop beta at 22–40 engineering hours. The focused subscription launch estimate is 35–62 hours including approved store verification and account lifecycle work. Keep real billing, financial recommendations and licensed provider activation gated. [Commercial plan and forecast](docs/app4-commercial-foundation.md)

### APP5 private beta gates

Run the owner’s iPhone and Android session with the source kit. With invite/access and privacy checks completed, start a small synthetic cohort before inviting the full 10–20. Gate closed-loop native beta on approved Preview authorization, durable idempotent admission and current cost verification. Defer live billing and licensed market activation. The focused estimates remain 22–40 engineering hours to closed-loop beta and 35–62 through limited subscription readiness. [Acceptance and measurable targets](docs/app5-private-beta.md#proposed-readiness-targets)
