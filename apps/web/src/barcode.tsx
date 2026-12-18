import React,{useEffect,useRef,useState} from 'react';
import JsBarcode from 'jsbarcode';
import {BrowserMultiFormatReader,type IScannerControls} from '@zxing/browser';

export function BarcodeTools({value,onRead,allowGenerate=false,labelAllowed=true}:{value:string;onRead:(code:string,source:'LOCAL_DEMO'|'EXTERNAL_DEMO')=>void;allowGenerate?:boolean;labelAllowed?:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),video=useRef<HTMLVideoElement>(null),controls=useRef<IScannerControls|null>(null),generation=useRef(0),reader=useRef<BrowserMultiFormatReader|null>(null);
 const [camera,setCamera]=useState(false),[reading,setReading]=useState(false),[message,setMessage]=useState(''),[valid,setValid]=useState(false);
 const printable=labelAllowed&&/^[\x20-\x7E]{1,80}$/.test(value);
 useEffect(()=>{
  if(!canvas.current||!printable){setValid(false);return}
  try{JsBarcode(canvas.current,value,{format:'CODE128',width:2,height:76,margin:16,displayValue:true,fontSize:14,background:'#ffffff',lineColor:'#17242a'});setValid(true)}catch{setValid(false)}
 },[value,printable]);
 const stop=()=>{generation.current++;controls.current?.stop();controls.current=null;const stream=video.current?.srcObject;if(stream instanceof MediaStream)stream.getTracks().forEach(t=>t.stop());if(video.current)video.current.srcObject=null;setCamera(false)};
 useEffect(()=>()=>{generation.current++;controls.current?.stop();const stream=video.current?.srcObject;if(stream instanceof MediaStream)stream.getTracks().forEach(t=>t.stop())},[]);
 function detected(code:string){if(!code.trim()||code.length>160){setMessage('Barcode text is empty or too long for this demo');return}onRead(code,'EXTERNAL_DEMO');setMessage('Barcode decoded: '+code+' · verify before recording')}
 async function image(file:File|undefined){if(!file)return;if(file.size>10*1024*1024||!/^image\/(png|jpeg|webp|bmp|gif)$/.test(file.type)){setMessage('Choose a supported image (PNG/JPEG/WebP/BMP/GIF) up to 10 MB');return}
  setReading(true);setMessage('');const url=URL.createObjectURL(file);try{const r=await new BrowserMultiFormatReader().decodeFromImageUrl(url);detected(r.getText())}catch{setMessage('No readable barcode found. Try a sharp image with the whole label visible.')}finally{URL.revokeObjectURL(url);setReading(false)}
 }
 async function start(){
  if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){setMessage('Camera requires HTTPS or localhost and browser camera permission. Use image upload or USB scanner instead.');return}
  stop();const n=++generation.current;setCamera(true);setMessage('Starting camera…');
  try{reader.current??=new BrowserMultiFormatReader();const c=await reader.current.decodeFromConstraints({video:{facingMode:{ideal:'environment'}},audio:false},video.current!, (result,_err,ctl)=>{
   if(result&&n===generation.current){ctl.stop();stop();detected(result.getText())}
  });if(n!==generation.current){c.stop();return}controls.current=c;setMessage('Point the camera at a barcode; scanning stops after detection.')}catch{if(n===generation.current){stop();setMessage('Camera was unavailable or permission was denied. Upload an image or use a USB scanner.')}}
 }
 function download(){if(!valid||!canvas.current)return;const a=document.createElement('a');a.download='demo-label-'+value.replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,64)+'.png';a.href=canvas.current.toDataURL('image/png');a.click()}
 function generate(){const code='DEMO-'+crypto.randomUUID().replaceAll('-','').slice(0,20).toUpperCase();onRead(code,'LOCAL_DEMO');setMessage('New local identifier generated. Record the package to persist it.')}
 return <div className="barcode-tools" data-tour="ops-barcode-tools">
  <div className="barcode-tool-head"><div><h3>Barcode label & scanner</h3><small>Local Code 128 demo label · no regulator-format claim</small></div>{allowGenerate&&<button type="button" className="secondary" onClick={generate}>Generate barcode</button>}</div>
  {printable&&<div className="barcode-preview"><canvas ref={canvas} aria-label="Generated Code 128 barcode"/>{valid&&<button type="button" className="secondary" onClick={download}>Download label PNG</button>}</div>}
  <div className="barcode-action-row"><label className="file-control">Decode barcode image<input aria-label="Barcode image" type="file" accept="image/png,image/jpeg,image/webp,image/bmp,image/gif" disabled={reading} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';void image(f)}}/></label><button type="button" className="secondary" disabled={camera||reading} onClick={start}>Start camera scan</button>{camera&&<button type="button" className="secondary" onClick={stop}>Stop camera</button>}</div>
  <video ref={video} autoPlay playsInline muted className={camera?'barcode-video':'barcode-video hidden-video'}/>
  <p className="barcode-help">USB/Bluetooth scanner: focus the barcode text box and scan. Review the decoded identifier before submitting. Images and video are decoded locally in the browser.</p>
  {message&&<p className="barcode-message" aria-live="polite">{message}</p>}
 </div>
}
