export type Actor={tenantId:string;userId:string;siteIds:string[];permissions:string[]};
export type Permit={kind:string;scope:'EXISTING'|'EXPANSION';status:string;validFrom:Date;validUntil:Date;capacityKgHr:number|null;verifiedAt:Date|null;reviewerId:string|null;createdBy:string};
export function can(a:Actor,tenantId:string,siteId:string,permission:string){return a.tenantId===tenantId&&a.siteIds.includes(siteId)&&a.permissions.includes(permission);}
export function scopeDecision(permits:Permit[],scope:Permit['scope'],requiredKinds:string[],at:Date,capacity:number){
 if(!Number.isFinite(capacity)||capacity<=0||!Number.isFinite(at.getTime())||!requiredKinds.length)return {allowed:false,reason:'UNVERIFIED_REQUIREMENTS'};
 const missing=requiredKinds.filter(kind=>!permits.some(p=>p.kind===kind&&p.scope===scope&&p.status==='VERIFIED'&&p.verifiedAt!==null&&p.verifiedAt<=at&&!!p.reviewerId&&p.reviewerId!==p.createdBy&&p.validFrom<=at&&p.validUntil>=at&&p.capacityKgHr!==null&&p.capacityKgHr>=capacity));
 return {allowed:missing.length===0,missing,reason:missing.length?'MISSING_VERIFIED_SCOPE':'DEMO_SCOPE_CHECK_ONLY'};
}
export function canReview(a:Actor,createdBy:string,tenantId:string,siteId:string){return a.userId!==createdBy&&can(a,tenantId,siteId,'permit:review');}
export function mayDeleteEvidence(){return false;} // No deletion path in G01, including after retention; legal hold review later.
export function correction<T extends {id:string}>(original:T,replacementId:string,reason:string){if(!reason.trim()||!replacementId||replacementId===original.id)throw new Error('Correction requires reason and new identifier');return {supersedesId:original.id,id:replacementId,reason:reason.trim()};}
