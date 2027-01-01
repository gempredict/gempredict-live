# GR6 offline PSA intake

This checklist prepares private intake while CP2 is reviewed. It authorizes no collection from external sources, provider generation or grader integration.

1. **Select development cards.** Start with 30–50 owner-authorized Pokémon and baseball cards spanning PSA 8, 9 and 10, foil and parallels, borderless or asymmetric layouts, and visible damage. Record an opaque physical-card ID, category, printing, photo type, capture/preparation version and consent reference. Intake candidates lacking provenance remain pending.
2. **Separate photos from outcomes.** Keep actual grades, certificate references and verification records in a restricted truth ledger. The blind packet contains the prepared front and back images, linked SHA-256 hashes, safe IDs and reviewed photo limitations. Remove grade-bearing metadata and slab-label imagery from prediction inputs. Record explicit human confirmation of blinding. Keep raw-card and slab-photo evaluations separate.
3. **Review condition independently.** For centering, corners, edges and surface, record side, region, visibility, severity or ambiguity, reviewer and date. Keep any professional grade separate from defect observations. Record unmeasurable borders and obscured regions as unavailable.
4. **Assign splits before scoring.** Group photos and repeated trials by physical card. Keep development and independent holdout cards disjoint. Lock method and eligibility rules before examining holdout outcomes. Reserve the larger independent holdout for a separate CTO review, with coverage by grade, category and capture type.
5. **Verify offline readiness.** Run `node benchmarks/preliminary-grading/calibration/score.mjs` for the current coverage and range-evidence report. It requires verified PSA outcome and independent review references, a confirmed blind packet and exact front/back prepared-photo hashes. Keep private photos, certificates and reviewer packets outside Git. No observations enter accuracy metrics until they meet intake and linkage requirements.
6. **Report after authorization.** Include all trial denominators, withholding, interval containment, exact/within-one agreement where point grades apply, overgrading, undergrading, false PSA 10 calls, centering and defect agreement, capture reliability, cost and uncertainty. The current scorer is limited to coverage and range eligibility/containment. The remaining metrics are acceptance requirements for future authorized evaluation.

The current repository contains three historical entries and zero eligible professional holdout cards. Numerical accuracy remains unmeasured. [Existing calibration contract](gr51-integrated-grading.md)

## Owner workflow

1. Open [Private GR6 intake](../benchmarks/preliminary-grading/calibration/intake.html) locally in a browser. A localhost preview also works. Cycle through a small batch and download both JSON files before leaving. There is no account, upload, provider call or persistent browser storage.
2. For each physical card supply a stable private card code, category and data split. Select two distinct **prepared JPEGs** showing the same physical card. For primary raw evidence, provide photos captured before grading with all four edges and corners visible and sufficient detail on both sides. Keep the original images privately. For slab-only evidence, provide label-free views with a physical mask or a separately prepared redaction that preserves the card evidence. Document slab reflections and obscured regions separately. Never mix slab-only results into raw-grade validation.
3. If the exact prepared bytes and hashes already exist, enter the reviewed front/back hashes instead of selecting photos. Keep the scan ID, model version, and the existing prediction record. Accept replay only when the prediction was blind and locked before grade disclosure, the physical card and both hashes match, and its grade/range or withholding can be recovered. Reuse one accepted prediction per card. Keep unlinked historical scans as context.
4. The reference reviewer enters the actual PSA grade, a private reference code for the independently verified outcome and a verified-linkage confirmation. Retain the certificate evidence and authorized photos privately. The evaluator receives the blind packet and prepared images only. Keep the truth ledger out of that working area until predictions are locked. The export never includes the original photo filenames or PSA certificate itself.
5. Record independent defect and centering review in the private truth ledger. For centering, enter the left/top border percentage only where the printed reference is reliable. Use axis keys `front_lr`, `front_tb`, `back_lr`, and `back_tb`. For defects, use keys such as `back/edges/left` and values `present` or `clear`; omit uncertain or unreviewed regions. Add `independentReviewRef` pointing to reviewer attribution, date, measurement method and regional evidence. These same optional fields on a prediction describe what it actually reported.
6. Convert an authorized saved prediction or future blind result to a trial object with `cardId`, `primarySha256` containing `front` and `back`, `modelVersion`, `scanRef`, `blindReviewConfirmed`, and `lockedBeforeGradeReveal`. Record the actual `range:[low,high]`, actual `grade` if the assessment reported a point grade, or `withheld:true`. Use an array of trial objects. The two exports and trial file can then be scored offline:

   ```sh
   node benchmarks/preliminary-grading/calibration/gr6.mjs gr6-blind.json gr6-truth-private.json gr6-trials.json
   ```

The scorer excludes multiple trials per card until an accepted trial is selected, and excludes every record sharing a physical card or prepared photo within a scoring run. For a separate slab experiment on a physical card already used in raw testing, keep a separate run and never pool its result with the raw holdout. Review counts per split and evidence stratum. Point accuracy uses point-grade records only, interval containment uses numerical ranges, and withholding uses all eligible trials. Unassessable predictions and missing centering axes are reported independently.

## Evidence status and improvement hypotheses

