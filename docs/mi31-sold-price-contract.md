# MI3.1 sold price contract correction

The owner reported 17 retrieved sales, 14 identity-compatible rows, several Reptilian PSA 10 candidates and zero displayed final prices. The CTO verified the current provider transaction enum. The workspace proxy blocked direct retrieval of the official docs and OpenAPI URLs. The implementation combines the supplied enum with the retained official REST contract for pricing. No paid or live data request was used to infer a field. [Official Card API documentation](https://www.thecardapi.com/docs)

## Contract and price display

The adapter keeps listing type and transaction outcome separate.

| Explicit provider sale type | Internal outcome | Compatibility preserved |
| --- | --- | --- |
| winning_bid | auction | Auction listing |
| list_price | fixed_price | Fixed-price listing |
| accepted_offer | accepted_offer | Fixed-price or Best Offer listing |

The internal strings auction and fixed_price are listing types, not equivalent wire sale types. Unsupported explicit values, including null and incompatible combinations, withhold the amount. Omission retains the existing marked listing-type-only compatibility path from the older contract. That path cannot independently establish settlement or transaction identity.

The adapter displays a provider amount only when a valid amount, currency and listing type are present, the outcome is supported, and price_confirmed is literally true. The report distinguishes absent amount, absent confirmation, explicit nonconfirmation, unsupported transaction and invalid amount or metadata. An asking price, original price or starting bid cannot substitute for an amount. Goldin auction values retain the hammer-price label. Identity uncertainty and commercial-use blockers remain separate from price availability. Every displayed provider amount is settlement-unverified.

The prior validator rejected the documented winning-bid or list-price rows as unsupported and projected their price to null. This is a reproducible suppression mechanism. The original rows are not available here, so it is unknown how many of the 17 would now show amounts. The exact stored rows need a permitted future live acceptance, with the owner verifying the per-row status. Do not persist Free-tier data.

## Reptilian PSA 10 match evidence

A synthetic full title with review-matching year, set, subject, number, parallel and PSA 10 yields matched parallel and grade. The existing exact-listing state also requires no unknown matcher fields. The fixture remains possible because evidence such as subset, finish, print run and autograph or relic status is unavailable. A title can also omit a requested copy serial or the provider can return null or contradictory parsed attributes. Those distinctions remain visible in the evidence panel. No specific missing field can be attributed to a retained live row from the supplied summary. A possible listing can show a provider-reported amount without becoming a qualified comp. No matcher rules were relaxed.

## Independent qualification gaps

| Available in the reviewed REST contract | Additional qualification evidence |
| --- | --- |
| Provider row ID, marketplace, listing URL, recorded sale date | Independently supported transaction identity and trusted source reference. A listing or row ID alone does not prove a distinct settled transaction. |
| Title, date, parsed card fields, grader and grade | Independent exact variant and sale-to-card linkage, physical printing and grading classification. Parsed fields or a label in a title are not independent verification. |
| Price and provider confirmation | Actual settlement evidence and independently verified final amount. Best Offer prices may be unknown. |
| Currency and optional shipping price | Comparable per-card basis, verified single-card quantity, lot status and consistent shipping, tax and buyer-premium treatment. The contract does not universally establish inclusion. |
| Free Sales entitlement | Independent usage rights permitting valuation or commercial display. Free owner research access does not provide these rights. |

Keep the existing Phase 3G and comparable-audit gates. A verified commercial entitlement alone would not establish the missing transaction evidence. Synthetic tests cover all three wire outcomes, missing and unconfirmed prices, incompatible or unsupported types, exact-looking Reptilian PSA 10 evidence, and zero qualified transactions even when provider amounts are shown.

Verification passed 829 offline checks, the production build and both packaging checks.
