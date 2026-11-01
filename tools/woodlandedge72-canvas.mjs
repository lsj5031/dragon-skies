import {writeFileSync} from 'node:fs';
export async function captureCanvas(page,file){
 const data=await page.evaluate(()=>{
  const g=__canopy64.game,r=g.__three.renderer;
  // Drain the actual unchanged scene, then read it in this same JS turn.
  // No compositor request, retained-buffer setting, crop or hidden geometry.
  g.__setTime(0);r.getContext().finish();
  return r.domElement.toDataURL('image/png');
 });
 writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));
}
