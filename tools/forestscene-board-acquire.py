"""Download only exact public previews selected through saved Tinyfish evidence."""
import hashlib,json,urllib.request,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
evidence=Path(sys.argv[1]).resolve();dest=ROOT/'public/forestscene-board';dest.mkdir(exist_ok=True)
def response(name):
 return json.loads((evidence/name).read_text().splitlines()[0])
rows=[]
for metadata in ['forest-road-files.json','candidate-two.json']:
 for result in response(metadata)['results']:
  if not result['url'].startswith('https://api.sketchfab.com/v3/models/'):continue
  model=json.loads(result['text']);assert model['license']['slug']=='by' and not model['isProtected']
  preview=max(model['thumbnails']['images'],key=lambda x:x['width'])
  name='dirt-road.jpg' if model['uid'].startswith('c467') else 'amethyst-forest.jpg';path=dest/name
  with urllib.request.urlopen(urllib.request.Request(preview['url'],headers={'User-Agent':'DragonSkies-LocalLicensedSceneBoard/1.0'}),timeout=25) as r:
   data=r.read();assert r.status==200 and data[:2]==b'\xff\xd8'
  path.write_bytes(data)
  access='Anonymous archive endpoint returned Tinyfish target_http_error, no numeric HTTP status. Author packed Blender link also recorded; no account/gate/bypass.' if model['uid'].startswith('c467') else 'Official page lists a free download. Archive access was not tested; no model archive acquired or access status invented.'
  rows.append({'id':model['uid'],'title':model['name'],'author':model['user']['displayName'],'authorURL':model['user']['profileUrl'],'source':model['viewerUrl'],'license':'CC-BY-4.0','licenseURL':'https://creativecommons.org/licenses/by/4.0/','permission':'Official model metadata: Author must be credited. Commercial use is allowed. Creative Commons allows sharing/adaptation; author scene preview displayed unmodified with attribution/source/license. No endorsement.','preview':name,'previewURL':preview['url'],'previewBytes':len(data),'previewSHA256':hashlib.sha256(data).hexdigest(),'previewSize':[preview['width'],preview['height']],'changes':'None to preview bytes; CSS contain only.','triangles':model['faceCount'],'textures':model['textureCount'],'animations':model['animationCount'],'price':model.get('price'),'archiveAcquired':False,'access':access,'metadataEvidence':metadata,'description':model['description']})
assert len(rows)==2
archive=json.loads((evidence/'scene-acquisition-resume.json').read_text());source=json.loads((evidence/'source-inspection.json').read_text())
report={'mode':'isolated opt-in acquisition board, not game integration or CG acceptance','research':'Tinyfish search query/fetch content get only; no browser/agent research','candidates':rows,'newCompleteScene':{'title':'Poly Haven Pine Forest complete authored scene','author':'Rob (insiderrr), official scene project linked by Poly Haven; component artists as published by Poly Haven','authorSource':'https://blenderartists.org/t/fir-and-pine-forest/1463567','official':'https://polyhaven.com/collections/pine_forest','license':'CC0-1.0','licenseURL':'https://polyhaven.com/license','archiveURL':archive['url'],'archiveBytes':archive['bytes'],'archiveSHA256':archive['sha256'],'archiveSHA1':archive['sha1'],'sourceBlend':'polyhaven_pine_fir_forest.blend','sourceFiles':99,'sourceObjects':source['objects'],'sourceMaterials':source['materials'],'localEvidence':str(evidence),'preview':'No Poly Haven site render redistributed; official site renders excluded from asset license.','integration':'Procedural Cycles terrain/path/river/vegetation and layered shaders require verified faithful evaluated glTF + matching collision before game integration; direct export attempt retained separately.'}}
(dest/'PROVENANCE.json').write_text(json.dumps(report,indent=2))
print(json.dumps({'completeSceneBytes':archive['bytes'],'completeSceneSHA256':archive['sha256'],'newPreviewCandidates':rows}))
