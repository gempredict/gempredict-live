# GemPredict master handoff

[Product vision](PRODUCT_VISION.md) · [Current status](PROJECT_STATUS.md) · [Decisions](DECISIONS.md) · [Roadmap](ROADMAP.md)

- **Accepted capture:** CQ3.1 `8f2ed919e55778a7a58b91c413217ce2beb0170d`. CQ3 image-quality rollback `216b1a1b938ed59cca427a382f57db2de33d79a3`. Preserve acquisition and full-resolution local downloads.
- **Accepted CQ4 technical path:** `1f5da147f8f051bc30a571365eea89fac9a71d62`. Owner-reported scan `be0c5158-fe4b-40a8-86fb-78fe44796735` included both supplemental crops, eight apparent corners and edges each, and limited surface observations on both sides. Estimated $0.0547 and 17.32 seconds. Technical acceptance is recorded separately from numerical grading acceptance.
- **Grading blocker:** The proposed PSA 8–10 was withheld. The scan export was unavailable here. Get the existing redacted export and compare the server, normalized and final ranges before changing any rule. Pokémon was selected instead of Sports; the category affects identity and downstream routing, and the direct grading gate is category-independent.
- **Next CTO review:** Owner-only grading diagnostics if retained evidence cannot identify the gate, one-generation category mismatch handling, local hybrid centering, and optional alternate-angle CQ5 feasibility. [Evidence, architecture and acceptance criteria](docs/grading-reliability-cq5-feasibility.md)
- **Restrictions:** Preserve historical reports, Gemini spending admission, approval boundaries, independent identity/market/financial gates and provider data rights. Any paid call, scanner change or deployment needs separate authorization.

## GR1 update

The CTO's CQ4 export review resolved the earlier stage ambiguity. Gemini reported `limited_resolution` on a valid 1920 × 1920 pair. The range first disappeared at server photo-coverage evaluation. Optical cause remains unresolved. The local GR1 implementation supplies bounded evidence codes and blocks mismatched category routing, preserving the accepted capture, CQ4 crops and single-generation costs. Hybrid centering and CQ5 remain offline or feasibility work. [GR1 review](docs/gr1-grading-reliability.md)

## GR1 deployment and CQ5 prototype

