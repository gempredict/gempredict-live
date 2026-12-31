import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function getServerSideProps({res}) {
  if (process.env.VERCEL_ENV !== 'preview' ||
      process.env.VERCEL_GIT_COMMIT_REF !== 'preview/ux2-design') return {notFound:true};

  const prototype = await readFile(join(process.cwd(), 'docs/ux2/review.generated.html'));
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; img-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'");
  res.end(prototype);
  return {props:{}};
}

export default function Prototype() {
  return null;
}
