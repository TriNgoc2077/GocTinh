// Decode a WOFF 1.0 file to a plain TTF/OTF (librsvg/Pango cannot read WOFF).
// Usage: node scripts/woff-to-ttf.mjs in.woff out.ttf
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const [input, output] = process.argv.slice(2);
const src = readFileSync(input);
if (src.toString('ascii', 0, 4) !== 'wOFF') throw new Error(`${input} is not WOFF 1.0`);
const flavor = src.readUInt32BE(4);
const numTables = src.readUInt16BE(12);

const tables = [];
for (let i = 0; i < numTables; i++) {
  const o = 44 + i * 20;
  const tag = src.toString('ascii', o, o + 4);
  const offset = src.readUInt32BE(o + 4);
  const compLength = src.readUInt32BE(o + 8);
  const origLength = src.readUInt32BE(o + 12);
  const checksum = src.readUInt32BE(o + 16);
  const raw = src.subarray(offset, offset + compLength);
  const data = compLength < origLength ? inflateSync(raw) : raw;
  tables.push({ tag, checksum, data });
}

let entrySelector = 0;
while (2 ** (entrySelector + 1) <= numTables) entrySelector++;
const searchRange = 2 ** entrySelector * 16;

const headerSize = 12 + numTables * 16;
const pad = (n) => (n + 3) & ~3;
const total = tables.reduce((sum, t) => sum + pad(t.data.length), headerSize);
const out = Buffer.alloc(total);
out.writeUInt32BE(flavor, 0);
out.writeUInt16BE(numTables, 4);
out.writeUInt16BE(searchRange, 6);
out.writeUInt16BE(entrySelector, 8);
out.writeUInt16BE(numTables * 16 - searchRange, 10);

let offset = headerSize;
tables.forEach((t, i) => {
  const o = 12 + i * 16;
  out.write(t.tag, o, 'ascii');
  out.writeUInt32BE(t.checksum, o + 4);
  out.writeUInt32BE(offset, o + 8);
  out.writeUInt32BE(t.data.length, o + 12);
  t.data.copy(out, offset);
  offset += pad(t.data.length);
});
writeFileSync(output, out);
