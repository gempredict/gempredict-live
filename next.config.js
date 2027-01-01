/** @type {import('next').NextConfig} */
const nextConfig = {
 reactStrictMode: true,
 webpack(config,{isServer}) {
  if(!isServer) config.resolve.fallback={...config.resolve.fallback,fs:false,path:false,crypto:false};
  return config;
 },
 outputFileTracingIncludes:{'/gr6-intake':['./benchmarks/preliminary-grading/calibration/intake.html'],'/api/predict':['./data/tcgdex/reviewed-sets.json','./data/tcgdex/reviewed-source.json','./data/tcgdex/upstream-snapshot.json','./data/tcgdex/LICENSE']}
};
module.exports = nextConfig;
