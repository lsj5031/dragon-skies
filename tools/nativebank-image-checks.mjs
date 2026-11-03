import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {installNativeEmbeddedImages} from '../src/assettrial/nativebank-images.js';

const previous=globalThis.createImageBitmap,owned=[],options=[],report={images:[],errors:[]};
let calls=0,aborted=false,finish;
globalThis.createImageBitmap=async(blob,o)=>{calls++;options.push(o);assert.equal(blob.type,'image/png');return {width:4,height:2,close(){}};};
const parser={json:{images:[{bufferView:2,mimeType:'image/png',name:'source-floor',extras:{source:'licensed'}}]},sourceCache:{},getDependency:async(type,id)=>{assert.equal(type,'bufferView');assert.equal(id,2);return new Uint8Array([1,2,3]);},loadImageSource(){throw Error('Embedded URL transport must not run');}};
const own=r=>owned.push(r),guard=()=>{if(aborted)throw Error('cancelled');};
try{
 installNativeEmbeddedImages(parser,{own,guard,report});
 const loader={isImageBitmapLoader:true,options:{premultiplyAlpha:'none'}};
 const first=await parser.loadImageSource(0,loader),second=await parser.loadImageSource(0,loader);
 assert.equal(calls,1);assert.notEqual(first,second);assert.equal(first.source,second.source);assert.equal(first.userData.source,'licensed');assert.equal(first.userData.mimeType,'image/png');assert.deepEqual(options[0],{premultiplyAlpha:'none',colorSpaceConversion:'none'});assert.equal(report.images.length,1);
 const late={...parser,sourceCache:{}},lateReport={images:[],errors:[]};globalThis.createImageBitmap=()=>new Promise(r=>{finish=r;});
 installNativeEmbeddedImages(late,{own,guard,report:lateReport});const pending=late.loadImageSource(0,loader);await Promise.resolve();aborted=true;finish({width:4,height:2,close(){}});await assert.rejects(pending,/cancelled/);assert.equal(owned.length,2);assert.equal(lateReport.errors.length,1);
 const bad={...parser,sourceCache:{}},badReport={images:[],errors:[]};globalThis.createImageBitmap=async()=>{throw Error('decode failed');};aborted=false;
 installNativeEmbeddedImages(bad,{own,guard,report:badReport});await assert.rejects(bad.loadImageSource(0,loader),/decode failed/);assert.equal(badReport.errors[0].name,'source-floor');
 const result={pass:true,checks:6,sharedSourceSingleDecode:true,decodeOptionsPreserved:true,sourceExtrasPreserved:true,ownedBeforeAbortGuard:true,decodeFailureAttributed:true,scope:'unit dependency/ownership fixtures; real asset flight is separate'};
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 first.dispose();second.dispose();owned[1].dispose();
}finally{globalThis.createImageBitmap=previous;}
