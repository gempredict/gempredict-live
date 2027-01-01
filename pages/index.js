import {cq5SurfaceEnabled} from '../lib/cq5Surface.mjs';
import {geminiCapturePilotBranch} from '../lib/geminiCapturePilot.mjs';
import {guidedCaptureBranch,isCollectorGradeBranch} from '../lib/collectorGrade.mjs';
import { diagnosticDeployment } from '../lib/scanDiagnosticsAuth.mjs';
import { preliminaryPsaBranch, practicalPsaBranch, tentativePsaBranch } from '../lib/preliminaryPsa.mjs';
/// GemPredict — Homepage with SEO metadata
import Head from "next/head";
import App from "../src/App";
import { catalogConfiguration,catalogPreviewBranches } from "../lib/catalogPreviewConfiguration.mjs";
import { captureMarketAvailability, cardApiPilotPage, collectorDashboardBranch, catalogFoundationBranch, comparablesBranch, salesLookbackBranch, gradingEconomicsBranch, priceConfirmationRepairBranch, crosswalkBranch } from "../lib/cardApiSalesPilot.mjs";

export function getServerSideProps({req,res}) {
  const ownerToolsAvailable=!!diagnosticDeployment(req);
  const pilot=captureMarketAvailability(req)??([collectorDashboardBranch,catalogFoundationBranch,comparablesBranch,salesLookbackBranch,gradingEconomicsBranch,priceConfirmationRepairBranch,crosswalkBranch,...catalogPreviewBranches].includes(process.env.VERCEL_GIT_COMMIT_REF)?cardApiPilotPage(req):null);
  const gradingPreview=([preliminaryPsaBranch,practicalPsaBranch,tentativePsaBranch].includes(process.env.VERCEL_GIT_COMMIT_REF)||isCollectorGradeBranch(process.env.VERCEL_GIT_COMMIT_REF))&&ownerToolsAvailable;
  const capturePilot=process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF===geminiCapturePilotBranch;
  const guidedCapture=capturePilot||process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF===guidedCaptureBranch;
  if (pilot||gradingPreview||guidedCapture||ownerToolsAvailable) res.setHeader('Cache-Control','private, no-store, max-age=0');
  return {props:{ownerToolsAvailable,surfacePilot:cq5SurfaceEnabled(),capturePilot,guidedCapture,gradingPreview,collectorPreview:gradingPreview&&isCollectorGradeBranch(process.env.VERCEL_GIT_COMMIT_REF),marketDashboard:pilot?{...(pilot.availability?{availability:pilot.availability}:{}),today:pilot.today,earliest:pilot.earliest,catalogEvidence:[catalogFoundationBranch,comparablesBranch,salesLookbackBranch,gradingEconomicsBranch,priceConfirmationRepairBranch,crosswalkBranch,...catalogPreviewBranches].includes(process.env.VERCEL_GIT_COMMIT_REF),comparableEvidence:[comparablesBranch,salesLookbackBranch,gradingEconomicsBranch,priceConfirmationRepairBranch,crosswalkBranch,...catalogPreviewBranches].includes(process.env.VERCEL_GIT_COMMIT_REF),automaticLookback:pilot.automaticLookback===true,lookback:pilot.lookback===true,catalogStatus:catalogPreviewBranches.includes(process.env.VERCEL_GIT_COMMIT_REF)?catalogConfiguration().status:null}:null}};
}


export default function Home({marketDashboard,gradingPreview,collectorPreview,guidedCapture,capturePilot,surfacePilot,ownerToolsAvailable}) {
  return (
    <>
      <Head>
        <title>GemPredict — Smarter Decisions for Trading Card Collectors</title>

        <meta
          name="description"
          content="GemPredict helps collectors know what to do with their cards—and why. Evaluate card identity, visible condition, market evidence, grading outcomes, and total costs to decide whether to grade, sell, hold, or inspect further."
        />

        <meta name="referrer" content="no-referrer" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <meta
          property="og:title"
          content="GemPredict — Know What to Do With Your Cards"
        />

        <meta
          property="og:description"
          content="GemPredict helps collectors make smarter decisions by bringing together card identity, visible condition, market evidence, grading outcomes, and total costs."
        />

        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://gempredict.com" />

        <meta name="twitter:card" content="summary_large_image" />

        <meta
          name="twitter:title"
          content="GemPredict — Know What to Do With Your Cards"
        />

        <meta
          name="twitter:description"
          content="See whether to grade, sell, hold, or take a closer look—and understand why."
        />

        <link rel="canonical" href="https://gempredict.com" />
      </Head>

      <App ownerToolsAvailable={ownerToolsAvailable} surfacePilot={surfacePilot} capturePilot={capturePilot} guidedCapture={guidedCapture} marketDashboard={marketDashboard} gradingPreview={gradingPreview} collectorPreview={collectorPreview} />
    </>
  );
}