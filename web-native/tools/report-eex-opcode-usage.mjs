import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const segmentIndex = JSON.parse(await readFile(
  resolve(root, 'data/mappings/eex-segments-runtime.json'), 'utf8',
));
const formats = (() => {
  const result = new Map();
  const put = (opcode, ...tags) => result.set(opcode, tags);
  put(2, 5);
  put(3);
  put(4, 38);
  put(6, 46, 4, 56, 56, 56, 56, 56, 57, 57, 57, 57, 57);
  put(7);
  put(8, 46);
  put(9, 4);
  put(10);
  put(11, 4, 39);
  for (const opcode of [12, 13, 14, 16]) put(opcode);
  put(15, 18);
  put(17, 55);
  put(18, 5, 2);
  put(19, 4);
  put(20, 5);
  put(21, 2, 2, 5);
  for (const opcode of [22, 23, 24, 25, 26]) put(opcode, 5);
  put(27, 2, 39);
  for (const opcode of [28, 29, 30]) put(opcode);
  put(31, 4, 4);
  put(32, 74);
  put(33, 4, 4, 16, 38, 38);
  put(34, 27);
  put(35, 30, 4);
  put(36, 9);
  put(37, 2, 4, 4);
  put(38, 2, 4, 4, 4, 4);
  put(39, 45, 12, 26, 28, 21);
  put(40, 54);
  for (const opcode of [41, 42]) put(opcode, 2, 4, 4);
  put(43, 2);
  put(44, 5, 38, 38, 38);
  put(45, 2);
  put(46, 2, 2, 38);
  put(47);
  put(48, 2, 4, 4, 43, 13);
  put(49, 44, 2, 4, 4, 4, 4, 3);
  put(50, 64, 2, 4, 4, 4, 43);
  put(51, 2, 13, 43);
  put(52, 2, 13);
  put(53, 2, 19);
  put(54, 2, 35, 4, 36);
  put(55, 40, 4, 36);
  put(57, 2, 4);
  put(58, 40, 52, 4);
  put(59, 2, 14, 62);
  put(61, 23, 73, 38, 2);
  put(62, 2, 59, 73, 60, 73, 61);
  put(63, 4, 36);
  put(64, 72);
  put(65, 3, 4, 36, 63, 4, 4, 4, 4);
  for (const opcode of [66, 67, 68, 73]) put(opcode);
  put(69, 38, 38, 4, 62, 50, 2, 50, 2, 71, 34);
  const effect20 = Array.from({ length: 20 }, () => [
    2, 38, 4, 4, 43, 62, 69, 7, 2, 4, 4,
  ]).flat();
  const effect80 = Array.from({ length: 80 }, () => [
    2, 38, 38, 4, 4, 43, 62, 69, 7, 2, 4, 4,
  ]).flat();
  put(70, ...effect20);
  put(71, ...effect80);
  put(72, 2, 59, 73, 60, 73, 61);
  put(74, 4, 56, 56, 56, 56, 56, 57, 57, 57, 57, 57);
  put(75, 4, 4, 4, 43, 38);
  put(76, 64, 2, 4);
  put(77, 65, 2, 4, 4, 4, 4, 4, 3, 47, 24, 48, 4, 4);
  put(78, 44, 2, 4, 4, 4, 4, 3, 7, 2, 4, 4);
  put(79, 2, 2, 43, 38, 38, 38);
  put(80, 2, 70, 38, 38);
  put(81);
  put(82, 2, 3);
  put(83, 44, 2, 4, 4, 4, 4, 3, 38);
  put(84);
  put(85, 64, 2, 4, 4, 4, 43);
  put(86, 71);
  put(87, 34);
  put(88, 66, 67, 68, 4, 4, 38, 38);
  put(89, 4, 23, 73, 23, 73, 23, 73, 38);
  put(90);
  put(91, 4, 4, 4, 4, 38);
  put(92, 2);
  put(93, 52, 4);
  put(94, 2, 2);
  put(95);
  put(96, 38, 5, 76);
  put(97);
  put(98, 38);
  put(99, 38, 5, 38);
  put(100, 38, 76);
  put(101, 38, 77, 38);
  put(102, 38, 78, 38);
  put(103, 4, 5);
  put(104, 2, 2);
  put(105, 5);
  put(106);
  put(107, 4, 4, 75, 38);
  return result;
})();
const counts = new Map(Array.from({ length: 0x6c }, (_, opcode) => [opcode, 0]));
const argumentCounts = new Map();
const files = new Map();

function recordArguments(opcode, values) {
  if (![35, 36, 47, 52, 59, 62].includes(opcode)) return;
  const key = values.join(',');
  let byValue = argumentCounts.get(opcode);
  if (!byValue) {
    byValue = new Map();
    argumentCounts.set(opcode, byValue);
  }
  byValue.set(key, (byValue.get(key) ?? 0) + 1);
}

class Cursor {
  constructor(data, start, end) {
    this.data = data;
    this.position = start;
    this.end = Math.min(end, data.length);
  }

  remaining() {
    return this.end - this.position;
  }

  seek(position) {
    if (position < 0 || position > this.end) throw new RangeError('cursor seek out of range');
    this.position = position;
  }

  u16() {
    if (this.position + 2 > this.end) throw new RangeError('truncated u16');
    const value = this.data[this.position] | (this.data[this.position + 1] << 8);
    this.position += 2;
    return value;
  }

