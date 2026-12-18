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
