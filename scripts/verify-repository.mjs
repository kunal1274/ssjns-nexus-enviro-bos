import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
// Lightweight release hygiene check, not a comprehensive secret scanner.
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const flagged=[];
for(const f of files){
 const name=f.split('/').at(-1);
 if((name==='.env'||name?.startsWith('.env.'))&&name!=='.env.example'||/\.(dump|pgdump|snapshot\.json|pem|key)$/i.test(f)||f.startsWith('backups/'))flagged.push(f);
 if(/\.(ts|tsx|js|mjs|json|ya?ml|md|sh|ps1|txt|sql)$/.test(f)){
  if(f==='scripts/verify-repository.mjs')continue;
  const content=readFileSync(f,'utf8');
  if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,}|sk-proj-[A-Za-z0-9_-]{40,}/.test(content))flagged.push(f);
 }
}
if(flagged.length){console.error('Potential credential/backup paths (contents withheld):', [...new Set(flagged)]);process.exitCode=1}
else console.log('Tracked-file hygiene: no private env, backup/key files or selected token patterns found.');
