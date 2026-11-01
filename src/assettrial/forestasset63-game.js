import {createForest63} from './forestasset63.js';
// Geometry typed arrays must share the renderer's realm. Loading the factory
// inside the game frame avoids cross-realm WebGLAttributes instanceof failures.
if(import.meta.env.DEV)window.__createForest63=createForest63;
