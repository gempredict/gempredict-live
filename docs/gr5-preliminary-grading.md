# GR5 offline numerical grading screen

The CTO confirmed HC1 activation, isolated Preview deployment and access protection. GR5 is a separate local research branch, derived from HC1 and the reviewed GR4 framework. It has no report, API, market, saved-report or capture integration.

## Reference standards

Use the owner-verified PSA guidance recorded in the Phase 6B.1 review. It associates Gem Mint with strong corners and focus, original gloss, no staining, near-flawless appearance, approximate front 55:45 and reverse 75:25 centering, and grader discretion. Minor print imperfections can be compatible in context. These centering references apply to comparable printed edges and do not prove a professional grade. Existing TAG research informs preservation of defect location, severity, each supporting view, and the distinction between professional outcomes and independent defect annotations. Keep TAG's scale and any precision score separate. No TAG-to-PSA conversion or unpublished weighting is assumed. Fresh direct retrieval returned HTTP 403 from the workspace proxy. [Verified PSA research](phase6b1-preliminary-psa.md) · [PSA standards](https://www.psacard.com/gradingstandards) · [Reviewed TAG context](gr4-defect-impact.md) · [TAG technology](https://taggrading.com/pages/technology)

## Evidence flow and safeguards

The input is an already normalized GR3 collector assessment with an accepted overall range and live-session HC1 data, plus independently reviewed GR4 evidence. The engine re-runs the existing report grade validator and refuses to restore a previously withheld range, grade recovered incomplete observations, upgrade a side-only screen, widen a range or replace its lower bound. Uncertainty, authenticity, photo coverage and contradictions continue to be evaluated by the existing grading code.

Coverage is explicit for front and back centering, corners, edges and surface. HC1 automatically measured ratios require the verified printed-reference type and exact primary prepared-image hash on each side. The optional manual input requires reviewed inner guide points on both axes and the same image hash. It uses HC1 projective geometry and never accepts owner-entered ratios by themselves. Unsupported designs and unavailable or mismatched measurements prompt review. Offline callers must construct the review packet from trusted, independently reviewed evidence. The package has no public input boundary and is not an authorization or persistence mechanism.

GR4 counts reviewer-linked physical defects once. The engine preserves grade-limiting mark IDs, kind, side, area, region, severity and cumulative count. A suspected residue, conflicting or unlinked mark, missing coverage or unresolved severity withholds the numerical result rather than implicitly assuming clean condition. A minor manufacturing imperfection can remain a caution, distinct from a physical defect. Material on a card cannot be declared removable from photographs.

## Explicitly experimental screening rules

| Evidence | GR5 treatment for review |
| --- | --- |
| Centering clearly outside the Gem Mint reference | Experimental upper bound 9. For integer ratios, treat at least two percentage points outside the cited front or reverse reference on either axis as clearly outside for this prototype. |
| Centering at or within one percentage point of that reference | When the surviving range could reach 10, abstain until clearer measurement. This guard band is an engineering assumption and is not a calibrated error interval. |
| Individual physical damage, GR4 severity 1 / 2 / 3 / 4 | Experimental ceiling 9 / 8 / 6 / 4. This table is a hypothesis for offline testing. No published defect-to-grade deduction table is represented. |
| At least three distinct supported physical defects, or physical damage across at least two attributes | Apply experimental ceiling 8 once. Never sum ordinal severities or average attribute grades. Multiple photographs of one defect do not satisfy the condition. |
| Supported manufacturing imperfection severity 2 or higher, or two or more distinct manufacturing imperfections | Apply experimental ceiling 9. One slight isolated imperfection is reported as a caution. These are conservative study choices. |
| Ceiling at or below the eligible lower bound | Withhold instead of inventing a single score or replacement range. |

The displayed research interval is the eligible source range with the most restrictive supported ceiling applied. A surviving upper bound of 10 means **potential Gem Mint**, subject to professional inspection. A range ending at 9 or lower is a lower experimental screen and supplies no outcome probability. Return the structured blockers, cautions and limiting evidence along with the result. These rules do not replace the commercial grading path.

## Offline examples

| Synthetic case | Existing range | GR5 outcome |
| --- | --- | --- |
| Complete reviewed, compatible HC1 and condition evidence | 8–10 | 8–10, potential Gem Mint |
| Front left/right 42:58, remaining evidence unchanged | 8–10 | 8–9, front centering limits experimental upper bound |
| One slight scratch seen from two views | 7–10 | 7–9, one physical mark |
| Independent slight scratch and corner damage | 7–10 | 7–8, cumulative evidence across attributes |
| Severe reviewed damage conflicts with the eligible interval | 7–10 | Withheld |
| Partial back surface review, suspected residue or incomparable design | 8–10 | Withheld, with specific missing evidence |
| Prior server range withheld | None | Withheld even if reviewed HC1 and GR4 inputs are complete |

No professional outcomes or defect annotations were added. Calibrate centering error, defect severity and linkage agreement first. Use independently reviewed raw images and sequestered professional PSA and TAG outcomes. Split by physical card and evaluate by grader. Review coverage and abstention alongside error before considering changes to experimental ceilings. Report exact and within-one-grade metrics only after an approved frozen model and a sufficiently representative holdout. No live or deployment approval is implied.
