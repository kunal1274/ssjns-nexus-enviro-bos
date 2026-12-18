import {readFileSync} from 'node:fs';
// Audit may be unavailable or yield findings. Report rather than claiming production clearance.
// Any high/critical findings require explicit review before a release decision.
for(const f of process.argv.slice(2)){
 try{
  const d=JSON.parse(readFileSync(f,'utf8'));
  if(d.error||!d.metadata?.vulnerabilities){console.log(f+': AUDIT_UNAVAILABLE');continue}
  console.log(f+': '+JSON.stringify(d.metadata.vulnerabilities));
  for(const [name,v] of Object.entries(d.vulnerabilities??{}))console.log(JSON.stringify({name,severity:v.severity,isDirect:v.isDirect,range:v.range,fixAvailable:v.fixAvailable}));
 }catch{console.log(f+': AUDIT_UNAVAILABLE')}
}
