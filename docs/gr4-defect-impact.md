# GR4 offline defect impact and calibration

GR4 is an offline prototype on `prototype/gr4-defect-impact`. It has no application import, numerical grade output, forecast, provider request or deployment path.

## Published references and their limits

The repository's PSA research records qualitative standards by grade and approximate Gem Mint centering guidance of 55/45 front and 75/25 reverse, accompanied by condition and eye-appeal considerations. It reports that minor printing imperfections can sometimes be acceptable. Read those as prior research subject to the grader's actual wording and discretion. They establish neither a sufficient Gem Mint checklist nor a photo-based deduction table. PSA's current pages could not be refreshed from this workspace, so no threshold or policy was adopted or changed. [Existing PSA review](phase6b1-preliminary-psa.md) · [Official PSA standards](https://www.psacard.com/gradingstandards)

The prior TAG review informs repeatable lighting, defect localization and traceable evidence. Keep TAG's grade, grading service and any separately reported precision score as distinct source fields. Nothing in the reviewed repository sources supports translating that score into a PSA forecast or assigning a TAG deduction to a photo-visible defect. Direct TAG technology and grading page retrieval also returned HTTP 403 here. Before any scored milestone, obtain readable official grading-scale and methodology material, record retrieval dates and verify the exact standards relevant to that service. [Existing TAG review](cq51-gr2-review.md) · [Official TAG technology](https://taggrading.com/pages/technology)

## Experimental evidence framework

| Attribute | Record and review | Experimental impact treatment |
| --- | --- | --- |
| Centering | Original side, comparable printed reference, HC1 or independent reviewed ratio on each axis, and uncertainty | Record axes separately. Missing or incomparable design reference leaves centering unavailable. No deduction, gate or numeric conversion. |
| Corners | Named corner, whitening, rounding, compression, crease, layer separation; confirm card edge rather than holder | Keep the localized worst supported severity and distinct affected corners. Record overlap with edges without treating one damaged corner as two independent marks. |
| Edges | Named side and segment, chipping, fraying, whitening, or a suspected cut/alteration | Inspect origin separately from appearance. Distinguish localized spot from sustained edge wear. Suspected alteration requires independent review. |
| Surface | Side, region, scratch, indentation, crease, staining, print line, residue, or uncertainty; include view evidence | Compare fixed marks across angles and position. Mobile highlights and ambiguous artifacts stay uncertain. A crease visible from both sides is one physical defect when independently linked. |

Internal severity is descriptive only. A reviewed location with adequate evidence can be clear, but the absence of a finding never establishes that state. For observed marks, 1 means slight, 2 moderate, 3 substantial and 4 severe. Grade labels are not part of those definitions. Consider how conspicuous the feature is, how much verified area it affects, whether material is altered or missing, and whether it crosses meaningful regions. Record uncertainty separately from severity. Unassessable evidence stays unknown.

Manufacturing imperfections, visible physical damage, suspected residue and uncertain origin are distinct. A suspected removable smudge is flagged for inspection without claiming it is removable or advising treatment. Preserve visible manufacturing defects and their severity without assuming the grader ignores them. Each record carries area, side, location, extent, visibility, confidence, severity and supporting view. A linked group with incompatible attribution or severity does not contribute supported impact until independently reconciled.

Offline grouping requires a reviewer-assigned physical mark ID. Same ID and compatible primary/alternate evidence contribute one mark, even if the finding appears in several frames. Proximity and repeated model IDs are insufficient proof of either linkage or distinctness. For cross-side damage first reconcile all views and then assign one primary attribution for the counting record. Unlinked evidence remains in the review queue. Cumulative output reports distinct supported marks, affected side/attribute pairs, highest supported severity by side/attribute, missing coverage and unresolved findings. It does not add ordinal severities or average subgrades. Location and extent remain explicit for future empirical evaluation.

The ten examples under `benchmarks/grading-impact` illustrate hypothetical 1–10 outcomes from severe structural loss through complete visible coverage with no apparent damage. Each assignment is an unvalidated assumption and has no recorded professional outcome. The experiment emits no numerical grade even for its most favorable example.

## Calibration protocol

1. Enroll distinct physical cards with permission, immutable card IDs, paired primary prepared-image hashes and any alternate view hashes. Include sports and TCG designs across finishes, scan quality and the grade range. Record acquisition and known treatment or handling.
2. Independently verify the professional result using the specific grader, service, scale, grade, date and private certificate evidence. Store that separately from raw card photographs and review packets. Use blind review, excluding slab labels, grade-bearing metadata and any other outcome leaks.
3. Have at least two reviewers record the physical marks and side/attribute coverage independently. Retain unknown, disputed and not-visible evidence, inspection modality, image linkage, reviewer and date. Reconcile cross-view mark IDs on the physical card. Professional grades are not defect truth.
4. Measure defect detection, linkage and agreement before grade experiments. Report exact and adjacent severity agreement, weighted kappa where suitable, per-attribute missingness and precision/recall against consistently reviewed defect truth. Assess HC1 ratio error and unsupported-measurement rate separately.
5. Separate development and holdout by physical card so all views of a card remain together, with grader-specific results and partitions by category, finish, photo coverage and grade. Report sample sizes, abstention and coverage along with ordinal errors, signed bias, exact and within-one-grade accuracy only for a later frozen scoring model. Include uncertainty intervals and abstention/error tradeoffs. Do not fit or claim thresholds where sample coverage is inadequate. A grade or probability model needs separate CTO approval.

No professionally graded examples were added and there are no calibrated cutoffs, numerical penalties or reliability claims.
