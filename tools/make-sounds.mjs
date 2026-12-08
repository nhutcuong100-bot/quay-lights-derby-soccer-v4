// Generate the three original sound effects for Quay Lights Derby as WAV files.
// Run once from the entry directory: `node tools/make-sounds.mjs` (Node 22, stdlib only).
// whistle: a referee whistle (2.1 kHz tone with fast vibrato, two blasts).
// kick: a low thump (decaying 120 Hz sine with a noise click).
// cheer: a crowd roar (filtered noise swelling for 2 seconds).
// Nothing here is copied from any recording: all three are synthesised.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'game', 'assets');
const RATE = 22050;

function wavHeader(dataBytes) {
  const buf = Buffer.alloc(44);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  return buf;
}

function writeWav(name, samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    data.writeInt16LE(Math.round(s * 32767), i * 2);
  }
  writeFileSync(join(outDir, name), Buffer.concat([wavHeader(data.length), data]));
  console.log(name, samples.length, 'samples');
}

function whistle() {
  const dur = 1.1;
  const n = Math.floor(RATE * dur);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    // Two blasts: 0-0.35s and 0.5-1.1s, with a 30 Hz vibrato on the pitch.
    const on = t < 0.35 || t > 0.5;
    const env = on ? 0.5 : 0;
    const freq = 2100 + 180 * Math.sin(2 * Math.PI * 30 * t);
    out[i] = env * Math.sin(2 * Math.PI * freq * t) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 6 * t));
  }
  return out;
}

function kick() {
  const dur = 0.25;
  const n = Math.floor(RATE * dur);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const env = Math.exp(-t * 32);
    out[i] = env * (Math.sin(2 * Math.PI * 120 * t) * 0.9 + (Math.random() - 0.5) * 0.25 * Math.exp(-t * 200));
  }
  return out;
}

function cheer() {
  const dur = 2.0;
  const n = Math.floor(RATE * dur);
  const out = new Float32Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const env = Math.min(1, t * 4) * Math.exp(-t * 1.1);
    const noise = Math.random() * 2 - 1;
    // Cheap low-pass: a cheering crowd is mostly mid-band noise.
    last = last * 0.86 + noise * 0.14;
    out[i] = env * last * 2.2;
  }
  return out;
}

writeWav('whistle.wav', whistle());
writeWav('kick.wav', kick());
writeWav('cheer.wav', cheer());
