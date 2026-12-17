export const D_SIZE = 21724;
export const S_SIZE = 5891;
export const E_SIZE = 10330;
const CHARACTER_OFFSET = 0x14dc;
const CHARACTER_COUNT = 0x200;
const CHARACTER_RUNTIME_SIZE = 0x48;
const CHARACTER_SAVE_SIZE = 0x20;
const ACTOR_OFFSET = 0x515;
const ACTOR_COUNT = 0x73;
const ACTOR_RUNTIME_SIZE = 0x24;
const ACTOR_SAVE_SIZE = 0x1a;
const OCCUPANCY_OFFSET = 0x10c3;
const OCCUPANCY_SIZE = 0x640;
const SCENARIO_RECORD_COUNT = 0x73;
const SCENARIO_RECORD_RUNTIME_SIZE = 0x40;
const SCENARIO_RECORD_SAVE_SIZE = 15;
const SCENARIO_FLAG_COUNT = 0x800;
const SCENARIO_FLAG_OFFSET =
  SCENARIO_RECORD_COUNT * SCENARIO_RECORD_SAVE_SIZE + 0x181 + 2 + 8;
const DB_NAME = 'caocaozhuan-native-save';
const DB_VERSION = 1;
const STORE_NAME = 'partitions';

// Native partition sizes and field boundaries are fixed by the original loader.

function requireRange(bytes, offset, length, label) {
  if (offset < 0 || offset + length > bytes.length) {
    throw new RangeError(`${label} is truncated at +0x${offset.toString(16)}`);
  }
}

function requirePartition(bytes, expected, label) {
  if (!(bytes instanceof Uint8Array) || bytes.length !== expected) {
    throw new RangeError(`${label} must contain ${expected} bytes`);
  }
}

function decodeNativeCString(bytes, start, end) {
  let terminator = end;
  for (let index = start; index < end; index += 1) {
    if (bytes[index] === 0) {
      terminator = index;
      break;
    }
  }
  return new TextDecoder('gbk').decode(bytes.subarray(start, terminator));
}

export function describeNativeSavePartitions(data, battle, textRanges = {}) {
  // Native D/S headers are decoded when the slot is listed or written.
  // Validate restored partitions before exposing save-list metadata.
  requirePartition(data, D_SIZE, 'Native D partition');
  requirePartition(battle, S_SIZE, 'Native S partition');
  const titleRange = textRanges.title ?? [5, 27];
  const battleNameRange = textRanges.battleName ?? [27, 53];
  if (data[0] !== 5 || battle[0] !== 5) {
    throw new RangeError('Unsupported native save partition version');
  }
  const mode = data[2];
  return {
    version: data[0],
    level: data[1],
    mode,
    mapId: mode === 3 ? data[4] : data[3],
    title: decodeNativeCString(data, titleRange[0], titleRange[1]),
    battleName: decodeNativeCString(
      data, battleNameRange[0], battleNameRange[1],
    ),
    turn: battle[2],
  };
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(
      request.error ?? new Error('IndexedDB request failed'),
    );
  });
}

function transactionComplete(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(
      transaction.error ?? new Error('IndexedDB transaction failed'),
    );
    transaction.onabort = () => reject(
      transaction.error ?? new Error('IndexedDB transaction aborted'),
    );
  });
}

function clonePartition(bytes, expected, label) {
  requirePartition(bytes, expected, label);
  return Uint8Array.from(bytes);
}

export class NativeSaveRepository {
  constructor({ assetUrl, name = DB_NAME }) {
    if (typeof assetUrl !== 'function') {
      throw new TypeError('NativeSaveRepository requires an assetUrl function');
    }
    this.assetUrl = assetUrl;
    this.name = name;
    this.databasePromise = null;
  }

