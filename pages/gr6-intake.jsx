import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {gr6IntakeExpiry} from '../lib/gr6IntakeAccess.mjs';

export async function getServerSideProps({req,res}) {
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('Vary','Cookie, Origin');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 const expiry=gr6IntakeExpiry(req);
 if (!expiry) return {notFound:true};
 const html=await readFile(join(process.cwd(),'benchmarks/preliminary-grading/calibration/intake.html'),'utf8');
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'");
 res.setHeader('X-Content-Type-Options','nosniff');
 res.end(html.replace('GR6_SESSION_EXPIRY',String(expiry)));
 return {props:{}};
}

export default function Gr6Intake() {return null;}
