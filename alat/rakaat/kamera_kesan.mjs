import * as tf from '@tensorflow/tfjs-core';import {loadGraphModel} from '@tensorflow/tfjs-converter';import {setWasmPaths} from '@tensorflow/tfjs-backend-wasm';import jpeg from 'jpeg-js';import fs from 'fs';
const W=new URL('node_modules/@tensorflow/tfjs-backend-wasm/dist/',import.meta.url).pathname;setWasmPaths(W);await tf.setBackend('wasm');await tf.ready();
const A=new URL('../../aset/rakaat/',import.meta.url),j=JSON.parse(fs.readFileSync(new URL('posisi.json',A))),b=fs.readFileSync(new URL('posisi.bin',A));
const model=await loadGraphModel(tf.io.fromMemory({modelTopology:j.modelTopology,weightSpecs:j.weightSpecs,weightData:b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}));
export function kesan(rgba){const x=tf.tidy(()=>{const r=new Int32Array(192*192*3);for(let i=0;i<192*192;i++){r[i*3]=rgba[i*4];r[i*3+1]=rgba[i*4+1];r[i*3+2]=rgba[i*4+2]}return tf.tensor4d(r,[1,192,192,3],'int32')});const o=model.execute(x),t=Array.isArray(o)?o[0]:o,d=t.dataSync();tf.dispose([x,o]);return d}