GR1 commit `27ec1e6aa5c2bc289c70c86ff7a4f62cf6ee2caf` was deployed to the [immutable pilot Preview](https://gempredict-live-q1xrpshiq-gempredicts-projects.vercel.app). Vercel reported success. The workspace proxy blocked independent verification of the signed-out challenge.

CQ5 remains local on `prototype/cq5-surface-inspection`. It offers an optional side-specific alternate-angle photo without modifying CQ3.1 capture. A locally verified crop occupies only that side's supplemental slot. Resolution and sharpness cues stay diagnostic. Keep the commercial targets and existing hard admission guard. [Prototype and device acceptance plan](docs/cq5-surface-prototype.md)

## CQ5.1 and GR2

Local pilot review only. One primary and two optional capture slots per side are available. One explicitly chosen alternate per side may replace its CQ4 crop. GR2 evidence is experimental and uncalibrated. No grading, pricing or provider changes were authorized. Review offline results and seek separate iPhone or paid validation approval. [Review](docs/cq51-gr2-review.md)

CQ5.1 and GR2 owner acceptance is prepared at approved commit `282c8cf3b63954e865eac182a78d31a171914b92`. Effective Preview flags and the real iPhone workflow need verification before one separately approved Harper scan. Preserve the four-image cap. [Owner checklist and budget scenarios](docs/cq51-harper-acceptance.md)

Vercel reported success for the approved commit at the [immutable CQ5.1 and GR2 Preview](https://gempredict-live-4sgt392v9-gempredicts-projects.vercel.app). The workspace proxy blocked the direct signed-out check and Vercel management API. Verify protection and the effective branch-scope flags before using private photos. These documentation updates are local to preserve the approved deployment SHA.

## CQ5.1 live scan triage

Owner-reported scan `15a910a3-f65a-4c91-9b49-c5b54d3de085` used two primary crops, withheld for `concern_invalid`, and estimated $0.079 / 35.2 s. Existing raw diagnostics and saved content were unavailable. Local changes distinguish alternate submission from crop rejection, trace GR2 through the report and Library status, and align known concern codes with safe abstention. Keep the four-image cap and all current safeguards. No deployment or paid rerun. [Evidence and follow-up](docs/cq51-scan-triage.md)

Alternate surface validation now uses locally linked regions rather than the CQ4 full-outline requirement. The owner sees inclusion or exclusion before generation. CQ4 primary crops remain the fallback, and the accepted capture and grading rules remain intact. [Offline replay and preflight](docs/cq5-surface-angle-validation.md)

## Automatic alternate evidence review

Local implementation after `5294dc83e23c49f084995fa2c25764bf359a62a7`. Any available alternate triggers no-generation selection and an explicit image plan. Owner override requires a fresh review. Preserve the four-image cap, scanner and grading/spending controls. Scan `14415999-0f09-4cdb-94ea-b685feb897b9` lacks retained evidence in the workspace. [Investigation and offline behavior](docs/cq5-automatic-evidence-review.md)

Automatic alternate selection is CTO-approved for the isolated pilot deployment. The no-generation plan lists both primaries and any supplemental image, with automatic/manual/fallback rationale and visible exclusions. Verify the sign-in challenge and existing scoped pilot flags before testing with private photos. No live analysis is authorized by this deployment. [Validation](docs/cq5-automatic-evidence-review.md)

## CQ5 staged upload review

Local fix for the combined upload defect after `3c7aa5c7ac4446d6851a748268d2e6d9671f27ef`. Use the existing Preview Supabase database with a reviewed service-only staging migration and purge. No hosted schema or settings changed. The browser preserves original files in the active tab and resumes only missing slots; no new compression, grade change or additional provider image is introduced. [Implementation, measured bytes and acceptance](docs/cq5-staged-upload.md)

## Staged upload deployment approval

The CTO applied the staging migration to dedicated Supabase Preview project `kcealibcbvnplxpxttcz` and verified pg_cron, RLS, service-role permissions, duplicate prevention and deletion of a test record. Do not reapply the migration. Only commit `2b242cec8fceab8da6d90a000c0e46238be73547` was approved for the isolated pilot deployment. The next owner test is no-generation Safari acceptance. These handoff updates remain local to preserve the exact deployment revision.

Vercel reported deployment success at the [immutable testing Preview](https://gempredict-live-3peyhj8le-gempredicts-projects.vercel.app). The workspace proxy blocked direct verification of the signed-out challenge.

## Observation contract recovery

Local CTO review after staged-upload scan `6e7cc9dc-e404-4c59-816c-fa7796454357`. The exact provider field remains unknown. Owner-only row validation diagnostics and bounded condition recovery are tested offline. Recovered reports withhold the numerical grade. [Contract and regression evidence](docs/cq5-observation-contract.md)

The CTO approved isolated Preview deployment of the observation-contract correction. The prompt, provider row shape and local bounds were audited together. The provider schema deliberately omits local size bounds to stay compact. No scanner, staging, four-image cap or spending-control changes were included. [Observation contract](docs/cq5-observation-contract.md)

## GR3 Preview and acceptance

The latest live response stopped at `identity_alternative_length` after excluding an overlong observation. The approved GR3 implementation recovers bounded optional identity fields, diagnoses experimental defect rejections and preserves valid evidence and existing grade safeguards. The diagnostic reconciles $0.074044 from 5,676 input tokens at $4/M and 2,567 billable output tokens at $20/M. Separate thinking usage is unknown. Next comes live response reliability acceptance under separate spending authorization, followed by hybrid centering, defect severity calibration, and numerical grading. [Rule audit and regression scope](docs/gr3-response-reliability.md)

## GR3 initial live acceptance and next evidence

Scan `c532b8cf-b5f4-4461-9436-3232bf6337ad` delivered 22 compact observations, normalized two defects and saved successfully. Generation took 19.410 seconds and the estimate was $0.047292. Keep the CQ3.1 baseline frozen. The minimum remaining evidence is the three side-specific scanner traces, matching frozen photos, and grading coverage and scope fields from the existing scan export. Crop and auto capture share verification code, but a common live fault is unconfirmed. Offline centering correctly withheld results on four real views with verified outer edges and unsupported printed borders. [Trace and next evaluation](docs/gr3-acceptance-hybrid-centering.md)

## HC1 isolated prototype for CTO review

HC1 interprets design references in the existing Full Analysis generation and measures comparable borders in a separate OpenCV rectified view. Manual review is tied to the exact prepared image. Report measurements remain session-only and cannot affect grading. Three owner-only codes now distinguish the earlier inconsistent-evidence branches. The synthetic calibration seed has no professionally graded examples. CQ3.1 back-side automatic capture remains a separate open defect pending scanner traces. No deployment or live tests occurred. [HC1 architecture and acceptance](docs/hc1-hybrid-centering.md)

## HC1 publication and GR4 offline handoff

HC1 commit `0af80fdad7a66fe34eae9a38ca3b085f8043ab94` was pushed to the existing pilot branch and Vercel reported success for that exact non-Production deployment. The workspace cannot reach Vercel management or independently check the signed-out challenge. Scoped activation requires a Preview-only `GEMPREDICT_HC1_CENTERING_PILOT=true` Vercel binding specifically for `feature/gemini-capture-pilot-cp2` and a Preview redeploy of the same commit if the binding is added after the build. GR4 is local on `prototype/gr4-defect-impact`, with an offline qualitative framework, illustrative 1–10 examples and a grader-specific calibration protocol. No numerical scoring is enabled. The back-side auto capture issue remains open pending scanner diagnostics. [Immutable Preview](https://gempredict-live-8fpfrkozz-gempredicts-projects.vercel.app) · [Vercel deployment](https://vercel.com/gempredicts-projects/gempredict-live/AuXT1n6kB6MDRKUPiMmTfoTDwEPR) · [GR4 framework](docs/gr4-defect-impact.md)

## GR5 preliminary numerical grading review

The CTO confirmed successful HC1 activation and verified Preview protection. Local branch `prototype/gr5-preliminary-grade` adds an offline engine that can only narrow an eligible overall range. It reports linked centering, defect limits, cumulative effects and specific reasons to withhold. The rules are experimental and remain outside the application. CQ3.1 capture, provider integrations and existing safeguards remain authoritative. The back-side capture defect stays open independently. [GR5 design and tests](docs/gr5-preliminary-grading.md)

## GR5.1 integrated grading and calibration

GR5.1 adds the independent evidence section to the HC1 pilot build under the additional disabled-by-default `GEMPREDICT_GR51_GRADING_PILOT` gate. The existing Gemini grade and saved reports remain separate. Offline reviewed packets can support experimental upper limits, with no independent range until a defensible lower bound is calibrated. The benchmark contains three historical scan summaries and zero professionally graded holdout references. Preserve the accepted scanner and spending safeguards. Do not activate or run paid acceptance before CTO review. [GR5.1 handoff and calibration plan](docs/gr51-integrated-grading.md)

## MI1 through MI4

MI1 is local on the existing isolated pilot. Phantasmal Flames PFL is backed by pinned TCGdex set and card sources for Meowth and Mega Lopunny ex. Existing matching photos and reviewed text can drive an owner-reviewed market proposal with no new Gemini call. Obtain redacted retained evidence before claiming exact live causes for the three scans. The Card API research candidates cannot support financial calculations without independent evidence and rights. Continue MI2 qualified sales, MI3 unified report economics, and MI4 controlled acceptance alongside open GR6 PSA calibration. [Review and acceptance criteria](docs/mi1-market-identity.md)

## MI2 authorized submission withheld at preflight

The CTO authorized one saved Kevin McGonigle BCP-79 Reptilian Refractor PSA 10 Recent Sales submission, up to two Card API requests, 40 returned rows and $0.00 incremental spend. Vercel's GitHub deployment record reports success for MI1 commit `74d56f4ef5ffec6d3de259a56ccab3617c53f4fd`. The workspace proxy returned HTTP 403 to the CONNECT request before reaching Preview, so the signed-out protection challenge was not verified. The current Free Sales entitlement and remaining quota could not be inspected through authenticated provider access. The retained provider contract documents quota response headers, not the account's current balance. The submission was withheld before provider contact. Zero requests and $0.00 spend. No candidate results, rejection reasons, verified transaction prices, dates, sample size or median were obtained. Pending evidence is the authentication challenge on the immutable host and an authenticated current Free Sales entitlement and quota reading. No code or matching safeguards changed. [Immutable Preview](https://gempredict-live-m9plfsa7k-gempredicts-projects.vercel.app)

### MI2 owner verification and execution access

The CTO subsequently confirmed the immutable Preview shows its Vercel authentication challenge and supplied authenticated dashboard evidence of a Free plan and zero recorded Sales requests today and over the last 30 days. The approved Kevin McGonigle PSA 10 submission remains unexecuted. This workspace received an outbound proxy CONNECT 403 before reaching the deployed Preview or Vercel management and has no authorized owner session for the saved report. The server adapter uses the Sensitive `THE_CARD_API_KEY` binding through the `x-market-api-key` request header. The effective binding and its account association remain unverified. No credentials were retrieved or changed.

Prior marketplace HTTP 200 responses cannot establish successful sales calls or account attribution. The active-listing route is eBay, while the Recent Sales handler can return a 200 lookback envelope containing failed, empty or unsearched windows. Correlate the prior request's route, per-window status, rows, Sales quota headers and timestamp with the provider dashboard. Verify the branch-scoped binding's account association through provider/Vercel metadata or provider support without exporting the key. The zero-usage discrepancy remains unresolved. No request, spend, candidate results or market statistics from this attempt.

### MI2.1 saved-report marketplace visibility

The MI1 homepage hid the whole dashboard if the Free Sales flag or the diagnostics deployment check failed. The Card API key is separately checked on submission. The flags and bound credentials on live Preview remain unverified because Vercel management returns a proxy CONNECT 403 here. MI2.1 exposes the two market sections and all four cohorts on the isolated pilot even when configuration is incomplete. The UI shows the specific missing gate and withholds the corresponding request button. Existing API gates and eligibility rules remain authoritative. No credentials are sent to the browser.

Chromium opened a synthetic historical saved report with ready and missing-key server states. Both branches rendered eBay and Recent Sales and Raw/PSA 8/9/10, with the missing-key reason visible where applicable and zero calls to Predict or marketplace routes.

On Vercel, keep `GEMPREDICT_CARD_API_FREE_PILOT_ENABLED=true` and the existing Sensitive `THE_CARD_API_KEY` scoped to Preview and `feature/gemini-capture-pilot-cp2` only. Preserve existing Preview Scan Diagnostics enablement and its owner/signing bindings. Verify the authentication challenge on the new immutable deployment, sign into the Library, open the saved report and inspect readiness. Rebuild the same commit after a Preview environment change. Do not run a sales request as part of configuration verification.

Vercel GitHub deployment `8949677309` reports success for Preview commit `3a63f2a3b693e85e20822ff9808e01bc5699ae9f`. The workspace proxy blocked direct inspection before reaching Vercel. Protection and the effective Free Sales configuration for this immutable URL are pending owner-side confirmation. No configuration changes or provider requests were made. [MI2.1 immutable Preview](https://gempredict-live-nmvl2mvah-gempredicts-projects.vercel.app)

### MI3 precision and automatic lookback

The owner confirmed MI2.1 connectivity. MI3 is local on the capture pilot. Saved-card fixtures cover Kevin McGonigle, Meowth and Mega Lopunny ex. The four historical empty McGonigle windows lack retained provider receipts. Outbound filters and per-window outcomes are now available for review. The existing matching, spending and grading safeguards remain authoritative. No new generation, live marketplace request or deployment occurred. [MI3 results and limits](docs/mi3-market-search.md)

### MI3.1 sold price contract

Owner-reported MI3 results were 17 retrieved, 14 identity-compatible and zero displayed amounts. The local correction maps winning_bid to auction, list_price to fixed price, and retains accepted_offer. Supported confirmed amounts are labeled provider-reported and settlement-unverified. Missing or unconfirmed amounts and unsupported outcomes are distinct. An apparently exact Reptilian PSA 10 title can still have unknown attributes and cannot independently verify the physical printing. No qualification, rights or spending safeguards changed. Direct official docs and OpenAPI access were blocked here; the CTO-verified enum and prior contract underpin this offline review. No deployment or provider requests. [MI3.1 review](docs/mi31-sold-price-contract.md)

### MI3.1 deployment and owner acceptance

Deploy only approved commit `3ea63ecbabcf4131f7b43599e0b67ff7caf57485` to `feature/gemini-capture-pilot-cp2`. Existing Preview settings and restrictions are retained. This handoff update stays local to preserve the exact deployed revision.

Before the owner-run acceptance, verify the signed-out challenge on the immutable host and use the existing Library sign-in and Preview Scan Diagnostics session. Reopen the saved Kevin McGonigle 2025 Bowman Chrome Prospects BCP-79 Reptilian Refractor report. Confirm that identity and any already documented copy serial. Select PSA 10 and 30 UTC days, with price filters empty. One explicit Recent Sales submission can process up to ten three-day windows, 20 rows each, through the existing quota and cooldown controls. The prior two-request approval does not cover this longer acceptance. Require separate owner authorization for the full bounded Free Sales lookup before submission. Stop if Free entitlement, available quota or the zero-spend condition cannot be confirmed. No new photos or generation are needed.

Check actual window status and quota, including partial coverage and stop reasons. Keep confirmed provider-reported final amounts labeled settlement-unverified. Keep missing or unconfirmed amounts and unsupported outcomes visibly separate. Review conflicts for wrong number, parallel or grade as identity mismatches, and missing evidence as possible matches. Commercial restrictions are independent and block valuation even where a price is displayed. Record only permitted aggregate counts, stop reasons and qualification findings. Free-tier rows remain ephemeral. Do not add prices to saved reports or start MI4.

Vercel reported success for non-Production Preview deployment 8966515625 and exact commit `3ea63ecbabcf4131f7b43599e0b67ff7caf57485`. The signed-out probe was blocked by the workspace proxy before reaching Vercel, so independent protection confirmation is pending. No branch configuration changes or provider requests were made. [Immutable MI3.1 Preview](https://gempredict-live-akylbnxd1-gempredicts-projects.vercel.app)

### MI4 integrated valuation

MI3.1 sold-price retrieval was owner-accepted. MI4 is local for CTO review and reuses the existing saved report, qualified-sale summary and break-even calculator. It separates strong title evidence, possible matches, mismatches and independent comparisons. Explicit Base Chrome, Blue Geo and X-Fractor cannot qualify for a Reptilian target. No live valuations were populated. Synthetic McGonigle, Meowth and Mega Lopunny ex scenarios verify medians and grade-specific unit economics without probabilities. Preserve CQ3.1/CQ4/CQ5, GR3, HC1 and GR5.1. Continue GR6 professional calibration and obtain licensed, independently qualified market evidence before launch. [Current workflow, acceptance and remaining launch requirements](docs/mi4-integrated-valuation.md)

### MI4.1 operating policy

No new paid subscriptions or recurring expenses until the owner validates GemPredict’s commercial potential. Use saved reports and their in-report manual PSA scenarios, open the separate synthetic worksheet when needed, and keep permitted Free Sales research temporary and owner-only. The TypeScript SDK is a contract reference. MCP and exact-ID calls are deferred pending verified scope, quota and rights. Future commercial activation remains optional for development and requires separate approval. [Research, workflow and activation gates](docs/mi4-integrated-valuation.md#mi41-no-cost-workflow)

### MI4.2 handoff

Prepare one protected Preview release containing MI4, MI4.1 and MI4.2 after CTO approval. Reopen McGonigle, Meowth and Mega Lopunny ex reports, inspect evidence separation and verify the manual and synthetic scenario paths. Keep existing branch-scoped authorization and observe the zero-new-recurring-expense policy. Obtain separate authorization for live marketplace calls. [Workflow, API boundaries and acceptance steps](docs/mi4-integrated-valuation.md#mi42-unified-marketplace-acceptance)

### Consolidated MI4 owner acceptance

1. Open the immutable Preview in a signed-out browser and confirm Vercel requires sign-in. Then sign in to My Card Library and reopen Kevin McGonigle BCP-79 Reptilian Refractor, Meowth 106/094 and Mega Lopunny ex 128/094. Compare each with its existing saved identity, condition findings and grading result or withholding status. Opening a report should issue no Gemini or marketplace request.
2. Under Grading economics, verify the manual worksheet opens and the synthetic example opens separately. For a USD check, use $100 raw gross, 10% selling fees for both routes, $25 grading and explicit zero for other costs. Raw net should be $90 and graded break-even gross $127.78. Hypothetical PSA 8/9/10 resales of $110/$130/$180 should yield differences versus raw of −$16, +$2 and +$47. Reopen the saved report to verify its historical findings stay intact.
3. After separate live marketplace authorization, confirm reviewed identities and the requested Raw or PSA cohort before searching. Inspect McGonigle for Reptilian Refractor and exclude explicit Base Chrome, Blue Geo /150 and X-Fractor conflicts. Check Phantasmal Flames and the complete collector numbers on both Pokémon reports. Wrong PSA grade or grading company is a mismatch, and missing grade or printing evidence remains unresolved.
4. Verify eBay shows fixed asking prices and The Card API separately shows provider-reported final prices or unknown amounts. Check mismatch reasons, date coverage and whether amounts are settlement-unverified. Free-plan results should stay out of saved reports, qualified valuation summaries and calculator imports.

Vercel reported success for Preview deployment `8975586717` of exact commit `3398e952d7f4f3f2e5c194e385831353a24ac376`. The workspace proxy blocked the signed-out probe before it reached the Preview. Verify the authentication challenge before using saved reports. Documentation stays local so the published pilot branch retains the exact approved release SHA. [Immutable testing Preview](https://gempredict-live-3t7vj9xsl-gempredicts-projects.vercel.app) · [Vercel deployment](https://vercel.com/gempredicts-projects/gempredict-live/5uq5Qxkx3Dg8bFYazmQ3kGn4u9eb)

### MI4.3 report continuity

The owner confirmed improved marketplace retrieval on `3398e952d7f4f3f2e5c194e385831353a24ac376`. The standalone practice calculator starts blank by design, and its home link leaves the active document. The report now has a prominent context-specific worksheet action and a Return to Report control. The same mounted report retains reviewed identity, cohort, lookback, ephemeral results and worksheet inputs during in-report navigation. Back and Forward control the in-report worksheet view. The worksheet carries the original card, parallel and supported photo-grade context, and offers only qualified completed-sale inputs when available. Manual inputs and research results stay outside saved report snapshots. The separate synthetic worksheet remains available.

Closing the report, signing out or leaving the page ends the temporary research view. Existing owner authorization and evidence expiry still apply. A reload or genuine page navigation requires reopening the saved report. No temporary sales rows or calculator state are written to browser storage or Supabase.

The $150 and $198 Reptilian listings were owner-reported. The retained workspace does not contain their exact titles or row evidence, so the reason for the live label difference is unverified. The strong-title test requires year, set, subject, collector number, parallel and cohort evidence in the title plus no conflicts. Price does not affect the label. The identity disclosure now identifies which title signals are absent or unresolved. Compare the two original title and evidence disclosures at the next authorized owner review.

Mobile Chromium at a 390 px viewport used synthetic Library sign-in, report and marketplace responses with the real Library, report and worksheet components. It verified selecting PSA 10 and a 30-day lookback, explicit mocked searches, preserving the visible result and manual price through Back, Forward and Return, and reopening the report without new marketplace or Gemini requests. Owner acceptance should repeat those steps with an existing saved report. Obtain separate authorization before requesting any live market data.

### MI4.3 refresh recovery boundary

The reviewed Card API Free contract permits in-memory owner evaluation and excludes storing API responses in client storage or a durable cache. The Market Dashboard clears responses and aborts in-flight requests on page exit. The Library uses Supabase Auth with `persistSession: false`. Full recovery of marketplace rows after refresh or page exit conflicts with the current rights and architecture. Implementation stopped before any runtime change.

A reduced scope can restore the saved-report pointer and owner-entered preferences after successful Library authentication and a fresh ownership check. A future implementation should scope drafts to the authenticated owner and report, expire them, clear them on sign-out, and exclude provider-derived prices, rows and continuation tokens. On restore, show that market results require a new explicit request and issue no automatic marketplace or Gemini call. This option requires CTO agreement on the reduced scope. Mobile refresh and expiration tests remain outstanding.

### MI4.3 scoped refresh acceptance

CTO approved the reduced scope described above. On the same tab, open a saved report, select PSA 10 and 30 days, enter manual costs and move to the second worksheet step. Refresh and sign back in. Check that the Library reopens the original saved report after ownership verification, retains the existing identification and grading, and restores the selected values and worksheet position. Market rows are unavailable after refresh and the dashboard explains how to request them explicitly. Back and Forward in the active report retain the current in-memory workflow.

Switch accounts, sign out, or advance beyond the 30-minute draft expiry and verify the prior draft cannot reopen. Tab session storage supports refresh and same-tab return, subject to browser behavior. A new tab or a closed browser session may have no draft. The saved report itself remains in the Library. Persistent authentication and commercially licensed marketplace caching remain future commercial-readiness work.

The 390 px mobile Chromium replay used synthetic responses with the actual Library and report components. Refresh after sign-in restored the report, PSA 10, 30 days and the manual fee at the saved step. The replay also verified account isolation, expiry, sign-out and zero automatic provider requests. No live data was used.

### Consolidated MI4.3 owner acceptance

1. Open the immutable Preview URL in a signed-out browser and confirm Vercel requires authentication. Sign into My Card Library. Reopen an existing report, such as Kevin McGonigle BCP-79 Reptilian Refractor. Confirm card number, parallel, identity evidence, condition findings and the saved grade or withholding reason are intact.
2. Select PSA 10 and a 30-day lookback in Market Intelligence. Open **Open grading economics for this card** within the same report. Confirm that the worksheet shows the card and applicable grading context. Use $100 raw gross, 10% selling fees on both routes, $25 grading, and confirm all other costs are zero. Verify $90 raw net and a $127.78 graded break-even. Leave the worksheet on the economics results step.
3. Use browser Back, Forward and **Return to Report**. Confirm the same report, cohort, lookback, and manual inputs remain. If live marketplace research has been separately authorized and results are already loaded, verify those results remain visible within their active retention window. The offline replay covers this case with synthetic rows.
4. Open the worksheet again and refresh the browser tab within 30 minutes. Sign into the same Library account. Verify the report reopens after its ownership check and restores the worksheet step, assumptions, cohort and lookback. Previous market rows should be absent and the dashboard should explain that market data requires an explicit new request. Do not request market data without separate authorization.
5. Confirm sign-out or draft expiry stops automatic reopening and that another account cannot restore the previous draft. The original saved report remains in its owner's Library.
6. During report opening, worksheet navigation, and refresh recovery, verify no calls to `/api/active-market-pilot`, `/api/card-sales-pilot`, or `/api/predict`. Normal Library sign-in and authenticated saved-report reads are expected. Keep the test in the same tab for draft recovery.

Vercel reported success for Preview deployment `8985520049` of exact commit `60e74a3585d5962511a304a40d2fbf4491e31f7c`. The workspace proxy denied the signed-out probe before it reached Vercel. Verify the authentication challenge before opening saved reports. This documentation stays local to preserve the approved deployed revision. [Immutable Preview](https://gempredict-live-8cvz31zjv-gempredicts-projects.vercel.app) · [Vercel deployment](https://vercel.com/gempredicts-projects/gempredict-live/HuGvQTJ4mJha36xuqfHZEBNjovZH)

### UX1 compact grading economics

Owner live feedback accepted MI4.3. The saved-report journey now offers section shortcuts while leaving condition, identity provenance, and marketplace methodology available in their existing disclosures. Grading economics opens within the report and carries the card identity, proposed parallel, and existing photo assessment when supported. The default view shows raw net, graded break-even, and editable PSA 8–10 scenarios. Advanced Options holds optional expenses, acquisition cost, batch allocation, published PSA references, lower grades, lifetime profit, and ROI.

The $25 grading and 10% selling fees are opt-in USD examples. They fill blanks only. Blank optional expenses count as zero in the worksheet, as explained on screen. Core prices and fees still require valid inputs. Existing engine calculations, qualified-sales gates and Free Sales restrictions apply. Recovery preserves manual inputs, opted-in starters, and Advanced Options position within the existing tab draft. On older drafts, the removed step number is no longer needed because the inputs and comparison appear together.

Mobile Chromium at 390 px verified $90 raw net and $127.78 graded break-even for $100 raw resale, $25 grading and 10% selling fees. With only PSA 9 resale entered at $130, the comparison showed $2 more than selling raw. The replay also covered in-report navigation, same-tab refresh after authentication, Advanced Options restoration, account isolation and expiry using mocked responses. No automatic provider requests occurred. CTO acceptance should repeat the worksheet comparison on a saved report before any deployment decision.

### UX1 regression reconciliation

The suite count moved from 834 to 828 because ten guided-worksheet UI tests became four single-screen tests. The calculation engine, account and retention checks, scanner suites and marketplace qualification suites remain in the regression run. No corrective runtime code was needed for the conditional approval.

| Guided worksheet coverage | UX1 verification |
| --- | --- |
| Step navigation, retained inputs and collapsed detail views | The default view contains the inputs and outcomes together. Tests cover collapsed Advanced Options, edited expense retention and draft restoration. Mobile Chromium covers report navigation and authenticated refresh. |
| Synthetic PSA outcomes, optional lower grades and acquisition basis | Tests cover the shared engine, three primary comparison rows, an isolated PSA 9 input, advanced expenses and a lower-grade outcome. Exact-SHA UI replay checked all three synthetic differences and a blank PSA 1 price. |
| Fee freshness, eligibility, declared value and currency | Existing fee-reference and arithmetic tests remain. Exact-SHA UI replay checked a stale fee, a currency mismatch and a value-cap warning. |
| Explicit zero buttons and incomplete-result prompts | Those wizard controls were removed. The new tests cover opt-in starters that fill blanks only, visible zero assumptions for optional expenses, independent raw net and break-even, and withheld outcomes for blank resale prices. |

Verify the new deployment in a signed-out tab first. Then reopen a saved report and repeat the compact calculation and same-tab refresh. The owner test is no-spend. Live marketplace testing remains separately authorized.

Vercel reported success for non-Production Preview deployment `8987882113` of exact UX1 commit `fa0f474977d06a5f38f91ce9f1bcd9f1247f4331`. The signed-out probe was blocked by the workspace proxy before reaching Vercel. Verify the authentication challenge before opening a saved report. The documentation update stays local to preserve the published release SHA. [Immutable Preview](https://gempredict-live-kluzgfhsn-gempredicts-projects.vercel.app) · [Vercel deployment](https://vercel.com/gempredicts-projects/gempredict-live/61SzYZxKL9eKrcR4HbJxy5KC9xnk)

### UX2 design review

UX1 was owner-tested and accepted by the CTO. The UX2 proposal uses a shared mobile-first visual system, three primary destinations and card-context report tabs. It separates diagnostic actions into an owner surface and leaves customer-facing errors and technical evidence available in context. Before implementation, review the concept with the owner and agree how to represent unavailable market access without exposing restricted results or controls. Preserve scanner behavior, grading and market engines, owner authorization, spending safeguards, and MI4.3 session recovery. No runtime application changes are part of the prototype. [Audit, design and owner review](docs/ux2/README.md)

### UX2 mobile architecture handoff

The target product is a downloadable iOS and Android subscription app. Use the UX2 prototype to validate Home, Scan and Collection navigation, the in-card report flow and layouts that respect phone safe areas and larger text. Keep camera permission and capture behind a platform adapter, with the current scanner serving as the web implementation. Reuse shared analysis, Library, marketplace authorization and entitlement services through authenticated interfaces; protect account boundaries and provider secrets on the server. Evaluate secure mobile sign-in and purchase entitlement verification at commercial readiness. The prototype does not exercise native capture, sign-in, subscriptions or caching.

Vercel reported success for design-only Preview `8991188884` from `preview/ux2-design` at `f9e462dbdf190aaa735d17631fb5d6422f07f702`. The isolated build serves the synthetic prototype on that Preview branch. The local build returned 404 for the analysis API and for the prototype in a Production context. Chromium exercised the six customer views and simulated owner diagnostics with zero external requests. The workspace proxy blocked direct verification of Vercel's signed-out response. Confirm the authentication challenge on the immutable deployment. [Design Preview](https://gempredict-live-j0gnyyp1m-gempredicts-projects.vercel.app)

### CP1 CTO handoff

Review the seven-product feature map, evidence limits and proposed roadmap. The December 31 competitive packet is the remaining source gap. Confirm the UX2.1 direction and authorize the initial web shell review and offline professional evidence intake before starting implementation. Preserve UX1, the accepted scanner, MI4.3 recovery, state separation and financial safeguards. Subsequent market commercial activation, subscription infrastructure, native builds and provider spending need separate approval. [Standalone approval plan](docs/cp1-2027-commercial-plan.md)

### CP2 web review

The isolated CP2 branch adds mounted same-page destinations, clearer report and economics language, and Preview-eligible owner disclosures. Existing Preview allowlists are unchanged. A future authorized Preview must use an eligible configuration for owner tools. Verify a signed-out and expired session, Library recovery, and zero unintended scan or marketplace requests during navigation. The invited-user acceptance and GR6 development and holdout evidence collection require separate execution. [CTO research reconciliation](docs/cp1-2027-commercial-plan.md#cto-research-reconciliation)

CP2 offline verification passed across 828 regression checks, the production build, and packaging. Chromium verified mounted Home, Scan and Collection navigation at 320 and 390 px, enlarged navigation text, Back and Forward, and zero analysis or marketplace requests. Protected Preview acceptance with a real Library session and the invited-user benchmark remain open.

### CP2 mobile acceptance and GR6 intake

1. In a signed-out private tab, confirm the immutable Preview asks for Vercel authentication before opening it on a phone.
2. On iPhone Safari and Android Chrome, move between Home, Scan and Collection. Check narrow layout, larger text, Back and Forward, and whether a selected photo stays selected. Stop before submitting an analysis.
3. If My Card Library is available, sign into the Preview account and reopen a historical report. Verify identity, grade or withholding reason, expandable evidence, and in-report economics. With $100 raw resale, $25 grading, and 10% selling fees on both routes, verify $90 raw net and $127.78 graded break-even. Refresh within 30 minutes and sign back in to check recovery.
4. Opening, navigating and reopening should trigger no Gemini or marketplace requests. The exact CP2 SHA does not allow this branch to inherit guided capture, Preview grading, owner diagnostics or market pilot capabilities. Record those checks as blocked on this revision, and report missing Library bindings if the sign-in interface is unavailable.

GR6 intake is ready for offline preparation. Start with 30–50 authorized development cards, keep professional outcomes separate from blind front/back photo inputs, and reserve a larger independent holdout. The current scorer found zero eligible professional holdout cards. [Offline intake checklist](docs/gr6-psa-intake.md)

Vercel reported success for non-Production deployment `9008397680` of exact commit `5a8ced31f57fb5c775b8b152e5f7e9678a47bba1`. The workspace proxy blocked the signed-out verification. Existing protection settings and branch bindings were left in place. This documentation commit stays local to preserve the deployed SHA. [Immutable Preview](https://gempredict-live-a7983smmw-gempredicts-projects.vercel.app)

### CP2 configuration alignment handoff

The exact CP2 Preview remains deployed with existing access controls. The repository audit distinguishes hard branch checks from Preview bindings. The workspace cannot read the Vercel settings or independently verify its sign-in challenge. Targeted offline tests passed for owner-only reopening, expiry and explicit marketplace request boundaries. Effective configuration and authenticated recovery remain open. [Single Vercel checklist](docs/cp2-preview-alignment.md)

### CP2 integrated pilot review

The local pilot tip was an ancestor of CP2, so the integration fast-forwarded without conflict. Keep the original UX1 Preview at `fa0f474977d06a5f38f91ce9f1bcd9f1247f4331` as rollback and retain the separate CP2 branch and all UX2.1 concepts. The diff against UX1 leaves the scanner, shared runtime libraries, API routes and database migrations intact. Existing branch authorization applies on the configured pilot. No Vercel bindings, Preview database records or published refs were changed. [UX1 rollback Preview](https://gempredict-live-kluzgfhsn-gempredicts-projects.vercel.app)

Verification passed on the integrated candidate with 828 offline regression checks, the production build and packaging. Synthetic settings confirmed pilot eligibility, the owner-session gate and denial on the separate branch and Production. Chromium verified 320 and 390 px navigation, enlarged text, Back and Forward, the guided capture entry, and authenticated Library refresh with a restored worksheet value using synthetic responses. Navigation and recovery made zero Gemini or marketplace requests. Effective hosted settings and live acceptance remain for the later approved deployment.

### Integrated CP2 owner acceptance

1. Open the immutable deployment in a private tab. Confirm Vercel requires sign-in before using any private report.
2. On a phone, move between Home, Scan and Collection. Verify larger text, Back and Forward, and that a captured or selected image remains available. Open the accepted guided scanner and review a front/back pair. Stop before any Gemini localization or Full Analysis.
3. Confirm Owner Tools is collapsed and available in Preview, and that protected actions require fresh owner authorization. In authenticated Vercel settings, verify the existing HC1, GR5.1, supplemental-image, market and Library bindings target this pilot branch. Configuration evidence and offline tests cover HC1 and GR5.1 readiness during this no-generation acceptance.
4. Sign into My Card Library, reopen an existing report, and verify its identity, condition and historical grade or withholding reason. Open the grading worksheet, enter a manual assumption, refresh in the same tab and sign back in. Confirm the report and assumption recover. The Market section should keep asking prices and historical sales distinct. Leave all research and generation buttons untouched.
5. Confirm navigation, report reopening and draft recovery made zero Gemini or marketplace requests. Record any unavailable feature with its displayed reason. Keep the UX1 immutable Preview as rollback and retain the separate UX2.1 design branch.

Vercel reported success for Preview deployment `9009068082` of exact commit `354b97799ed77a672eb041715e8a9dae97e144b6`. The deployed SHA passed 828 offline checks, the production build and packaging. A local Chromium replay again verified saved-report refresh and navigation with zero analysis or marketplace requests. The signed-out probe was blocked by the workspace proxy before reaching Vercel. Verify Vercel sign-in and effective settings on the immutable Preview. The accepted UX1 deployment and the UX2.1 design branch remain intact. This documentation stays local to keep the deployed SHA exact. [Integrated Preview](https://gempredict-live-hfj9gojl6-gempredicts-projects.vercel.app) · [UX1 rollback](https://gempredict-live-kluzgfhsn-gempredicts-projects.vercel.app)

### GR6 owner calibration preparation

The local intake page separates hash-linked blind records from the private PSA outcome ledger. It accepts prepared JPEGs or existing reviewed hashes. The GR6 scorer reports raw and slab separately, blocks duplicate or unlinked evidence, and separates point grades, intervals, withholding and independently reviewed condition metrics. The retained pilot evidence still has zero eligible professional references. The proposed initial live ceiling is $4.80 for up to six requests, conditional on separate approval and verified rate and token bounds. No live trial, runtime change or deployment occurred. [Owner workflow and budget](docs/gr6-psa-intake.md)

Offline verification passed. Chromium at 390 px checked prepared JPEG hashing, reuse of reviewed hashes and the separate blind and truth downloads with zero external requests. The new scorer tests covered point and range metrics, withholding, condition review coverage, and rejection of unverified, duplicate, nonblind or unlinked evidence. The existing benchmark suite also passed.

### GR6 consolidated activation review

The candidate adds a session-gated, no-store Preview intake route and local diagnostic hash import. It adds GR7 centering bias and GR8 withholding diagnostics to offline scoring. McGonigle has a retained owner-reported PSA 10 reference without linked photos; the other two identities were unavailable. The six historical estimates total $0.371504. The revised three-request planning estimate is $0.18 at target, $0.185752 at observed mean, or $0.237 at observed high. Verify the existing ceiling and current rates before proposing hard exposure. No paid requests or deployment occurred. [Consolidated review](docs/gr6-psa-intake.md#protected-preview-intake-and-eligibility)

The activation candidate passed 828 existing offline tests, five focused GR6 checks, the production build and packaging. A local built-route probe denied unsigned and wrong-origin access, served the authorized form with expiry and no-store headers, and confirmed the intake template in the deployment trace. Chromium at 390 px verified diagnostic hash import and that grade and private reference text stayed out of the blind download.

### GR6 deployed and parallel market work prepared

Exact pilot commit `63552817197e0ae59c9ca2faadc3287422cc89ce` completed Vercel deployment `9011483013`. Open Owner Tools, authorize Preview Scan Diagnostics and follow the GR6 link. The built route was checked locally. A workspace proxy denial prevented a hosted signed-out or owner-session check. Verify the Vercel challenge and the effective pricing, expiry and ceiling before requesting a live calibration scan. The existing ceiling is unchanged and the actual-use target remains $0.06 per analysis. Historical PSA 10 candidates remain unqualified. [Immutable Preview](https://gempredict-live-r7eppu2d1-gempredicts-projects.vercel.app) · [Intake and budget](docs/gr6-psa-intake.md)

Consolidated market/economics preparation reused the established adapters, exact identity gates, qualified cohorts and calculator. The 51 focused regressions passed. Commercial rights, an adequate independent transaction-evidence set and compatible cohorts remain activation gates. GR6 proceeds in parallel. These documentation updates remain local so the deployed revision stays exact. [Market and economics acceptance gates](docs/mi4-integrated-valuation.md#consolidated-market-intelligence-and-grading-economics-preparation)

### MI5 and MI6 consolidated offline review

Review the four-cohort completed-sales comparison, synthetic and manual scenarios, and reusable grading and selling costs in the embedded worksheet. Check that reopening and refresh keep manual entries while provider data stays ephemeral. Future automatic market assumptions require an independent qualifying batch bound to the active report, compatible price bases and current written rights. Keep all provider flags and Production unchanged pending CTO approval. GR6 remains open independently. [Provider feasibility and activation gates](docs/mi4-integrated-valuation.md#commercial-options-and-activation-evidence)

### MI5 and MI6 owner acceptance

1. Open the pilot in a signed-out browser and verify that Vercel requires authentication. Sign in to the protected Preview and Library.
2. Reopen an existing report and check that the saved identity, condition and grading details carry into the worksheet. Expand Market Intelligence and confirm that the Raw, PSA 8, PSA 9 and PSA 10 comparison uses unavailable states when qualified prices are absent.
3. Enter manual resale and costs. Save and reuse your grading and selling costs, then refresh to check that report and worksheet context return. Leave marketplace and Gemini request controls untouched for this acceptance.
4. In Owner Tools, verify that GR6 intake is still available under the existing Preview diagnostics authorization. Use private prospective raw photos and record professional outcomes separately after a blind assessment has been locked. No paid analysis is part of this check.

The local rollback branch `rollback/pilot-before-mi5-mi6` preserves pre-integration GR6 commit `63552817197e0ae59c9ca2faadc3287422cc89ce`. The existing GR6 Preview remains the rollback reference. [Prior immutable Preview](https://gempredict-live-r7eppu2d1-gempredicts-projects.vercel.app) · [Commercial evidence proposal](docs/mi4-integrated-valuation.md#proposed-standard-for-licensed-market-estimates)

Vercel completed non-Production deployment `9011939185` for `a6ca0a55e7d2198efb215c5f6e7500ccae1512c8`. The workspace proxy blocked signed-out HTTPS probes before contacting Vercel. Confirm hosted protection in step 1. The four project documents and the proposed estimate standard are recorded in a local docs-only follow-up so the deployed revision remains the exact approved implementation. [Immutable testing URL](https://gempredict-live-ke4bc09ox-gempredicts-projects.vercel.app)

### APP1 isolated native client

MI5 and MI6 were owner-accepted. APP1 uses Expo SDK 58, React Native and React Navigation under `apps/mobile`. Premium Classic, Modern Luxury and Modern Collector retain the same Home, Scan and Collection navigation and report context. Camera and photo selection are local. Reports are synthetic and the worksheet shares the existing economics engine. The accepted website, pilot configuration, provider access and saved reports remain in place.

For CTO review, evaluate on physical iPhone and Android devices before enabling a native photo submission. Plan SecureStore-backed Supabase authentication and separate Preview authorization, then add store sandbox billing only after approval. Historical sales charts and collection performance charts are future work with evidence and rights gates. GR6 calibration and eBay commercial discussions remain parallel. [Run instructions](apps/mobile/README.md) · [Architecture and milestones](docs/app1-native-foundation.md)

Review the five launch checkpoints and the base/stress forecast together. APP1 stays at $0 incremental spend. A read-only beta can run before native paid-analysis access, with the accepted website as fallback. The first device milestone verifies camera evidence, persistent account isolation and Library reuse. Commercial charts, licensed provider estimates and billing remain gated. [Five checkpoints](docs/app1-native-foundation.md#five-launch-checkpoints) · [Financial forecast](docs/app1-native-foundation.md#illustrative-financial-forecast)

### APP2 owner device run

Start with the offline synthetic device kit over trusted local Wi-Fi and the SDK 58 compatibility check. Use the physical checklist for camera, picker, retakes, system navigation and large text. Then verify an existing Preview account, secure session restoration and two-account isolation before enabling native Preview analysis. The shared Library reader uses existing Auth/RLS and the same saved-snapshot guard. Accepted web capture and detailed reports remain the fallback. [Instructions, remaining hours and AI cost reconciliation](docs/app2-device-and-library.md)

### APP3 handoff

Run one APP2/APP3 session after physical device access returns. First test SDK 58 installation, camera/picker, local upload-limit checks, labeled fixture reports and manual economics. Then test the optional existing Preview Library with two approved accounts. Keep live grading, market requests and purchases out of this session. The remaining backend work is the approved native Preview authorization and idempotent submission channel. [Combined checklist](docs/app3-native-integration.md#combined-app2-and-app3-physical-acceptance)

### APP4 commercial simulator

Review the branded membership experience at the loopback simulator. Rehearse plan changes, allowance and spend rejection, restore, sign-out and reauthenticated deletion with a synthetic account. Existing Preview Library, scanner and provider protections remain separate. Continue the combined APP2/APP3 device session when hardware is available. The documented Apple and Google verification work and real account deletion integration require separate authorization and later acceptance. [Runbook, forecast and launch sequence](docs/app4-commercial-foundation.md)

### APP5 owner and private beta handoff

Use the APP5 device kit for the combined APP1–APP4 session and the included workbook for 10–20 invited collectors after owner acceptance. Keep access and consent records separate. Label each attempt by mode, record failures and use the written sample floors. Confirm the two-account Preview and physical camera checks before expanding. Separately review signed distribution, commercial licensing, approved native scan admission and store verification. [Acceptance, audit and cohort](docs/app5-private-beta.md) · [Consolidated financial forecast](docs/app5-financial-forecast.md)
