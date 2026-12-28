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
