# CQ5.1 and GR2 scan triage

Scan `15a910a3-f65a-4c91-9b49-c5b54d3de085`. Owner supplied the two primary-crop slots, `concern_invalid`, estimated $0.079 and 35.2 seconds provider latency. No retained export, photo pair or saved report for this ID was available in the workspace. No production request was made to replace it.

## Alternates

The browser sends only an explicitly selected alternate per side and ties its selection to the current primary pair. Retakes or replacements invalidate prior choices. A submitted, decoded alternate can still fail CQ4 physical boundary or native crop limits. The original implementation recorded `cq5Comparisons` only when a valid alternate upload reached the request layer. An entry with `alternateIncluded:false` establishes that preparation excluded it. An absent entry does not distinguish no selection, stale selection, a missing upload or an inactive pilot. Two primary crop entries alone do not establish where alternates were excluded.

The owner export now includes image part index, side, primary or supplemental role, exact prepared-byte hash and byte count for transmitted images. For crops it includes bounds in oriented source pixels and orientation. Per-side alternate submission evidence records client intent, received upload hashes, and bounded reasons. An explicitly selected but missing file is distinguishable from an unselected angle. The verifier distinguishes boundary failure, proximity to frame edge, unavailable margin, size limits and processing failure. The client intent is diagnostic only. No bytes or private filenames are exported.

## GR2 and grading concern

GR2 requires its explicit pilot flag in addition to the CQ5 and CQ4 flags and active owner diagnostics. A populated GR2 record reaches normalization and the report as `imageAnalysis.experimentalDefects`. The Library snapshot retains the normalized records. Diagnostics now record whether GR2 was enabled, the response field state and count, accepted count, normalized and report counts, and Library save outcome. A fresh report save and reopen remains a separate verification of stored content. The earlier scan's activation, response and persistence are unverified without its export or saved report. Synthetic integration verifies returned, normalized, and reopened snapshot records and duplicate handling.

Collector grading previously exposed a free-form concern field while accepting only `authenticity`. The precise historic value is unretained. The revised request advertises `authenticity`, `photo_coverage`, and `uncertainty` as abstention codes. Any recognized concern continues to withhold the range even if a contradictory range was supplied. Unknown concerns remain malformed and withheld. Photo-coverage and authenticity safeguards and the existing Gem Mint checks are unchanged. Existing saved reports are not migrated.

## Cost and latency

The estimated $0.079 is $0.0243 above the earlier $0.0547 CQ4 reference and $0.019 above the $0.06 analysis target. The 35.2 s was about 17.9 s above the 17.32 s CQ4 reference. These are different scans. Provider latency measures the SDK generation call and excludes upload, crop preparation, token counting, normalization and saving. The estimate depends on input rate and billed response plus thinking tokens, not image count alone. No inference is justified about whether thinking, prompt growth, pricing, backend variability or another factor drove the difference. The $0.07 combined target already cannot be met if the $0.079 estimate is accurate.

Use the existing export's usage and counts, then reconcile the effective rates and verify configured request attempts. New exports record exact admission input count and count latency, rate basis, and billed output calculation independently from generation latency. No cap, rate, retry setting or paid test changed.

## Next approval gates

Review the existing export if the owner still has it. Validate the soft-input paths and the one-generation behavior offline before Preview or a separate paid acceptance. Automatic evidence selection and eventual assessment of all usable views remain future roadmap items. Keep the four-image cap until measured marginal evidence, cost and latency justify a change. Preserve unique unsent evidence for local inspection.
