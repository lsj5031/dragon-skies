import {createCanopy64,GLTFLoader} from './canopysource64.js';
import {TextureLoader} from 'three';
if(import.meta.env.DEV){
  window.__createCanopy64=createCanopy64;
  // Exact constructor used by this factory, independent of Vite cache paths.
  window.__canopy64GLTFLoader=GLTFLoader;
  window.__canopy64TextureLoader=TextureLoader;
}
