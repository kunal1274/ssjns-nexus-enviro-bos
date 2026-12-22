import {test} from 'node:test';import assert from 'node:assert/strict';import {can,canReview,scopeDecision,mayDeleteEvidence,correction} from '../packages/domain/index.ts';
const at=new Date('2026-12-17T00:00:00Z');const permit={kind:'BMW',scope:'EXISTING' as const,status:'VERIFIED',validFrom:new Date('2026-01-01'),validUntil:new Date('2026-12-31'),capacityKgHr:200,verifiedAt:new Date('2026-01-01'),reviewerId:'reviewer',createdBy:'maker'};
const actor={tenantId:'A',userId:'reviewer',siteIds:['s1'],permissions:['permit:review']};
test('C01 draft expansion rejected; existing unaffected',()=>{const p=[permit,{...permit,scope:'EXPANSION' as const,status:'DRAFT',capacityKgHr:1000}];assert.equal(scopeDecision(p,'EXPANSION',['BMW'],at,1000).allowed,false);assert.equal(scopeDecision(p,'EXISTING',['BMW'],at,200).allowed,true)});
test('C01 expired, ToR-only, insufficient and unreviewed scope rejected',()=>{for(const p of [{...permit,validUntil:new Date('2026-01-02')},{...permit,kind:'TOR'},{...permit,capacityKgHr:100},{...permit,reviewerId:'maker'}])assert.equal(scopeDecision([p],'EXISTING',['BMW'],at,200).allowed,false)});
test('C01 unknown applicability cannot pass',()=>assert.equal(scopeDecision([permit],'EXISTING',[],at,200).allowed,false));
test('C22 tenant/site/permission isolation',()=>{assert.equal(can(actor,'A','s1','permit:review'),true);assert.equal(can(actor,'B','s1','permit:review'),false);assert.equal(can(actor,'A','s2','permit:review'),false);assert.equal(can(actor,'A','s1','permit:write'),false)});
test('C22 maker checker separation',()=>{assert.equal(canReview(actor,'reviewer','A','s1'),false);assert.equal(canReview(actor,'maker','A','s1'),true)});
test('C17 no delete; corrections retain original identifier',()=>{assert.equal(mayDeleteEvidence(),false);const original={id:'old',hash:'original'};assert.deepEqual(correction(original,'new','correction'),{supersedesId:'old',id:'new',reason:'correction'});assert.equal(original.hash,'original');assert.throws(()=>correction(original,'old','same'));assert.throws(()=>correction(original,'new',' '))});

import {paise,inr,budgetTotals,permitDisplay} from '../packages/domain/project.ts';
test('G02 commitments reduce as actuals post, without double counting',()=>{
 assert.deepEqual(budgetTotals(['40000000.00'],[{amount:'5000000.00',applied:'2000000.00'}],['2000000.00']),{budget:'40000000.00',actual:'2000000.00',openCommitment:'3000000.00',exposure:'5000000.00',available:'35000000.00'});
 assert.equal(inr(paise('0.10')+paise('0.20')),'0.30');
 assert.equal(budgetTotals(['100'],[],['120']).available,'-20.00');
 assert.throws(()=>budgetTotals(['100'],[{amount:'20',applied:'21'}],[]));
 assert.throws(()=>paise('1.001'));
});
test('G02 ToR is not a clearance and expired permit is red',()=>{
 const at=new Date('2026-12-18'),p={kind:'TOR',status:'VERIFIED',validFrom:new Date('2026-01-01'),validUntil:new Date('2027-01-01')};
 assert.equal(permitDisplay(p,at),'TOR_ONLY');
 assert.equal(permitDisplay({...p,kind:'CTO',validUntil:new Date('2026-12-01')},at),'EXPIRED');
});

import {grams,kg,reconcile,storageState,demoTaxonomy} from '../packages/domain/operations.ts';
test('G03 receipt variance preserved, mass balance exact and no over-dispatch',()=>{
 const receipt={kind:'RECEIPT',weight:'11.500',residue:null},treatment={kind:'TREATMENT',weight:'11.500',residue:'2.000'},disposal={kind:'DISPOSAL',weight:'2.000',residue:null};
 const b=reconcile('12.000',[receipt,treatment,disposal]);
 assert.equal(b.receiptVarianceKg,'-0.500');assert.equal(b.untreatedClosingKg,'0.000');assert.equal(b.residueClosingKg,'0.000');assert.equal(b.demoTransformationKg,'9.500');
 assert.equal(kg(grams('0.100')+grams('0.200')),'0.300');
 assert.throws(()=>reconcile('12',[receipt,treatment,{...disposal,weight:'2.001'}]));
});
test('G03 age states and illustrative category matrix',()=>{
 const at=new Date('2026-12-18T00:00:00Z');
 assert.equal(storageState(null,at,'DEMO_RED'),'UNKNOWN_GENERATION_TIME');
 assert.equal(storageState(new Date(at.getTime()-49*3600000),at,'DEMO_RED'),'DEMO_AGE_ALERT');
 assert.equal(storageState(new Date(at.getTime()-3600000),at,'OTHER'),'UNKNOWN_APPLICABILITY');
 assert.equal(demoTaxonomy.DEMO_RED,'SIM_B');
});

