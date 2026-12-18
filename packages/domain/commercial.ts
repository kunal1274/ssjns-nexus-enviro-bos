// L0 commercial rules. Decimal strings at the boundary; integer paise and grams for arithmetic.
// No tax calculation, accounting posting, bank transaction or statutory invoice.
import {paise,inr} from './project.ts';
import {grams,kg} from './operations.ts';
export type ChargingMethod='PER_KG'|'PER_COLLECTION'|'FIXED_MONTHLY';
export const calculationVersion='DEMO-CHARGES-1';
export function charge(method:ChargingMethod,rate:string,quantity:string){
 const p=paise(rate);if(p<=0n)throw Error('Positive agreed rate required');
 const q=grams(quantity);if(q<=0n||method!=='PER_KG'&&q!==1000n)throw Error('Invalid billable quantity');
 return inr((p*q+500n)/1000n); // round half up at each immutable source line
}
export function monthlyPeriod(value:string){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))throw Error('Invalid billing month');
 const year=Number(value.slice(0,4)),month=Number(value.slice(5));
 if(year<2000||year>2098)throw Error('Unsupported billing year');
 return {start:new Date(Date.UTC(year,month-1,1)),end:new Date(Date.UTC(year,month,1)),label:value};
}
export function unpaid(total:string,payments:string[]){
 const paid=payments.reduce((a,p)=>a+paise(p),0n),due=paise(total)-paid;
 if(due<0n)throw Error('Payment exceeds reviewed demo balance');
 return {paid:inr(paid),outstanding:inr(due)};
}
export function annualPeriod(year:number){
 if(!Number.isInteger(year)||year<2000||year>2098)throw Error('Invalid report year');
 return {start:new Date(Date.UTC(year,0,1)),end:new Date(Date.UTC(year+1,0,1)),plannedDue:new Date(Date.UTC(year+1,5,30,23,59,59,999))};
}
export function complianceState(input:{due:Date|null;now:Date;complete:boolean;applicabilityKnown:boolean;exception?:boolean;notApplicableReason?:string}){
 if(input.exception)return 'EXCEPTION';
 if(input.notApplicableReason?.trim())return 'NOT_APPLICABLE';
 if(!input.applicabilityKnown)return 'UNKNOWN';
 if(input.due&&input.due<input.now)return 'OVERDUE';
 if(!input.complete)return 'UNKNOWN';
 if(input.due&&input.due.getTime()-input.now.getTime()<=30*86400000)return 'DUE';
 return 'VERIFIED';
}
export function sumKg(values:string[]){return kg(values.reduce((n,v)=>n+grams(v),0n))}
export function sumInr(values:string[]){return inr(values.reduce((n,v)=>n+paise(v),0n))}