  u32() {
    if (this.position + 4 > this.end) throw new RangeError('truncated u32');
    const value = (this.data[this.position] |
      (this.data[this.position + 1] << 8) |
      (this.data[this.position + 2] << 16) |
      (this.data[this.position + 3] << 24)) >>> 0;
    this.position += 4;
    return value;
  }

  skipString() {
    const zero = this.data.indexOf(0, this.position);
    if (zero < 0 || zero >= this.end) throw new RangeError('unterminated string');
    this.position = zero + 1;
  }
}

function parseInstruction(cursor, file) {
  const opcode = cursor.u16();
  if (opcode === 0) {
    counts.set(opcode, counts.get(opcode) + 1);
    return opcode;
  }
  if (opcode === 5) {
    for (let group = 0; group < 2; group += 1) {
      if (cursor.u16() !== 53) {
        throw new Error(`${file}: malformed flag list ${group}`);
      }
      const count = cursor.u16();
      for (let index = 0; index < count; index += 1) cursor.u16();
    }
    counts.set(opcode, counts.get(opcode) + 1);
    return opcode;
  }
  const tags = formats.get(opcode);
  if (!tags) throw new Error(`${file}: no recovered format for opcode ${opcode}`);
  const values = [];
  for (const tag of tags) {
    const actual = cursor.u16();
    if (actual !== tag) {
      throw new Error(`${file}: opcode ${opcode} expected tag ${tag}, got ${actual}`);
    }
    if (tag === 5) cursor.skipString();
    else if (tag === 4) values.push(cursor.u32());
    else values.push(cursor.u16());
  }
  counts.set(opcode, counts.get(opcode) + 1);
  recordArguments(opcode, values);
  return opcode;
}

function parseNodeList(data, start, end, file) {
  const cursor = new Cursor(data, start, end);
  while (cursor.remaining() > 0) {
    const position = cursor.position;
    const first = cursor.u16();
    if (first === 1) {
      parseInstruction(cursor, file);
      const bodySize = cursor.u16();
      const bodyStart = cursor.position;
      const bodyEnd = bodyStart + bodySize;
      if (bodyEnd > end) throw new Error(`${file}: conditional body exceeds parent`);
      parseNodeList(data, bodyStart, bodyEnd, file);
      cursor.seek(bodyEnd);
      continue;
    }
    cursor.seek(position);
    const opcode = parseInstruction(cursor, file);
    if (opcode === 0) {
      if (cursor.remaining() !== 0) throw new Error(`${file}: bytes after block terminator`);
      return;
    }
  }
  throw new Error(`${file}: block missing terminator`);
}

function parsePayload(data, start, end, file) {
  const cursor = new Cursor(data, start, end);
  while (cursor.remaining() > 0) {
    const opcode = parseInstruction(cursor, file);
    if (opcode !== 0) continue;
    const bodySize = cursor.u16();
    const bodyStart = cursor.position;
    const bodyEnd = bodyStart + bodySize;
    if (bodyEnd > end) throw new Error(`${file}: branch body exceeds segment`);
    parseNodeList(data, bodyStart, bodyEnd, file);
    if (bodyEnd !== end) throw new Error(`${file}: trailing bytes after branch body`);
    return;
  }
  throw new Error(`${file}: branch has no predicate terminator`);
}

function parseSegment(data, offset, size, file) {
  const end = offset + size;
  if (end > data.length) throw new Error(`${file}: segment exceeds file`);
  const cursor = new Cursor(data, offset, end);
  const branches = cursor.u16();
  for (let branch = 0; branch < branches; branch += 1) {
    const payloadSize = cursor.u16();
    const payloadStart = cursor.position;
    const payloadEnd = payloadStart + payloadSize;
    if (payloadEnd > end) throw new Error(`${file}: branch exceeds segment`);
    parsePayload(data, payloadStart, payloadEnd, file);
    cursor.seek(payloadEnd);
  }
  if (cursor.remaining() !== 0) throw new Error(`${file}: trailing segment bytes`);
}

for (const row of segmentIndex.rows) {
  const path = resolve(
    root,
    'web-native/public/assets/native-scene',
    row.file.replace(/^runtime-game[\\\\/]/, ''),
  );
  const data = await readFile(path);
  files.set(row.file, row.segments.length);
  for (const segment of row.segments) {
    parseSegment(data, segment.offset, segment.size, row.file);
  }
}

const rows = [...counts.entries()]
  .sort((left, right) => right[1] - left[1] || left[0] - right[0]);
const zeroParameterHandlers = new Set([...formats.entries()]
  .filter(([, tags]) => tags.length === 0)
  .map(([opcode]) => opcode));
const noParameterNoops = rows
  .filter(([opcode, count]) => zeroParameterHandlers.has(opcode) && count === 0)
  .map(([opcode]) => opcode);

console.log(`EEX files: ${files.size}`);
console.log(`segments: ${[...files.values()].reduce((sum, count) => sum + count, 0)}`);
console.log(`instructions: ${rows.reduce((sum, [, count]) => sum + count, 0)}`);
console.log('opcode counts:');
for (const [opcode, count] of rows) {
  if (count !== 0) console.log(`${String(opcode).padStart(3)}: ${count}`);
}
console.log('target argument counts:');
for (const [opcode, byValue] of argumentCounts) {
  const values = [...byValue.entries()].sort((left, right) => right[1] - left[1]);
  console.log(`${opcode}: ${values.map(([value, count]) => `${value}=${count}`).join(' ')}`);
}
console.log(`unused opcodes: ${rows.filter(([, count]) => count === 0).map(([opcode]) => opcode).join(', ')}`);
console.log(`unused no-parameter opcodes: ${noParameterNoops.join(', ')}`);
