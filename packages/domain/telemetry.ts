// Demonstration ranges only; never infer regulatory compliance or operate equipment.
export type Assessment='SIMULATED_WITHIN_RANGE'|'SIMULATED_EXCEEDANCE'|'INVALID_UNIT'|'QUALITY_UNKNOWN'|'CALIBRATION_UNKNOWN'|'CALIBRATION_EXPIRED';
export type Calibration={validFrom:Date;validUntil:Date;evidenceAccepted:boolean};
export function assessMeasurement(input:{value:string;unit:string;quality:string;observedAt:Date},point:{unit:string;minValue:string|null;maxValue:string|null},calibration:Calibration|null):Assessment{
 if(input.unit!==point.unit)return 'INVALID_UNIT';
 if(input.quality!=='GOOD')return 'QUALITY_UNKNOWN';
 if(!calibration?.evidenceAccepted||input.observedAt<calibration.validFrom)return 'CALIBRATION_UNKNOWN';
 if(input.observedAt>calibration.validUntil)return 'CALIBRATION_EXPIRED';
 const scaled=(n:string)=>{if(!/^-?\d+(\.\d{1,3})?$/.test(n))throw Error('Invalid decimal');const neg=n.startsWith('-'),[w,f='']=n.replace(/^-/,'').split('.');return (neg?-1n:1n)*(BigInt(w)*1000n+BigInt(f.padEnd(3,'0')))};
 const v=scaled(input.value);
 if((point.minValue!==null&&v<scaled(point.minValue))||(point.maxValue!==null&&v>scaled(point.maxValue)))return 'SIMULATED_EXCEEDANCE';
 return 'SIMULATED_WITHIN_RANGE';
}
export function freshness(latest:Date|null,now:Date,minutes:number,sourceType:string){
 if(!latest)return sourceType==='LAB_SAMPLE'?'MISSING_SAMPLE':'NO_DATA';
 if(latest>now)return 'FUTURE_TIMESTAMP';
 if(now.getTime()-latest.getTime()>minutes*60000)return sourceType==='LAB_SAMPLE'?'OVERDUE_SAMPLE':'STALE';
 return 'FRESH';
}
