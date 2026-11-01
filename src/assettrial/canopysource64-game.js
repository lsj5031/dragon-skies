import {createCanopy64,GLTFLoader} from './canopysource64.js';
if(import.meta.env.DEV){
  window.__createCanopy64=createCanopy64;
  // Exact constructor used by this factory, independent of Vite cache paths.
  window.__canopy64GLTFLoader=GLTFLoader;
}
