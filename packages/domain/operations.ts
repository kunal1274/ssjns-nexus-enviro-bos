// L0 synthetic categories and methods; no actual procedures, limits or legal applicability.
export const demoTaxonomy={DEMO_YELLOW:'SIM_A',DEMO_RED:'SIM_B',DEMO_WHITE:'SIM_C',DEMO_BLUE:'SIM_D'} as const;
export type WasteCategory=keyof typeof demoTaxonomy;
export const taxonomyVersion='SIM-2026-01';
export function grams(value:string):bigint{
 if(!/^\d{1,9}(\.\d{1,3})?$/.test(value))throw Error('Invalid kg decimal');
 const [whole,fraction='']=value.split('.');return BigInt(whole)*1000n+BigInt(fraction.padEnd(3,'0'));
}
export function kg(n:bigint):string{const v=n<0n?-n:n;return (n<0n?'-':'')+(v/1000n)+'.'+(v%1000n).toString().padStart(3,'0')}
export function storageState(generatedAt:Date|null,at:Date,category:string){
 if(!generatedAt)return 'UNKNOWN_GENERATION_TIME';
 if(!Object.hasOwn(demoTaxonomy,category))return 'UNKNOWN_APPLICABILITY';
 if(generatedAt>at)return 'UNKNOWN_GENERATION_TIME';
 // Illustrative alert threshold for demo taxonomy only; EHS verifies site-specific applicability.
 return at.getTime()-generatedAt.getTime()>48*3600000?'DEMO_AGE_ALERT':'WITHIN_DEMO_WINDOW';
}
export type EventSummary={kind:string;weight:string|null;residue:string|null};
export function reconcile(collected:string,events:EventSummary[]){
 const received=events.find(e=>e.kind==='RECEIPT'),treated=events.find(e=>e.kind==='TREATMENT'),disposed=events.filter(e=>e.kind==='DISPOSAL');
 const c=grams(collected),r=received?grams(received.weight!):0n,t=treated?grams(treated.weight!):0n,res=treated?grams(treated.residue!):0n,d=disposed.reduce((n,e)=>n+grams(e.weight!),0n);
 if(t>r||res>t||d>res)throw Error('Mass balance violation');
 return {collectedKg:kg(c),receivedKg:received?kg(r):null,receiptVarianceKg:received?kg(r-c):null,treatedKg:kg(t),untreatedClosingKg:kg(r-t),residueGeneratedKg:kg(res),residueDispatchedKg:kg(d),residueClosingKg:kg(res-d),demoTransformationKg:kg(t-res)};
}
