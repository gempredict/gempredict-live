# MI3 precision and automatic Recent Sales lookback

The CTO reported that eBay and The Card API worked in MI2.1. MI3 is a local review candidate.

## Active listings

The capture pilot searches eBay first with reviewed subjects, year, collector number, set, parallel and cohort. A single fallback omits set and parallel from discovery. It runs only if the first page has no exact listing evidence, and shares its owner authorization and time limit. The initial page is capped at 12 rows when fallback is possible, with at most 20 returned rows overall. At most two Browse searches and their token calls can run. Errors on the fallback preserve the first page. A query beyond the Browse length bound can use the bounded discovery variant.

The existing reviewed Pokémon Special Art, Special Illustration Rare and SIR vocabulary applies narrowly. No unverified Reptilian or sports aliases were added. Every listing still passes the strict identity and cohort matcher. Results show exact listing evidence first, then possible matches. Rejections and the query breakdown are collapsed. Seller grade evidence is counted separately from retrieval and never implies slab authentication or a verified sale.

## Four empty McGonigle windows

Offline interception verified GET /api/v1/market/sales with title query Kevin McGonigle 2025 BCP-79, category sports, graded true, grader PSA, grade 10, newest first, page 1 and at most 20 rows per three-date UTC window. Discovery omits the parallel string; comparison still checks the reviewed printing. The Meowth and Mega Lopunny ex fixtures verify the TCG category, preserved printed fractions and distinct Raw versus numeric grade filters.

The four prior empty windows are owner-reported. No retained provider receipts or scan export were available. In the current handler, an empty result is a valid provider batch with no returned rows before app matching. Failed or unsearched windows are separate. The supplied history cannot distinguish genuine absence from seller-title, date, or provider-filter recall. The new diagnostics display actual query filters, provider HTTP status when known and per-window reported totals. No historical result was reconstructed.

## Lookback and acceptance

The saved-report UI defaults to 7 UTC dates and offers 14 and 30. One owner action can process 3, 5 or 10 provider windows respectively, in signed batches of up to two. Continuations bind the chosen dates, owner session, report and reviewed identity. The browser waits 2.1 seconds between batches, respects the existing ten-request per five-minute limit and stops on failed requests, unknown or exhausted quota, expired authorization or cancellation. It never retries. Older branches retain manual continuation. Partial and empty windows stay visible and imply no valuation.

After CTO review and separate live authorization, reopen the three saved reports on protected Preview. Verify exact and fallback eBay discovery with wrong-parallel and wrong-grade controls. Start Card API acceptance with 7 days and confirm dates, query filters, coverage and quota behavior before longer lookbacks. Preserve the existing Free-tier ephemeral handling, transaction and rights gates, and the distinction between asking prices and independently qualified sales.

Verification passed 828 offline checks, the production build and both packaging checks.
