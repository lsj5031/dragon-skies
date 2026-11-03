import * as THREE from 'three';

// Embedded bytes already belong to this parser. Do not fetch them back through
// a temporary blob URL (Chromium can fail that transport with ERR_UNEXPECTED).
export function installNativeEmbeddedImages(parser,{own,guard,report}){
 const original=parser.loadImageSource.bind(parser);
 parser.loadImageSource=(index,loader)=>{
  const source=parser.json.images[index];
  if(source.bufferView===undefined||!loader.isImageBitmapLoader)return original(index,loader);
  if(parser.sourceCache[index]!==undefined)return parser.sourceCache[index].then(texture=>texture.clone());
  const promise=parser.getDependency('bufferView',source.bufferView).then(async bytes=>{
   const image=await createImageBitmap(new Blob([bytes],{type:source.mimeType}),{...loader.options,colorSpaceConversion:'none'});
   const texture=new THREE.Texture(image);texture.needsUpdate=true;
   if(source.extras&&typeof source.extras==='object')Object.assign(texture.userData,source.extras);
   texture.userData.mimeType=source.mimeType;own(texture);guard();
   report.images.push({index,name:source.name??null,mimeType:source.mimeType,width:image.width,height:image.height});
   return texture;
  }).catch(error=>{report.errors.push({index,name:source.name??null,bufferView:source.bufferView,error:error.message});throw error;});
  parser.sourceCache[index]=promise;return promise;
 };
}