The three retained historical records cover one displayed preliminary range and two withholding paths. Zero verified professional outcomes are linked to those records. There is no basis yet for a systematic overgrade, undergrade, false PSA 10 or defect-sensitivity claim. Prior scans suggest three areas to stratify during development:

- Resolution and glare limits. Review independently measurable detail and surface visibility before proposing a prompt or photo change.
- Unresolved printed borders. Compare HC1 geometry only where the reviewer can locate a meaningful border, and group failures by bordered versus unconventional design.
- Inconsistent grading evidence. Compare false-high and false-low intervals by region and flaw type before changing any threshold. Keep raw and slab effects separate.

## Protected Preview intake and eligibility

The candidate adds `/gr6-intake` to the working pilot branch. Open **Owner Tools**, authorize Preview diagnostics, and follow the GR6 link. The route checks the existing branch, project, origin and owner session before serving the intake. The form expires with that session and offers local-only exports. It can import a redacted owner diagnostic to copy both prepared photo hashes and the scan reference, or hash selected JPEGs automatically. The diagnostic import ignores grade fields. It provides linkage only. Keep photo type marked unresolved until the owner verifies provenance, and keep the truth ledger out of the evaluator's workspace. The page has no save-to-server or provider action.

| Owner-reported candidate | Available evidence | Intake status |
| --- | --- | --- |
| Kevin McGonigle BCP-79 Reptilian Refractor | Owner-reported PSA 10 and saved identity used for market evaluation. No authorized photo pair or prepared-hash export linked to that outcome was found. | Pending physical-copy and scan linkage. Photo type unresolved. |
| Owner-reported PSA 10 card 2 | No card ID, certificate reference, matching scan export or photos supplied in the retained workspace. | Pending identification and photo provenance. |
| Owner-reported PSA 10 card 3 | No card ID, certificate reference, matching scan export or photos supplied in the retained workspace. | Pending identification and photo provenance. |

The three older manifest entries are historical scan diagnostics without linked professional outcomes. Keep them separate from the three owner-reported PSA 10 candidates. A raw input must predate the professional result and link to the same physical card. A label-free slab photo belongs in the slab stratum. An unresolved photo cannot enter either. Bring any retained owner diagnostic, the prepared photos if the diagnostic lacks hashes, and a privately verified outcome reference. No remote Library rows or private certificates were inspected during this phase.

## GR7 and GR8 offline preparation

GR7 adds side/axis centering agreement and signed error, with missing predictions tracked on each axis. Use that to separate consistent border bias from cases where the model correctly withholds a measurement. Existing back-side auto-capture failures lack a linked trace and frozen frames, so the shared cause with boundary rejection remains unconfirmed. Preserve the accepted scanner and its thresholds. When authorized evidence arrives, compare front/back stable-frame traces, verified outer edges, and independent printed references before changing capture behavior.

GR8 adds bounded withholding counts beside over/undergrading, false PSA 10, point and interval coverage, and regional defect outcomes. Use the existing GR3 response-contract regressions to protect useful reports while preserving abstention. Test visible-region support and surface-photo limitations before proposing changes to eligibility. There is still no paired evidence establishing a systematic grading error.

## Revised live planning budget

Reuse eligible evidence first. Propose at most **three new requests** for the first tranche, one initially and up to two more after reviewing the actual usage and evidence. If all three owner-confirmed candidates resolve as PSA 10, treat this as development focused on withholding and undergrading only. Request matched PSA 8 and 9 evidence before a grade-balanced evaluation. Run raw and slab separately. No retries, fallback, Flash localization or marketplace calls.

Six retained estimates for CQ4, staged/GR3 and other pilot scans were $0.058088, $0.054700, $0.079000, $0.058380, $0.074044 and $0.047292. They total **$0.371504**, with a mean of **$0.061917** and two above the $0.06 engineering target. They include provider successes and failures with different payloads. Three new scans at target would cost **$0.18**; historical mean projects **$0.185752**, and three at the observed maximum project **$0.237**. These are usage estimates. They do not set admission limits.

The prior $0.80-per-scan proposal is withdrawn. Keep the currently approved Preview ceiling and configured reasoning/output reserve. Before requesting authorization, verify the effective existing ceiling, current model rates and expiry, and image/output bounds. Present the sum of admitted per-request bounds, never above three times the existing verified ceiling, as the hard aggregate exposure for CTO approval. The effective hosted ceiling and current rates are unverified here. No live request is authorized or admissible today.

### Hosted spending verification

The Full Analysis admission guard reserves 4,096 response tokens plus 32,768 thinking tokens separately, then adds the provider-counted input for the actual request. Using the historical $4/M input and $20/M output configuration and a representative 5,676 input tokens, this gives a conservative admission estimate of **$0.759984** per request. The $0.06 actual-use target and historical cost forecasts remain unchanged. Historical rates do not establish today's effective pilot rates or ceiling.

Before enabling live calibration, confirm the existing Preview-only model flag, credential binding, current Standard prices and UTC verification expiry, and existing per-scan ceiling in the exact deployment. The owner pricing diagnostic reports validation issues without returning configured values. Confirm the effective ceiling via authorized Vercel configuration. Record the maximum aggregate exposure under the existing ceiling, with one generation per approved card and no retries or fallback. If admission fails at the existing limit, leave testing paused and bring the blocker to the CTO.
