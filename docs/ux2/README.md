# UX2 design direction

The prototype is a self-contained HTML review file. Build it from the repository root with `node docs/ux2/build.mjs /tmp/GemPredict-UX2.html`, then open the output in a browser. It uses fictional cards and sample market rows. The worksheet runs the existing GemPredict scenario engine against local inputs. The scanner illustrates the flow with synthetic imagery. The file makes no network requests and keeps its sample state in memory.

## Review findings and proposed layout

| Surface | Finding in the current app | Prototype direction |
| --- | --- | --- |
| Home | Landing content, scanner inputs, Library, and owner actions compete on one page. | A clear Scan action and a recent-report shortcut. Three primary destinations cover Home, Scan, and Collection. |
| Scanner | The capture pilot supplies useful guidance and recovery controls, while scan modes and diagnostics add noise around the main action. | One camera canvas and one next action per side. Retake stays within the flow. Preserve the existing auto-capture, manual capture, uploads, identity-only and full analysis entry points, and all current evidence and spend rules in any implementation. |
| Card Collection | Search and reopening already work, but the Library is embedded in the scanner page. | A dedicated, searchable collection. Open a report from its row and keep the card context when entering Market or Economics. Keep missing-session, empty, error and delete states in the integration. |
| Grading reports | Conditions, identity evidence and provenance are available, but actionable guidance competes with repeated qualifiers and controls. | Lead with the card and the supported conclusion or reason for no estimate. Put the next physical inspection under that summary. Keep full identity, condition, and photo details expandable. |
| Market Intelligence | Asking and sold prices are correctly separate. The customer sees Preview terminology and authorization in the report flow. | Separate active listings and reported sales. Lead with the price type and match evidence. Show a concise availability message wherever access is restricted. Keep actual research authorization and restricted rows behind the owner gate. |
| Grading Economics | UX1 established a usable worksheet. Technical terminology still competes with the comparison. | Use “Keep after raw sale,” “Graded price to break even,” and “Versus selling raw.” Show a signed amount plus More, Less or Same. Preserve precise expense and ROI terminology in Advanced Options. |
| Owner diagnostics | Scan diagnostics, validation controls, demo actions and research authorization appear in several customer areas. | Put privileged actions in a separate Owner Tools surface. Link redacted failures to it only for an authorized owner. Keep useful customer errors in context. Every real owner action must continue to require its current server-side authorization and spending checks. The prototype’s `#owner` view illustrates locked and authorized states without accessing actual controls. |

## Design system

Warm paper surfaces, forest-green action color, restrained gold accents, serif headings, and system body text give the card content priority. Use shared color, typography, spacing, and radius tokens, with a single action hierarchy and touch targets at least 44 px high. Positive and negative outcomes have text and signs as well as color. The prototype uses a bottom navigation bar on phones and a header navigation on wide screens.

For implementation, keep `GuidedCardCapture`, Library authentication and report reopening, `MarketDashboard`, the report evidence components and the scenario engine behind the revised shell. Compare a shell-only change against a broader page rewrite. The shell approach minimizes regression risk and is sufficient to test the navigation hypothesis. Review navigation and terminology with the owner before any production redesign, then tackle one surface at a time with MI4.3 recovery and protected-action checks.

## Owner review

Start at Home, capture both sample sides, and open the sample report. Inspect a collapsed evidence section. Switch from Market to Economics, load example costs, edit a resale price and go Back. Reopen a different card in Collection to verify the context is visibly separate. In the owner review copy, append `#owner` to inspect the two simulated owner states. Confirm which layout and terms should carry into an implementation.

## Prototype verification

Chromium exercised all six customer views, sample capture and retake, collection filtering, Back and Forward, per-card worksheet separation, and the owner-state illustration. The worksheet fit at 320, 390 and 1024 px without horizontal overflow. The existing engine returned $90 raw net, $127.78 graded break-even, and differences of −$16, +$2 and +$47 for the illustrative grade scenarios. The browser made zero external HTTP requests. This validates the prototype interaction, with real-device and protected integration acceptance still ahead.

## UX2.1 visual concepts

- **Premium Classic** carries forward cream, black and gold, with warm borders and serif headlines.
- **Modern Luxury** uses dark charcoal surfaces, muted emerald for selection and readable gold actions.
- **Modern Collector** uses a clean light palette, emerald accents and firmer sans-serif headings.

The same card, content, controls and navigation are present in every theme. The concept selector changes appearance without changing the current route or worksheet draft. The front and back scanner examples are simulated. The Pierce and Ember fronts are original fictional illustrations created for this prototype. Market summaries emphasize separate asking and reported sale amounts, with technical evidence available in disclosures.

Review Home, Scan, Collection, Report, Market and Economics at phone width. Try switching concepts while editing a scenario and confirm the values remain. The simulated owner surface remains at `#owner`, outside primary navigation. The build in this branch exposes no provider API routes and requires the existing Vercel Preview branch context.