  open() {
    if (!this.databasePromise) {
      this.databasePromise = new Promise((resolve, reject) => {
        if (!globalThis.indexedDB) {
          reject(new Error('IndexedDB is unavailable'));
          return;
        }
        const request = indexedDB.open(this.name, DB_VERSION);
        request.onupgradeneeded = () => {
          const database = request.result;
          if (!database.objectStoreNames.contains(STORE_NAME)) {
            database.createObjectStore(STORE_NAME, { keyPath: 'slot' });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(
          request.error ?? new Error('Unable to open native save database'),
        );
      });
    }
    return this.databasePromise;
  }

  async readStored(slot) {
    const database = await this.open();
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const result = await requestResult(
      transaction.objectStore(STORE_NAME).get(slot),
    );
    await transactionComplete(transaction);
    if (!result) return null;
    return {
      slot,
      data: clonePartition(result.data, D_SIZE, 'Stored native D partition'),
      battle: clonePartition(
        result.battle, S_SIZE, 'Stored native S partition',
      ),
      events: clonePartition(
        result.events, E_SIZE, 'Stored native E partition',
      ),
      source: 'indexeddb',
    };
  }

  async write({ slot, data, battle, events }) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= 10) {
      throw new RangeError(`Invalid native save slot ${slot}`);
    }
    const d = clonePartition(data, D_SIZE, 'Native D partition');
    const s = clonePartition(battle, S_SIZE, 'Native S partition');
    const e = clonePartition(events, E_SIZE, 'Native E partition');
    const description = describeNativeSavePartitions(d, s);
    const record = {
      slot,
      data: d,
      battle: s,
      events: e,
      description,
      updatedAt: Date.now(),
    };
    const database = await this.open();
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(record);
    await transactionComplete(transaction);
    return { ...record, source: 'indexeddb' };
  }

  async fetchBaseline(slot) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= 10) {
      throw new RangeError(`Invalid native save slot ${slot}`);
    }
    const suffix = String(slot).padStart(2, '0');
    const load = async (extension, expected, label) => {
      const path = `assets/native-save/Sv${suffix}${extension}.e5s`;
      const response = await fetch(this.assetUrl(path));
      if (!response.ok) {
        throw new Error(
          `Unable to load native save ${slot}${extension}: HTTP ${response.status}`,
        );
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      requirePartition(bytes, expected, label);
      return bytes;
    };
    const [data, battle, events] = await Promise.all([
      load('d', D_SIZE, 'Native D partition'),
      load('s', S_SIZE, 'Native S partition'),
      load('e', E_SIZE, 'Native E partition'),
    ]);
    return { slot, data, battle, events, source: 'baseline' };
  }

  async read(slot) {
    const stored = await this.readStored(slot);
    return stored ?? this.fetchBaseline(slot);
  }
}

function readWasm(engine, pointer, length) {
  return Uint8Array.from(engine.HEAPU8.subarray(pointer, pointer + length));
}

function writeU16(bytes, offset, value) {
  bytes[offset] = value & 255;
  bytes[offset + 1] = (value >>> 8) & 255;
}

function writeU32(bytes, offset, value) {
  bytes[offset] = value & 255;
  bytes[offset + 1] = (value >>> 8) & 255;
  bytes[offset + 2] = (value >>> 16) & 255;
  bytes[offset + 3] = (value >>> 24) & 255;
}

