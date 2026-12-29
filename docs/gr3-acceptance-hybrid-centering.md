# GR3 initial live acceptance and hybrid centering investigation

## Live evidence

The CTO reported successful initial response-reliability acceptance for scan `c532b8cf-b5f4-4461-9436-3232bf6337ad` following the GR3 Preview deployment. Full Analysis returned HTTP 200, retained 22 compact condition observations, normalized two defect records, and successfully saved to My Card Library. Generation took 19.410 seconds. The estimated analysis cost of $0.047292 was $0.012708 below the $0.06 analysis target for this scan. Capture expense was not supplied. The same result withheld the proposed PSA 8–10 range. This accepts initial response delivery and saving, with back-side capture and numerical grading still open.

The live scan export, the three corresponding scanner attempt traces, and the original images were unavailable in the workspace. The findings below separate code-path evidence and offline replay from the owner’s device observations.

## Back capture and CQ4 crops

The CQ3.1 live path inspects video at a maximum 400-pixel detection raster and uses `trackCardFrame`. A fresh frame can use a globally detected contour or a recent outline refitted against current physical edges. Global detection tries luminance and two color passes through contour proposal, edge refinement and geometry verification. The advisory fallback cannot trigger automatic capture. A verified boundary still needs readiness for framing, perspective, edge sharpness and card occupancy and pixel size. Best-frame selection separately checks autofocus warmup, exposure, lighting, scene continuity and the presence of a qualifying retained frame within the 4.5-second window. A manual capture can complete independently of those gates.

CQ4 reruns the shared `detectCardFrame` code on a 400-pixel raster derived from each prepared primary image on the server, without live tracking. `boundary_unverified` means the contour pipeline failed to produce a verified outline. It is emitted before the protective margin, crop dimension and byte checks. The two exclusions establish failed verification on the two prepared stills. They cannot distinguish no contour from edge refinement or geometry rejection. The front crop failed too, so the record gives no basis for treating the crop symptom as back-specific.

There is a shared mechanism that could explain the back failure if the live frames also lacked verified boundaries. Different image bytes and the tracker's ability to refit recent edges make neither result a proxy for the other. The minimum evidence is the existing owner scanner JSON for the three attempts, including side, contour-pass outcomes, geometry or tracking rejection, readiness checks, retained-frame state, and timeout/failure. Pair it with the exact frozen JPEGs and, when available, prepared input hash and dimensions from the scan export. Replay the exact prepared files through the unchanged server detector with a local trace. If those captures were not retained, a camera-only reproduction with the existing diagnostic export and JPEG download can collect this evidence without Full Analysis.

## PSA 8–10 withholding

The collector evaluator emits `inconsistent` in four places, in this order:

| Existing branch | Evidence that distinguishes it |
| --- | --- |
| A `significant` trait uses negation or uncertainty wording without affirmative material damage | Runs before coverage reporting. Its early return carries no grading scope or traits. |
| A front-only or back-only grading proposal despite at least three usable attributes on each side | Runs after coverage reporting. Only the proposal's scoped side is listed there. Resolve the other side using the validated observation statuses. |
| An apparent material-damage observation conflicts with a `favorable` trait for the same attribute | Runs after initial coverage and range checks, before the resolution gate. Compare the original trait status to the validated observation. |
| Material damage conflicts with a high range, or a range ending at 10 conflicts with uncertainty, coverage or photo limitations | Runs after the resolution gate. With a recognized global `limited_resolution` flag in that same evaluation, this branch is unreachable. |

A synthetic PSA 8–10 replay with `limited_resolution`, front glare and back blur reproduced each of the first three `inconsistent` branches independently. The otherwise noncontradictory fixture returned `photo_coverage` with those same flags. The final upper-bound gate produced `inconsistent` only in the separate replay without the resolution flag. Therefore, if `inconsistent` was the server reason and `limited_resolution` was present in that same grading input, the exact live rule is one of the first three. The supplied summary cannot distinguish them. Two normalized experimental defects do not prove a favorable-trait contradiction. The grade evaluator relies on its own traits and compact observations.

Retrieve the existing owner export’s proposal, server and report statuses, scope and `grading.coverageEvidence`. Compare with retained report traits and condition observations if available. Early rejection can omit the decisive trait, so the report and existing export may still be insufficient. In that case propose, for CTO review, one bounded owner-only reason code per `inconsistent` branch at the point of rejection. No raw model text, photo data or grading-rule change is needed.

## Resolution, glare and blur

The server flags limited resolution from prepared dimensions only when the short side is below 512 pixels. Gemini can independently flag limited visible detail, and the diagnostic lists both sources. A large file or full-frame raster does not establish effective card pixels or fine detail in an affected region. Front glare could obscure a reflective patch; back blur could reflect focus, motion or genuinely soft detail. The reported labels alone do not establish the affected regions, optical causes, severity, or any causal link to failed automatic capture. Crop exclusion removed the chance for a same-side native-region view in those slots; it does not establish why Gemini reported the limitation. Use the same frozen and prepared photographs to inspect card occupancy and effective pixel dimensions, sharpness at fine print and margins, and where glare or softness overlaps usable detail. Preserve legitimate limitations and both original photographs.

## Offline hybrid centering

Reused the GR1 study and reran the existing OpenCV/geometry path on four retained unannotated Electrode views. All four verified the physical card outline and all four failed to confirm the printed border. A simulated positive Gemini design-reference claim correctly yielded zero numeric measurements on those four views. The synthetic known-border control returned 40/60 horizontal and 55/45 vertical. Manual review on the same image returned 50/50 in the synthetic case. Wrong-image binding, borderless classification, and tilted geometry abstained. The four real views come from the same card and do not establish general accuracy. No actual Gemini design-reference response was collected.

For a future offline evaluation, bind the proposed design reference to the same prepared bytes and side. Let Gemini identify a meaningful printed feature or abstain. Accept a measurement only from verified physical geometry plus independently supported corresponding printed edges. Keep reviewed manual adjustment separate in provenance. An adjustment can refine a supported reference but cannot create missing evidence. Next compare manually marked borders and ratios using distinct front/back sports and Pokémon designs, including asymmetric artwork, foil glare, missing borders and perspective distortion. Record corner and border error, ratio error, unsupported-measurement rate and reasons for abstention. No grading use is approved.

## Verification and scope

Four existing targeted tests passed, covering CQ4 crop admission, the resolution gate, and GR3 recovery. The independent grading rule replay and offline centering checks also passed. The capture component, timing logic, tracker and detector match the accepted CQ3.1 baseline `8f2ed919e55778a7a58b91c413217ce2beb0170d`. This investigation changes documentation only.
