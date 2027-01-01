// Pemain gerakan: satu klip bagi setiap posisi solat; main, henti, ulang, kelajuan dan urutan penuh.
import { LoopOnce } from 'three';

export class Pemain extends EventTarget {
  constructor(avatar, posisi, urutan) {
    super();
    this.avatar = avatar; this.posisi = new Map(posisi.map(p => [p.id, p])); this.urutan = urutan;
    this.laju = 1; this.ulang = false; this.berturut = false; this.main_ = true; this.kini = null; this.aksi = null; this.jeda = 0;
  }

  siar(nama, butiran) { this.dispatchEvent(new CustomEvent(nama, { detail: butiran })); }

  aksiKlip(klip) {
    const m = this.avatar.pemacu, k = m.klip.get(klip);
    if (!k) throw new Error(`Klip "${klip}" tiada dalam model ${m.info.id}`);
    const a = m.adun.clipAction(k);
    a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = 1;
    return a;
  }

  // main satu klip mengikut nama (solat penuh). Janji selesai apabila klip habis
  klip(nama, pudar, laju = 1) {
    const lama = this.aksi, a = this.aksiKlip(nama); a.timeScale = laju;
    a.reset(); a.play(); a.setEffectiveWeight(1);
    if (lama && lama !== a) a.crossFadeFrom(lama, pudar ?? (lama.time >= lama.getClip().duration - 0.05 ? 0.18 : 0.5), false);
    this.aksi = a; this.tamat = false; this.janji?.();
    return new Promise(y => { this.janji = y; });
  }

  // pergi ke satu posisi. t = 0 mula dari awal gerakan; t = 1 terus ke kedudukan akhir
  pergi(id, { t = 0, main = true, segera = false } = {}) {
    const p = this.posisi.get(id); if (!p) return;
    const lama = this.aksi, a = this.aksiKlip(p.klip);
    const bersambung = lama && lama !== a && this.kini && p.selepas?.includes(this.kini.id) && lama.time >= lama.getClip().duration - 0.05;
    if (segera) this.avatar.pemacu.adun.stopAllAction(); // buang sisa peralihan lama
    a.reset(); a.time = t * a.getClip().duration; a.play();
    if (lama && lama !== a) {
      const s = segera ? 0 : bersambung ? 0.12 : 0.55;
      if (s) { a.crossFadeFrom(lama, s, false); } else { lama.stop(); a.setEffectiveWeight(1); }
    } else a.setEffectiveWeight(1);
    this.aksi = a; this.kini = p; this.main_ = main; this.jeda = 0; this.tamat = false; this.siapTahan = 0;
    this.siar('posisi', p); this.siar('keadaan');
  }

  // selepas tukar model: teruskan posisi yang sama
  sambungModel() { const p = this.kini, t = this.aksi ? this.aksi.time / this.aksi.getClip().duration : 0, m = this.main_; this.aksi = null; this.pergi(p?.id ?? this.urutan[0], { t, main: m, segera: true }); }

  get tempoh() { return this.aksi?.getClip().duration ?? 0; }
  get kemajuan() { return this.aksi ? Math.min(1, this.aksi.time / this.tempoh) : 0; }

  main() { if (this.kemajuan >= 1) return this.mulaSemula(); this.main_ = true; this.siar('keadaan'); }
  henti() { this.main_ = false; this.siar('keadaan'); }
  togol() { if (this.main_ && !this.tamat) this.henti(); else this.main(); }
  mulaSemula() { this.pergi(this.kini.id, { segera: true }); }
  cari(t) { this.main_ = false; this.tamat = t >= 1; this.siapTahan = 0; this.aksi.paused = false; this.aksi.enabled = true; this.aksi.time = Math.min(0.9999, Math.max(0, t)) * this.tempoh; this.paksa = true; this.siar('keadaan'); }
  langkah(n) { const i = this.urutan.indexOf(this.kini.id), j = (i + n + this.urutan.length) % this.urutan.length; this.pergi(this.urutan[j]); }

  // dipanggil setiap bingkai; pulangkan masa yang mesti dimainkan
  kemaskini(dt) {
    if (!this.aksi) return 0;
    if (this.modSolat) {
      if (this.kemajuan >= 0.999 && this.janji) { const y = this.janji; this.janji = null; y(); }
      return this.bekuSolat ? 0 : dt;
    }
    const pudar = this.aksi.getEffectiveWeight() < 0.999;
    if (this.kemajuan >= 1 && !this.tamat) { this.tamat = true; this.siar('keadaan'); }
    if (this.tamat && this.main_) {
      this.siapTahan += dt;
      const tahan = this.berturut ? 1.6 : 1.2;
      if (this.siapTahan > tahan) {
        if (this.berturut) { this.siapTahan = 0; const i = this.urutan.indexOf(this.kini.id); if (i < this.urutan.length - 1 || this.ulang) this.langkah(1); else { this.main_ = false; this.siar('keadaan'); } } else if (this.ulang) this.pergi(this.kini.id);
      }
    }
    const s = (this.main_ && !this.tamat ? dt * this.laju : 0);
    if (!s && pudar) return Math.min(dt, 0.02); // habiskan peralihan walaupun dijeda
    this.paksa = false;
    return s;
  }
}
