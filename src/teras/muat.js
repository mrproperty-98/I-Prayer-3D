// Pemuat fail: GLB biasa atau GLB termampat gzip (.glb.gz), dengan kemajuan muat turun.
import { TextureLoader } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const gambar = new TextureLoader();

async function ambilBait(url, saiz, lapor) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Gagal memuat ${url} (${r.status})`);
  if (!r.body || !lapor) return new Uint8Array(await r.arrayBuffer());
  const jumlah = saiz || +r.headers.get('content-length') || 0;
  const pembaca = r.body.getReader(), keping = [];
  let n = 0;
  for (;;) {
    const { done, value } = await pembaca.read();
    if (done) break;
    keping.push(value); n += value.length;
    if (jumlah) lapor(Math.min(1, n / jumlah));
  }
  const semua = new Uint8Array(n);
  let o = 0;
  for (const k of keping) { semua.set(k, o); o += k.length; }
  return semua;
}

async function nyahgzip(bait) {
  if (bait[0] !== 0x1f || bait[1] !== 0x8b) return bait; // pelayan sudah nyahmampat
  const aliran = new Blob([bait]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(aliran).arrayBuffer());
}

// fail .gz biasa (data al-Quran)
export const muatGz = async url => nyahgzip(await ambilBait(url));

export async function muatGLB(url, { saiz = 0, lapor } = {}) {
  return bacaGLB(await ambilBait(url, saiz, lapor));
}

export async function bacaGLB(bait) {
  const b = await nyahgzip(bait instanceof Uint8Array ? bait : new Uint8Array(bait));
  return gltf.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
}

export const muatGambar = url => gambar.loadAsync(url);
export const muatJSON = async url => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Gagal memuat ${url} (${r.status})`);
  return r.json();
};