function readU16(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readU32(bytes, offset) {
  return (
    bytes[offset]
    | (bytes[offset + 1] << 8)
    | (bytes[offset + 2] << 16)
    | (bytes[offset + 3] << 24)
  ) >>> 0;
}

function encodeCharacterRecord(record) {
  const output = new Uint8Array(CHARACTER_SAVE_SIZE);
  writeU16(output, 0, readU32(record, 4));
  output[2] = record[2];
  output[3] = record[42];
  output.set(record.subarray(21, 26), 4);
  output.set(record.subarray(33, 38), 9);
  writeU16(output, 14, readU32(record, 28));
  output[16] = record[32];
  output[17] = record[43];
  output[18] = record[44];
  output[19] = record[45];
  output.set(record.subarray(46, 55), 20);
  output.set(record.subarray(39, 42), 29);
  return output;
}

function decodeCharacterRecord(record, saved) {
  writeU32(record, 4, readU16(saved, 0));
  record[2] = saved[2];
  record[42] = saved[3];
  record.set(saved.subarray(4, 9), 21);
  record.set(saved.subarray(9, 14), 33);
  writeU32(record, 28, readU16(saved, 14));
  record[32] = saved[16];
  record[43] = saved[17];
  record[44] = saved[18];
  record[45] = saved[19];
  record.set(saved.subarray(20, 29), 46);
  record.set(saved.subarray(29, 32), 39);
  return record;
}

function encodeActorRecord(record) {
  const output = new Uint8Array(ACTOR_SAVE_SIZE);
  writeU16(output, 0, readU32(record, 0));
  writeU16(output, 2, readU32(record, 16));
  writeU16(output, 4, readU32(record, 20));
  output[6] = record[4];
  output[7] = record[5];
  output[8] = record[6];
  output[9] = record[7];
  output[10] = record[9];
  output[11] = record[10];
  output[12] = record[8];
  output[13] = record[11];
  output[14] = record[12];
  output[15] = record[13];
  output[16] = record[14];
  output[17] = record[15];
  output.set(record.subarray(24, 30), 18);
  output[24] = record[30];
  output[25] = record[32];
  return output;
}

function decodeActorRecord(saved, record = new Uint8Array(ACTOR_RUNTIME_SIZE)) {
  writeU32(record, 0, readU16(saved, 0));
  writeU32(record, 16, readU16(saved, 2));
  writeU32(record, 20, readU16(saved, 4));
  record[4] = saved[6];
  record[5] = saved[7];
  record[6] = saved[8];
  record[7] = saved[9];
  record[9] = saved[10];
  record[10] = saved[11];
  record[8] = saved[12];
  record[11] = saved[13];
  record[12] = saved[14];
  record[13] = saved[15];
  record[14] = saved[16];
  record[15] = saved[17];
  record.set(saved.subarray(18, 24), 24);
  record[30] = saved[24];
  record[32] = saved[25];
  return record;
}

const SCENARIO_OFFSETS = [0, 4, 5, 8, 12, 14, 15, 16];
const SCENARIO_WIDTHS = [4, 1, 1, 4, 1, 2, 1, 1];

function encodeScenarioRecord(record) {
  const output = new Uint8Array(SCENARIO_RECORD_SAVE_SIZE);
  let cursor = 0;
  for (let index = 0; index < SCENARIO_OFFSETS.length; index += 1) {
    const offset = SCENARIO_OFFSETS[index];
    const width = SCENARIO_WIDTHS[index];
    output.set(record.subarray(offset, offset + width), cursor);
    cursor += width;
  }
  return output;
}

function decodeScenarioRecord(record, saved) {
  let cursor = 0;
  for (let index = 0; index < SCENARIO_OFFSETS.length; index += 1) {
    const offset = SCENARIO_OFFSETS[index];
    const width = SCENARIO_WIDTHS[index];
    record.set(saved.subarray(cursor, cursor + width), offset);
    cursor += width;
  }
  return record;
}

function withWasmBytes(engine, bytes, callback) {
  const pointer = engine._malloc(bytes.length);
  try {
    engine.HEAPU8.set(bytes, pointer);
    return callback(pointer);
  } finally {
    engine._free(pointer);
  }
}

export function encodeD(template, engine, header) {
  const output = Uint8Array.from(template);
  output[0] = 5;
  output[1] = header.level & 255;
  output[2] = header.mode & 255;
  if (header.mode === 3) output[4] = header.mapId & 255;
  else output[3] = header.mapId & 255;
  for (let index = 0; index < CHARACTER_COUNT; index += 1) {
    const pointer = engine._cc_engine_story_character_bytes(index);
    const record = readWasm(engine, pointer, CHARACTER_RUNTIME_SIZE);
    output.set(encodeCharacterRecord(record),
      CHARACTER_OFFSET + index * CHARACTER_SAVE_SIZE);
  }
  return output;
}

export function encodeS(template, engine) {
  const output = Uint8Array.from(template);
  const characterZero = readWasm(
    engine, engine._cc_engine_story_character_bytes(0),
    CHARACTER_RUNTIME_SIZE,
  );
  output[1] = characterZero[44];
  for (let slot = 0; slot < ACTOR_COUNT; slot += 1) {
    const pointer = engine._cc_engine_story_battle_actor_bytes(slot);
    const record = readWasm(engine, pointer, ACTOR_RUNTIME_SIZE);
    output.set(encodeActorRecord(record), ACTOR_OFFSET + slot * ACTOR_SAVE_SIZE);
  }
  const width = engine._cc_engine_story_battle_width();
  const height = engine._cc_engine_story_battle_height();
  const pointer = engine._cc_engine_story_battle_occupancy_bytes();
  const occupancy = new Uint8Array(OCCUPANCY_SIZE);
  occupancy.fill(255);
  if (width > 0 && height > 0) {
    occupancy.set(readWasm(engine, pointer, Math.min(width * height, 1600)));
  }
  output.set(occupancy, OCCUPANCY_OFFSET);
  return output;
}

export function encodeE(template, engine) {
  const output = Uint8Array.from(template);
  for (let index = 0; index < SCENARIO_RECORD_COUNT; index += 1) {
    const pointer = engine._cc_engine_story_scenario_record_bytes(index);
    const record = readWasm(engine, pointer, SCENARIO_RECORD_RUNTIME_SIZE);
    output.set(encodeScenarioRecord(record), index * SCENARIO_RECORD_SAVE_SIZE);
  }
  for (let index = 0; index < SCENARIO_FLAG_COUNT; index += 1) {
    writeU32(output, SCENARIO_FLAG_OFFSET + index * 4,
      engine._cc_engine_story_script_flag(index));
  }
  return output;
}

export function importE(engine, bytes) {
  requirePartition(bytes, E_SIZE, 'Native E partition');
  const records = new Uint8Array(
    SCENARIO_RECORD_COUNT * SCENARIO_RECORD_RUNTIME_SIZE,
  );
  for (let index = 0; index < SCENARIO_RECORD_COUNT; index += 1) {
    const pointer = engine._cc_engine_story_scenario_record_bytes(index);
    const record = readWasm(engine, pointer, SCENARIO_RECORD_RUNTIME_SIZE);
    decodeScenarioRecord(
      record,
      bytes.subarray(index * SCENARIO_RECORD_SAVE_SIZE,
        (index + 1) * SCENARIO_RECORD_SAVE_SIZE),
    );
    records.set(record, index * SCENARIO_RECORD_RUNTIME_SIZE);
  }
  withWasmBytes(engine, records, (pointer) => {
    if (!engine._cc_engine_story_import_save_scenario_records(
      pointer, records.length,
    )) throw new Error('Native scenario table import failed');
  });
  const flags = bytes.slice(SCENARIO_FLAG_OFFSET,
    SCENARIO_FLAG_OFFSET + SCENARIO_FLAG_COUNT * 4);
  withWasmBytes(engine, flags, (pointer) => {
    if (!engine._cc_engine_story_import_save_script_flags(
      pointer, flags.length,
    )) throw new Error('Native script flag table import failed');
  });
}

export function importD(engine, bytes) {
  requirePartition(bytes, D_SIZE, 'Native D partition');
  const characters = new Uint8Array(
    CHARACTER_COUNT * CHARACTER_RUNTIME_SIZE,
  );
  for (let index = 0; index < CHARACTER_COUNT; index += 1) {
    const pointer = engine._cc_engine_story_character_bytes(index);
    const record = readWasm(engine, pointer, CHARACTER_RUNTIME_SIZE);
    decodeCharacterRecord(
      record,
      bytes.subarray(CHARACTER_OFFSET + index * CHARACTER_SAVE_SIZE,
        CHARACTER_OFFSET + (index + 1) * CHARACTER_SAVE_SIZE),
    );
    characters.set(record, index * CHARACTER_RUNTIME_SIZE);
  }
  withWasmBytes(engine, characters, (pointer) => {
    if (!engine._cc_engine_story_import_save_characters(
      pointer, characters.length,
    )) throw new Error('Native character table import failed');
  });
}

export function importS(engine, bytes) {
  requirePartition(bytes, S_SIZE, 'Native S partition');
  const actors = new Uint8Array(ACTOR_COUNT * ACTOR_RUNTIME_SIZE);
  for (let slot = 0; slot < ACTOR_COUNT; slot += 1) {
    const pointer = engine._cc_engine_story_battle_actor_bytes(slot);
    const record = decodeActorRecord(bytes.subarray(
      ACTOR_OFFSET + slot * ACTOR_SAVE_SIZE,
      ACTOR_OFFSET + (slot + 1) * ACTOR_SAVE_SIZE,
    ), readWasm(engine, pointer, ACTOR_RUNTIME_SIZE));
    actors.set(record, slot * ACTOR_RUNTIME_SIZE);
  }
  const occupancy = bytes.slice(OCCUPANCY_OFFSET,
    OCCUPANCY_OFFSET + OCCUPANCY_SIZE);
  withWasmBytes(engine, actors, (actorPointer) => {
    withWasmBytes(engine, occupancy, (occupancyPointer) => {
      if (!engine._cc_engine_story_import_save_battle(
        actorPointer, actors.length, occupancyPointer, occupancy.length,
      )) throw new Error('Native battle actor table import failed');
    });
  });
}
