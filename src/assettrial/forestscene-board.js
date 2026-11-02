const status=document.querySelector('#status'),button=document.querySelector('#load');
function link(text,url){const a=document.createElement('a');a.textContent=text;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function paragraph(parent,text){const p=document.createElement('p');p.textContent=text;parent.append(p);}
let loading=false;
async function load(){
 if(loading||button.disabled)return;loading=true;status.textContent='Loading local previews';
 try{
  const response=await fetch('/forestscene-board/PROVENANCE.json');if(!response.ok)throw Error('Provenance HTTP '+response.status);
  const proof=await response.json(),complete=document.querySelector('#complete'),scene=proof.newCompleteScene;
  const title=document.createElement('h2');title.textContent='New complete source acquired: '+scene.title;complete.append(title);
  paragraph(complete,`${scene.sourceFiles} original files, ${scene.sourceObjects} Blender objects, ${scene.sourceMaterials} materials. Complete archive ${(scene.archiveBytes/1e9).toFixed(3)} GB. CC0. Not yet a validated Three.js/game port.`);
  complete.append(link('Official scene',scene.official),' · ',link('Creator project',scene.authorSource),' · ',link('CC0 redistribution rights',scene.licenseURL));
  paragraph(complete,scene.integration);
  for(const candidate of proof.candidates){
   const card=document.createElement('article'),heading=document.createElement('h2'),image=document.createElement('img');
   heading.textContent=candidate.title;card.append(heading);
   const credit=document.createElement('p');credit.append('By ',link(candidate.author,candidate.authorURL),' · ',link(candidate.license,candidate.licenseURL),' · ',link('Official model',candidate.source));card.append(credit);
   image.alt=candidate.title+' official author preview, not in-game rendering';image.src='/forestscene-board/'+candidate.preview;card.append(image);
   paragraph(card,`${candidate.triangles.toLocaleString()} published triangles; ${candidate.textures} published textures. Preview bytes unchanged. Model archive not acquired.`);
   paragraph(card,candidate.access);
   const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent='Exact attribution, source and local hash';pre.textContent=JSON.stringify(candidate,null,2);details.append(summary,pre);card.append(details);document.querySelector('#candidates').append(card);
   await image.decode();
  }
  status.textContent='Loaded, 2 new local previews; no game integration or quality acceptance';button.disabled=true;window.__forestSceneBoard={proof,loaded:true};
 }catch(error){document.querySelector('#candidates').replaceChildren();document.querySelector('#complete').replaceChildren();status.textContent='Failed: '+error.message;}
 finally{loading=false;}
}
button.addEventListener('click',()=>void load());