import {charge,monthlyPeriod,annualPeriod,unpaid,complianceState} from '../packages/domain/commercial.ts';
test('G04 exact contract pricing and per-line rounding',()=>{
 assert.equal(charge('PER_KG','25.00','11.500'),'287.50');assert.equal(charge('PER_KG','0.01','0.500'),'0.01');
 assert.equal(charge('PER_COLLECTION','180','1.000'),'180.00');assert.equal(charge('FIXED_MONTHLY','1200','1'),'1200.00');
 assert.throws(()=>charge('PER_COLLECTION','180','2'));assert.throws(()=>charge('PER_KG','0','1'));
});
test('G04 month/year UTC bounds and demo receivable reconciliation',()=>{
 assert.equal(monthlyPeriod('2026-12').end.toISOString(),'2027-01-01T00:00:00.000Z');
 assert.equal(annualPeriod(2025).end.toISOString(),'2026-01-01T00:00:00.000Z');
 assert.deepEqual(unpaid('287.50',['100','87.50']),{paid:'187.50',outstanding:'100.00'});
 assert.throws(()=>unpaid('100',['100.01']));assert.throws(()=>monthlyPeriod('2026-13'));
});
test('C26 unavailable evidence is never verified and missing applicability remains unknown',()=>{
 const now=new Date('2026-12-18Z'),due=new Date('2027-01-01Z');
 assert.equal(complianceState({now,due,complete:false,applicabilityKnown:true}),'UNKNOWN');
 assert.equal(complianceState({now,due,complete:true,applicabilityKnown:false}),'UNKNOWN');
 assert.equal(complianceState({now,due,complete:true,applicabilityKnown:true}),'DUE');
 assert.equal(complianceState({now,due:new Date('2026-01-01Z'),complete:true,applicabilityKnown:true}),'OVERDUE');
 assert.equal(complianceState({now,due:null,complete:false,applicabilityKnown:false,notApplicableReason:'Reviewed justification'}),'NOT_APPLICABLE');
});

import {assessMeasurement,freshness} from '../packages/domain/telemetry.ts';
test('G06 synthetic bands, exact decimals and bad quality never imply pass',()=>{
 const p={unit:'demo-index',minValue:'0',maxValue:'80.000'},c={validFrom:new Date('2026-01-01'),validUntil:new Date('2026-12-31'),evidenceAccepted:true};
 const d={unit:'demo-index',value:'80.000',quality:'GOOD',observedAt:at};
 assert.equal(assessMeasurement(d,p,c),'SIMULATED_WITHIN_RANGE');
 assert.equal(assessMeasurement({...d,value:'80.001'},p,c),'SIMULATED_EXCEEDANCE');
 assert.equal(assessMeasurement({...d,unit:'wrong'},p,c),'INVALID_UNIT');
 assert.equal(assessMeasurement({...d,quality:'BAD'},p,c),'QUALITY_UNKNOWN');
 assert.equal(assessMeasurement(d,p,null),'CALIBRATION_UNKNOWN');
 assert.equal(assessMeasurement(d,p,{...c,evidenceAccepted:false}),'CALIBRATION_UNKNOWN');
 assert.equal(assessMeasurement(d,p,{...c,validUntil:new Date('2026-01-02')}),'CALIBRATION_EXPIRED');
});
test('G06 absent, stale and overdue sample are distinct, freshness independent of report period',()=>{
 assert.equal(freshness(null,at,60,'SENSOR'),'NO_DATA');
 assert.equal(freshness(null,at,60,'LAB_SAMPLE'),'MISSING_SAMPLE');
 assert.equal(freshness(new Date(at.getTime()-61*60000),at,60,'SENSOR'),'STALE');
 assert.equal(freshness(new Date(at.getTime()-61*60000),at,60,'LAB_SAMPLE'),'OVERDUE_SAMPLE');
 assert.equal(freshness(new Date(at.getTime()-60*60000),at,60,'SENSOR'),'FRESH');
 assert.equal(freshness(new Date(at.getTime()+1),at,60,'SENSOR'),'FUTURE_TIMESTAMP');
});
