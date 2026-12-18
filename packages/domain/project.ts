// Money is represented as INR decimal strings at the API boundary and exact paise in calculations.
export function paise(value:string):bigint{
 if(!/^\d{1,12}(\.\d{1,2})?$/.test(value))throw Error('Invalid INR amount');
 const [whole,fraction='']=value.split('.');
 return BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'));
}
export function inr(value:bigint):string{
 const sign=value<0n?'-':'';const abs=value<0n?-value:value;
 return sign+(abs/100n).toString()+'.'+(abs%100n).toString().padStart(2,'0');
}
export function budgetTotals(budgets:string[],orders:{amount:string;applied:string}[],costs:string[]){
 const budget=budgets.reduce((n,v)=>n+paise(v),0n);
 const actual=costs.reduce((n,v)=>n+paise(v),0n);
 const committed=orders.reduce((n,v)=>{const open=paise(v.amount)-paise(v.applied);if(open<0n)throw Error('PO over-applied');return n+open},0n);
 return {budget:inr(budget),actual:inr(actual),openCommitment:inr(committed),exposure:inr(actual+committed),available:inr(budget-actual-committed)};
}
export function permitDisplay(p:{kind:string;status:string;validFrom:Date;validUntil:Date},at:Date){
 if(p.validUntil<at)return 'EXPIRED';
 if(p.kind==='TOR')return 'TOR_ONLY';
 if(p.validFrom>at)return 'NOT_YET_VALID';
 return p.status==='VERIFIED'?'DEMO_REVIEWED':'PENDING_REVIEW';
}
