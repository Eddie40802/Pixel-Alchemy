'use strict';
// 存檔：把世界序列化成位元組 → deflate 壓縮 → base64，存進 localStorage 或匯出成檔案
(function (PA) {
  const MAGIC = [0x50, 0x58, 0x41, 0x31]; // "PXA1"
  const SLOTS = 4;

  function serialize(world) {
    const { w, h, n } = world;
    const buf = new Uint8Array(8 + n * 9);
    buf.set(MAGIC, 0);
    const dv = new DataView(buf.buffer);
    dv.setUint16(4, w, true);
    dv.setUint16(6, h, true);
    let o = 8;
    buf.set(world.type, o); o += n;
    const t16 = new Int16Array(n);
    for (let i = 0; i < n; i++) t16[i] = Math.max(-32768, Math.min(32767, Math.round(world.temp[i])));
    buf.set(new Uint8Array(t16.buffer), o); o += n * 2;
    buf.set(new Uint8Array(world.life.buffer, world.life.byteOffset, n * 2), o); o += n * 2;
    buf.set(world.data, o); o += n;
    buf.set(world.flags, o); o += n;
    buf.set(new Uint8Array(world.dir.buffer, world.dir.byteOffset, n), o); o += n;
    buf.set(world.shade, o);
    return buf;
  }

  // 回傳一個暫時的世界物件，再交給 resampleFrom 縮放到目前的解析度
  function deserialize(buf) {
    for (let k = 0; k < 4; k++) if (buf[k] !== MAGIC[k]) throw new Error(PA.tr('不是像素煉金術的存檔'));
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const w = dv.getUint16(4, true), h = dv.getUint16(6, true), n = w * h;
    if (buf.length < 8 + n * 9) throw new Error(PA.tr('存檔資料不完整'));
    let o = 8;
    const slice = (len) => {
      const s = buf.slice(o, o + len);
      o += len;
      return s;
    };
    const type = slice(n);
    for (let i = 0; i < n; i++) if (type[i] >= PA.EL.length) type[i] = 0;
    const temp = Float32Array.from(new Int16Array(slice(n * 2).buffer));
    const life = new Int16Array(slice(n * 2).buffer);
    const data = slice(n);
    const flags = slice(n);
    const dir = new Int8Array(slice(n).buffer);
    const shade = slice(n);
    return { w, h, n, type, temp, life, data, flags, dir, shade };
  }

  async function pipe(bytes, Stream, mode) {
    const s = new Blob([bytes]).stream().pipeThrough(new Stream(mode));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  const canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

  async function pack(world) {
    const raw = serialize(world);
    const z = canZip ? await pipe(raw, CompressionStream, 'deflate') : raw;
    const out = new Uint8Array(z.length + 1);
    out[0] = canZip ? 1 : 0;
    out.set(z, 1);
    return out;
  }

  async function unpack(bytes) {
    const zipped = bytes[0] === 1;
    const body = bytes.subarray(1);
    if (zipped && !canZip) throw new Error(PA.tr('這個瀏覽器無法解壓縮存檔'));
    return deserialize(zipped ? await pipe(body, DecompressionStream, 'deflate') : body);
  }

  function toB64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function fromB64(str) {
    const s = atob(str);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  function apply(world, snap) {
    world.clear();
    if (snap.w === world.w && snap.h === world.h) {
      world.type.set(snap.type);
      world.temp.set(snap.temp);
      world.life.set(snap.life);
      world.data.set(snap.data);
      world.flags.set(snap.flags);
      world.dir.set(snap.dir);
      world.shade.set(snap.shade);
    } else world.resampleFrom(snap);
    PA.fx.clear();
  }

  PA.saves = {
    SLOTS,
    meta() {
      const out = [];
      for (let k = 0; k < SLOTS; k++) out.push(PA.store.get('slot:' + k, null));
      return out;
    },
    async save(k, world) {
      const bytes = await pack(world);
      const ok = PA.store.set('slotdata:' + k, toB64(bytes));
      if (!ok) throw new Error(PA.tr('瀏覽器的儲存空間已滿或被封鎖'));
      PA.store.set('slot:' + k, { time: Date.now(), thumb: PA.render.thumbnail(160), w: world.w, h: world.h });
    },
    async load(k, world) {
      const b64 = PA.store.get('slotdata:' + k, null);
      if (!b64) throw new Error(PA.tr('這個欄位是空的'));
      apply(world, await unpack(fromB64(b64)));
    },
    remove(k) {
      PA.store.remove('slot:' + k);
      PA.store.remove('slotdata:' + k);
    },
    // 匯出成 JSON（壓縮後的二進位資料以 base64 包在裡面），任何地方都能存、能傳
    async exportJSON(world) {
      const bytes = await pack(world);
      return JSON.stringify({ format: 'pixel-alchemy', version: 1, w: world.w, h: world.h, data: toB64(bytes) });
    },
    // 同時接受 JSON 匯出檔與舊版的 .pxa 二進位檔
    async importBytes(bytes, world) {
      if (bytes[0] === 0x7b) {
        let obj;
        try {
          obj = JSON.parse(new TextDecoder().decode(bytes));
        } catch (e) {
          throw new Error(PA.tr('檔案內容不是有效的 JSON'));
        }
        if (!obj || obj.format !== 'pixel-alchemy' || typeof obj.data !== 'string') throw new Error(PA.tr('不是像素煉金術的存檔'));
        bytes = fromB64(obj.data);
      }
      apply(world, await unpack(bytes));
    },
  };
})(window.PA);
