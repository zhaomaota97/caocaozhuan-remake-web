import { openE5Container, readE5Resource } from './e5-container.js';
import { decodeNativeIndexedPng } from './indexed-png.js';
import {
  blendNativeIndexedPixels,
  blendNativeMaskedIndexedPixels,
  nativePaletteRgb,
} from './native-indexed-blend.js';
import { registerNativeIndexedCanvas } from './native-palette-index.js';
import { nativePlaybackNowMs } from './playback-clock.js';

const ASSET_ROOT = "assets/native-scene/";

const ACTOR_RESOURCES = new Map([
  [0, [0, 1]],
  [157, [314, 315]],
  [181, [338, 339]],
  [182, [340, 341]],
]);

const BATTLE_TILE = 48;
function battleViewWidth(engine) {
  return engine._cc_engine_story_battle_view_width?.() ?? 624;
}
function battleViewHeight(engine) {
  return engine._cc_engine_story_battle_view_height?.() ?? 384;
}
function battleViewTop(engine) {
  return engine._cc_engine_story_battle_view_top?.() ?? 0x38;
}
const BATTLE_PHASE_HATCH_CACHE = new Map();
const BATTLE_CONDITION_PATTERN_CACHE = new Map();
const NATIVE_BATTLE_END_GBK = Uint8Array.from([
  0xd7, 0xf7, 0xd5, 0xbd, 0xbd, 0xe1, 0xca, 0xf8,
]);
const NATIVE_CAMPAIGN_END_GBK = Uint8Array.from([
  0xc8, 0xab, 0xb3, 0xcc, 0xd7, 0xf7, 0xd5, 0xbd, 0xbd, 0xe1, 0xca, 0xf8,
]);
const NATIVE_WAR_REWARDS_GBK = Uint8Array.from([
  0xd5, 0xbd, 0xc0, 0xfb, 0xc6, 0xb7,
]);
const NATIVE_REWARD_AMOUNT_GBK = Uint8Array.from([
  0xb3, 0xea, 0xbd, 0xf0,
]);

const PARTY_SETUP_MOVEMENT_BANK_BY_CLASS = [
  5, 5, 5, 0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 10, 11, 0x12, 0x13, 0x14,
  0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x15, 0x16, 0x17, 0x18,
  0x19, 0x1a, 0x1b, 0x1c, 0x1d, 0x17, 0x17, 0x17, 0x0e, 0x0e,
  0x0e, 0x21, 0x22, 0x20, 0x1f, 0x1e, 0x17, 0x17, 0x27, 0x23,
  0x24, 0x25, 0x26, 0x44, 0x45,
];

const PARTY_SETUP_DEFAULT_TEMPLATE = Object.freeze({
  window: [615, 494],
  client: [599, 455],
  clientOrigin: [8, 31],
  controls: [],
});

function partySetupControls(template) {
  return new Map((template?.controls ?? []).map((control) => [control.id, control]));
}

function nativePartySetupGeometry(clientWidth, clientHeight, template) {
  const resolved = template ?? PARTY_SETUP_DEFAULT_TEMPLATE;
  const controls = partySetupControls(resolved);
  const [windowWidth, windowHeight] = resolved.window ?? [615, 494];
  const [, nativeClientHeight] = resolved.client ?? [599, 455];
  const [borderX, borderY] = resolved.clientOrigin ?? [8, 31];
  const count = controls.get(0x56c);
  const portrait = controls.get(0x43f);
  const countHeight = count?.rect?.[3] ?? 14;
  const portraitRect = portrait?.rect ?? [6, 8, 399, 306];
  const x = Math.trunc(
    (portraitRect[0] * 2 + portraitRect[2] - 400 - 2) / 2,
  );
  let y = Math.trunc((nativeClientHeight - (296 + 4 + 128) - countHeight) / 2);
  if (y < 0) y = 0;
  const portraitFrame = [x, y, 402, 298];
  y += 2 + 296;
  const countRect = [
    x, y, (count?.rect?.[0] ?? 41) + (count?.rect?.[2] ?? 128), countHeight,
  ];
  y += countHeight;
  const selectedFrame = [x, y, 402, 130];
  const originX = Math.trunc((clientWidth - windowWidth) / 2);
  const originY = Math.trunc((clientHeight - windowHeight) / 2);
  const clientX = originX + borderX;
  const clientY = originY + borderY;
  return {
    template: resolved,
    controls,
    controlList: resolved.controls ?? [],
    windowWidth,
    windowHeight,
    clientWidth: resolved.client?.[0] ?? 599,
    clientHeight: nativeClientHeight,
    borderX,
    borderY,
    originX,
    originY,
    clientX,
    clientY,
    portraitFrame,
    rosterRect: [portraitFrame[0] + 1, portraitFrame[1] + 1, 400, 296],
    countRect,
    selectedFrame,
    selectedRect: [selectedFrame[0] + 1, selectedFrame[1] + 1, 400, 128],
  };
}

function partySetupControlClientRect(layout, control) {
  if (!control?.rect) return null;
  return {
    x: layout.clientX + control.rect[0],
    y: layout.clientY + control.rect[1],
    width: control.rect[2],
    height: control.rect[3],
  };
}

function pointInsidePartySetupRect(point, rect) {
  return Boolean(rect) && point.x >= rect.x && point.x < rect.x + rect.width &&
    point.y >= rect.y && point.y < rect.y + rect.height;
}

/** Resource-236 hit tests in top-level client coordinates. */
export function nativePartySetupHitTest(engine, point, template) {
  if (!engine._cc_engine_story_party_selection_pending()) {
    return { candidate: -1, selectedCandidate: -1, confirm: false, cancel: false, sort: -1 };
  }
  const layout = nativePartySetupGeometry(
    engine._cc_engine_client_width(),
    engine._cc_engine_client_height(),
    template,
  );
  const candidateCount = engine._cc_engine_story_party_candidate_count();
  const rosterX = point.x - layout.clientX - layout.rosterRect[0];
  const rosterY = point.y - layout.clientY - layout.rosterRect[1];
  let candidate = -1;
  if (rosterX >= 8 && rosterY >= 8) {
    const column = Math.trunc((rosterX - 8) / 56);
    const row = Math.trunc((rosterY - 8) / 72);
    const visible = column + row * 7;
    if (column < 7 && row < 4 && visible < candidateCount) candidate = visible;
  }

  const selectedX = point.x - layout.clientX - layout.selectedRect[0];
  const selectedY = point.y - layout.clientY - layout.selectedRect[1];
  let selectedCandidate = -1;
  if (selectedX >= 0 && selectedY >= 0) {
    const column = Math.trunc(selectedX / 50);
    const row = Math.trunc(selectedY / 64);
    const slot = column + row * 8;
    if (column < 8 && row < 2 && slot < engine._cc_engine_story_party_selection_limit()) {
      selectedCandidate = engine._cc_engine_story_party_selected_candidate(slot);
    }
  }

  const confirm = pointInsidePartySetupRect(
    point,
    partySetupControlClientRect(layout, layout.controls.get(1)),
  );
  const cancel = pointInsidePartySetupRect(
    point,
    partySetupControlClientRect(layout, layout.controls.get(2)),
  );
  const sortX = point.x - layout.clientX - layout.rosterRect[0];
  const sortY = point.y - layout.clientY - layout.rosterRect[1];
  const sort = sortX >= 300 && sortX < 388
    ? sortY >= 244 && sortY < 260 ? 0 : sortY >= 266 && sortY < 282 ? 1 : -1
    : -1;
  return { candidate, selectedCandidate, confirm, cancel, sort };
}

function partySetupCharacterRecord(engine, identity) {
  const record = new Uint8Array(0x48);
  for (let offset = 0; offset < record.length; offset += 1) {
    record[offset] = engine._cc_engine_story_character_byte(identity, offset) & 0xff;
  }
  return record;
}

function partySetupCandidateRecord(engine, candidate) {
  const recordIndex =
    engine._cc_engine_story_party_candidate_record_index(candidate);
  return recordIndex >= 0
    ? partySetupCharacterRecord(engine, recordIndex)
    : null;
}

function partySetupNameBytes(record) {
  let end = 8;
  while (end < record.length && record[end] !== 0) end += 1;
  return record.slice(8, end);
}

function partySetupMovementResource(record) {
  const unitId = (record[0] | (record[1] << 8)) & 0xfff;
  const classId = record[0x2b] & 0xff;
  const variant = classId % 3;
  switch (unitId) {
    case 0: return 0x28 + variant;
    case 1: return 0x2b + variant;
    case 2: return 0x2e + variant;
    case 3: return variant === 0 ? 0x39 : 0x4d;
    case 0x0f: return 0x49 + variant;
    case 0x10: return 0x46 + variant;
    case 0x11: return 0x31 + variant;
    case 0x13: return 0x34 + variant;
    case 0x20: return variant === 0 ? 0x4c : 0x37;
    case 0x21: return variant === 0 ? 0x3a : 0x25;
    case 0x22: return 0x3b;
    case 0x23: case 0xaa: case 0xab: case 0xac: case 0xad: return 0x38;
    case 0x48: return 0x4f;
    case 0x4c: return 0x3c;
    case 0x4d: return 0x3f;
    case 0x51: return 0x41;
    case 99: case 100: return 0x3c;
    case 0x65: return 0x43;
    case 0x77: return 0x42;
    case 0x95: return 0x44;
    case 0xa2: case 0xa9: return 0x52;
    case 0xa3: return 0x50;
    case 0xa4: return 0x51;
    case 0xa5: return 0x40;
    case 0xa6: case 0xa7: case 0xa8: return 0x3d;
    default: return classId < PARTY_SETUP_MOVEMENT_BANK_BY_CLASS.length
      ? PARTY_SETUP_MOVEMENT_BANK_BY_CLASS[classId]
      : 0x45;
  }
}

// 0x477B62 applies a second resource-selection pass for the battle unit-info
// dialog.  A base resource below 0x22 is expanded to three consecutive banks
// and indexed by the live battle actor's +0x05 category; all other bases move
// into the +0x44 bank.  This is separate from the resource-236 party setup,
// which calls 0x406947 directly.
export function nativeBattleUnitMovementResource(
  record, actorSlot, actorCategory, battleMode,
) {
  const base = partySetupMovementResource(record);
  if (base < 0x22) {
    if (!battleMode || actorSlot < 0 || actorSlot > 0x72) {
      return (base * 3) & 0xff;
    }
    // 0x43FC1A normalizes actor +5 to 0..3; 0x477B62 then clamps 3 to 2.
    const normalized = (actorCategory & 0xff) < 4 ? actorCategory & 0xff : 0;
    return (base * 3 + (normalized < 3 ? normalized : 2)) & 0xff;
  }
  return (base + 0x44) & 0xff;
}

function partySetupPrimaryAttribute(category) {
  if (category < 10 || category === 24) return 0;
  if (category < 14 || category === 25) return 2;
  if (category < 18 || category === 26) return 1;
  return ({ 27: 3, 28: 4, 29: 5, 30: 6, 31: 8, 32: 7 })[category] ?? 255;
}

function partySetupEquipmentValue(item, storedLevel) {
  if (item.categoryByte >= 18) return item.baseValue;
  return Math.min(
    255,
    item.baseValue + Math.max(0, (storedLevel & 0xff) - 1) * item.growthValue,
  );
}

function partySetupEquipmentTotal(record, items, attribute) {
  let total = 0;
  for (let slot = 0; slot < 3; slot += 1) {
    const itemId = record[0x2e + slot * 3];
    if (itemId === 0xff) continue;
    const item = items.get(itemId);
    if (!item) continue;
    if (partySetupPrimaryAttribute(item.categoryByte) === attribute) {
      total += slot === 2
        ? item.baseValue
        : partySetupEquipmentValue(item, record[0x2f + slot * 3]);
    }
    const secondary = ({
      24: 0, 25: 2, 26: 1, 27: 3, 28: 4, 29: 5, 30: 6, 31: 8, 32: 7,
    })[item.equipmentEffectCategory] ?? 255;
    if (slot < 2 && item.categoryByte < 18 &&
        (item.categoryByte & 1) !== 0 && secondary === attribute) {
      total += item.secondaryValue;
    }
  }
  return total & 0xff;
}

function partySetupMetrics(record, items, classMovement) {
  const top = (offset) => {
    const signed = record[offset] < 0x80 ? record[offset] : record[offset] - 0x100;
    return ((signed << 1) << 24 >> 24) & 0xff;
  };
  const dword = (offset) => (
    record[offset] | (record[offset + 1] << 8) |
    (record[offset + 2] << 16) | (record[offset + 3] << 24)
  ) >>> 0;
  const clamp = (value, maximum) => Math.min(maximum, value);
  const hp = clamp(dword(0x1c) + partySetupEquipmentTotal(record, items, 5), 500);
  const mp = clamp(record[0x20] + partySetupEquipmentTotal(record, items, 6), 250);
  const classMove = classMovement.get(record[0x2b]) ?? 0;
  return {
    level: record[0x2c],
    experience: record[0x2d] === 0xff ? -1 : record[0x2d],
    topAttack: top(0x21),
    topSpirit: top(0x23),
    topDefense: top(0x22),
    topAgility: top(0x24),
    topLuck: top(0x25),
    hp,
    mp,
    attack: clamp(record[0x15] + partySetupEquipmentTotal(record, items, 0), 400),
    spirit: clamp(record[0x17] + partySetupEquipmentTotal(record, items, 2), 400),
    defense: clamp(record[0x16] + partySetupEquipmentTotal(record, items, 1), 400),
    agility: clamp(record[0x18] + partySetupEquipmentTotal(record, items, 3), 300),
    luck: clamp(record[0x19] + partySetupEquipmentTotal(record, items, 4), 300),
    move: clamp(classMove + partySetupEquipmentTotal(record, items, 7), 255),
  };
}

function battleConditionPattern(context, rgb) {
  const key = rgb.join(',');
  let tile = BATTLE_CONDITION_PATTERN_CACHE.get(key);
  if (!tile) {
    tile = document.createElement('canvas');
    tile.width = 48;
    tile.height = 48;
    const painter = tile.getContext('2d');
    painter.fillStyle = `rgb(${key})`;
    for (let y = 0; y < tile.height; y += 1) {
      for (let x = (y & 1); x < tile.width; x += 2) {
        painter.fillRect(x, y, 1, 1);
      }
    }
    BATTLE_CONDITION_PATTERN_CACHE.set(key, tile);
  }
  return context.createPattern(tile, 'repeat');
}

function assetUrl(path) {
  return new URL(path, import.meta.url).href;
}

async function loadBytes(name, root = ASSET_ROOT) {
  const response = await fetch(assetUrl(root + name));
  if (!response.ok) throw new Error(`Unable to load ${name}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

let duelLogoIndices = null;
let duelLogoLoadPromise = null;
let duelLogoCanvas = null;
let duelLogoCanvasPalette = null;

// 0x443773 paints the actor name four times. Every 0x41ECF8 pass offsets the
// text rectangle by its layer index before drawing the same glyph mask.
const DUEL_NAME_LAYERS = Object.freeze([
  Object.freeze([0x18, 0]),
  Object.freeze([0x18, 1]),
  Object.freeze([0xac, 2]),
  Object.freeze([0x3c, 3]),
]);
const DUEL_NAME_LAYERS_RIGHT = Object.freeze([
  Object.freeze([0x18, 0]),
  Object.freeze([0x18, 1]),
  Object.freeze([0x9a, 2]),
  Object.freeze([0x2a, 3]),
]);

function ensureDuelLogoResource() {
  if (duelLogoIndices !== null) return Promise.resolve(duelLogoIndices);
  if (duelLogoLoadPromise !== null) return duelLogoLoadPromise;
  duelLogoLoadPromise = loadBytes('runtime-game/Logo.e5').then((bytes) => {
    const indices = readE5Resource(openE5Container(bytes), 5);
    if (indices.length !== 0x270 * 0x180) {
      throw new RangeError('Native duel LOGO.E5 resource 5 is incomplete');
    }
    duelLogoIndices = indices;
    return indices;
  }).catch(() => {
    duelLogoLoadPromise = null;
    return null;
  });
  return duelLogoLoadPromise;
}

function duelLogoCanvasFor(palette) {
  if (duelLogoIndices === null) return null;
  if (duelLogoCanvas === null || duelLogoCanvasPalette !== palette) {
    duelLogoCanvas = indexedRgbCanvas(duelLogoIndices, 0x270, 0x180, palette);
    duelLogoCanvasPalette = palette;
  }
  return duelLogoCanvas;
}

async function loadJsonAsset(name) {
  return JSON.parse(new TextDecoder().decode(await loadBytes(name)));
}

function hexBytes(text) {
  const output = new Uint8Array(text.length >> 1);
  for (let index = 0; index < output.length; index += 1) {
    output[index] = Number.parseInt(text.slice(index * 2, index * 2 + 2), 16);
  }
  return output;
}

function base64Bytes(text) {
  const decoded = atob(text);
  const output = new Uint8Array(decoded.length);
  for (let index = 0; index < decoded.length; index += 1) output[index] = decoded.charCodeAt(index);
  return output;
}

function asciiBytes(text) {
  return Uint8Array.from(text, (value) => value.charCodeAt(0));
}

function expandNativeScenePalette(nativePalette, systemPalette) {
  const expanded = Uint8Array.from(
    nativePalette,
    (value) => (value & 0x0f) << 4,
  );
  for (const entry of systemPalette.entries) {
    const offset = entry.index * 3;
    // Pmpalet entries are native B,R,G bytes. Windows system colors arrive as
    // conventional B,G,R entries and must be reordered into that native layout.
    expanded[offset] = entry.b & 0xf0;
    expanded[offset + 1] = entry.r & 0xf0;
    expanded[offset + 2] = entry.g & 0xf0;
  }
  return expanded;
}

/**
 * Original 0x40BC37 background selection. `sceneByte` is the raw PMAP
 * resource from story opcode 39; the C++ core already derives
 * `map_resource_`, so callers must not add the scene offset a second time.
 */
function nativeSceneBackgroundSelection(sceneModeValue, sceneByteValue) {
  const sceneMode = sceneModeValue & 0xff;
  const sceneByte = sceneByteValue & 0xff;
  if (sceneMode === 0) {
    return { sceneMode, sceneByte, resourceIndex: sceneByte, copyMode: 'linear' };
  }
  if (sceneMode === 1) {
    return {
      sceneMode,
      sceneByte,
      resourceIndex: (sceneByte + 0x72) & 0xff,
      copyMode: 'linear',
    };
  }
  if (sceneMode === 2) {
    return {
      sceneMode,
      sceneByte,
      resourceIndex: (sceneByte + 0x28) & 0xff,
      copyMode: 'tiled',
    };
  }
  return null;
}

/**
 * Original 0x41E050 persistent palette transaction. The resource replaces
 * the prefix, then the complete 768-byte buffer is shifted from eight-bit
 * resource color down to the native four-bit palette. Short resources keep
 * the shifted tail of the preceding state.
 */
function loadNativePersistentScenePalette(previousNative, resource) {
  const nativePalette = Uint8Array.from(previousNative);
  nativePalette.set(resource.subarray(0, Math.min(768, resource.length)), 0);
  for (let index = 0; index < nativePalette.length; index += 1) {
    nativePalette[index] >>= 4;
  }
  return nativePalette;
}

function paletteColorIndex(color, palette) {
  let dominant = 0;
  let maximum = 0;
  for (let channel = 0; channel < 3; channel += 1) {
    if (color[channel] > maximum) {
      maximum = color[channel];
      dominant = channel;
    }
  }
  let result = 0;
  let bestMaximum = 65535;
  let bestTotal = 65535;
  for (let index = 10; index < 246; index += 1) {
    let differenceMaximum = 0;
    let total = 0;
    let candidateDominant = 0;
    let candidateMaximum = 0;
    for (let channel = 0; channel < 3; channel += 1) {
      const value = palette[index * 3 + channel];
      const difference = Math.abs(color[channel] - value);
      differenceMaximum = Math.max(differenceMaximum, difference);
      total += difference;
      if (value > candidateMaximum) {
        candidateMaximum = value;
        candidateDominant = channel;
      }
    }
    if (differenceMaximum <= bestMaximum && total <= bestTotal &&
        dominant === candidateDominant) {
      result = index;
      bestMaximum = differenceMaximum;
      bestTotal = total;
    }
  }
  return result;
}

function buildPaletteLookup(palette) {
  const lookup = new Uint8Array(4096);
  for (let red = 0; red < 16; red += 1) {
    for (let green = 0; green < 16; green += 1) {
      for (let blue = 0; blue < 16; blue += 1) {
        lookup[red * 256 + green * 16 + blue] = paletteColorIndex(
          [red, green, blue], palette,
        );
      }
    }
  }
  return lookup;
}

function flashPaletteIndex(index, strength, palette, lookup) {
  if (index === 0) return 0;
  const offset = index * 3;
  return lookup[
    Math.min(15, (palette[offset] >> 4) + strength) * 256 +
    Math.min(15, (palette[offset + 1] >> 4) + strength) * 16 +
    Math.min(15, (palette[offset + 2] >> 4) + strength)
  ];
}

function statusPaletteIndex(index, palette, lookup) {
  if (index === 0) return 0;
  const offset = index * 3;
  const adjust = (value, parameter) => parameter < 8
    ? Math.max(0, value - (7 - parameter) * 2)
    : Math.min(15, value + parameter * 2 - 14);
  return lookup[
    adjust(palette[offset] >> 4, 4) * 256 +
    adjust(palette[offset + 1] >> 4, 15) * 16 +
    adjust(palette[offset + 2] >> 4, 15)
  ];
}

function indexedSpriteCanvas(
  source, offset, width, height, palette, lookup, flashStages, critical,
) {
  if (offset < 0 || offset + width * height > source.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const colors = Array.from({ length: 256 }, (_, index) => nativePaletteRgb(palette, index));
  const outputIndices = new Uint8Array(width * height);
  const outputAlpha = new Uint8ClampedArray(width * height);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    let index = source[offset + pixel];
    for (const strength of flashStages) {
      index = flashPaletteIndex(index, strength, palette, lookup);
    }
    if (critical) index = statusPaletteIndex(index, palette, lookup);
    if (index === 0) continue;
    outputIndices[pixel] = index;
    outputAlpha[pixel] = 255;
    const target = pixel * 4;
    const color = colors[index];
    image.data[target] = color[0];
    image.data[target + 1] = color[1];
    image.data[target + 2] = color[2];
    image.data[target + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return registerNativeIndexedCanvas(
    canvas, outputIndices, width, height, outputAlpha,
  );
}

function indexedCanvas(pixels, width, height, palette, transparentIndex = -1) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const image = context.createImageData(width, height);
  const colors = Array.from({ length: 256 }, (_, index) => nativePaletteRgb(palette, index));
  const alpha = new Uint8ClampedArray(width * height);
  for (let index = 0; index < pixels.length; index += 1) {
    const value = pixels[index];
    const target = index * 4;
    const color = colors[value];
    image.data[target] = color[0];
    image.data[target + 1] = color[1];
    image.data[target + 2] = color[2];
    image.data[target + 3] = value === transparentIndex ? 0 : 255;
    alpha[index] = image.data[target + 3];
  }
  context.putImageData(image, 0, 0);
  return registerNativeIndexedCanvas(
    canvas, pixels, width, height, alpha,
  );
}

function indexedRgbCanvas(pixels, width, height, paletteRgb, transparentIndex = -1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const alpha = new Uint8ClampedArray(width * height);
  for (let index = 0; index < pixels.length; index += 1) {
    const value = pixels[index];
    const target = index * 4;
    image.data[target] = paletteRgb[value * 3] ?? 0;
    image.data[target + 1] = paletteRgb[value * 3 + 1] ?? 0;
    image.data[target + 2] = paletteRgb[value * 3 + 2] ?? 0;
    image.data[target + 3] = value === transparentIndex ? 0 : 255;
    alpha[index] = image.data[target + 3];
  }
  context.putImageData(image, 0, 0);
  return registerNativeIndexedCanvas(
    canvas, pixels, width, height, alpha,
  );
}

function nativeLogoDisplayPalette(nativePalette) {
  return Uint8Array.from({ length: 0x300 }, (_, offset) => {
    const source = Math.trunc(offset / 3) * 3 + [1, 2, 0][offset % 3];
    return (nativePalette[source] ?? 0) * 0x10;
  });
}

function patternCanvas(source, width, height, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const colors = Array.from({ length: 256 }, (_, index) => nativePaletteRgb(palette, index));
  for (let index = 0; index < source.length; index += 1) {
    const color = colors[source[index]];
    const target = index * 4;
    image.data[target] = color[0];
    image.data[target + 1] = color[1];
    image.data[target + 2] = color[2];
    image.data[target + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return registerNativeIndexedCanvas(canvas, source, width, height);
}

async function loadImageAsset(name, root = ASSET_ROOT) {
  const bytes = await loadBytes(name, root);
  const objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
  const image = new Image();
  image.src = objectUrl;
  try {
    await image.decode();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
  return image;
}

function indexedPngCanvas(indexed, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = indexed.width;
  canvas.height = indexed.height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(indexed.width, indexed.height);
  const colors = Array.from({ length: 256 }, (_, index) => [
    (palette[index * 3] ?? 0) << 4,
    (palette[index * 3 + 1] ?? 0) << 4,
    (palette[index * 3 + 2] ?? 0) << 4,
  ]);
  for (let pixel = 0; pixel < indexed.indices.length; pixel += 1) {
    const color = colors[indexed.indices[pixel]];
    const target = pixel * 4;
    image.data[target] = color[0];
    image.data[target + 1] = color[1];
    image.data[target + 2] = color[2];
    image.data[target + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return registerNativeIndexedCanvas(
    canvas, indexed.indices, indexed.width, indexed.height,
  );
}

function indexedTile(source, offset, width, height, palette, transparentIndex = -1) {
  return indexedCanvas(
    source.subarray(offset, offset + width * height),
    width,
    height,
    palette,
    transparentIndex,
  );
}

function tileMajorCanvas(source, width, height, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const colors = Array.from({ length: 256 }, (_, index) => nativePaletteRgb(palette, index));
  const outputIndices = new Uint8Array(width * height);
  const tileWidth = 8;
  const tileHeight = 8;
  let sourceOffset = 0;
  for (let tileY = 0; tileY < height; tileY += tileHeight) {
    for (let tileX = 0; tileX < width; tileX += tileWidth) {
      for (let row = 0; row < tileHeight; row += 1) {
        for (let column = 0; column < tileWidth; column += 1) {
          const value = source[sourceOffset];
          sourceOffset += 1;
          const target = ((tileY + row) * width + tileX + column) * 4;
          outputIndices[(tileY + row) * width + tileX + column] = value;
          const color = colors[value];
          image.data[target] = color[0];
          image.data[target + 1] = color[1];
          image.data[target + 2] = color[2];
          image.data[target + 3] = 255;
        }
      }
    }
  }
  if (sourceOffset !== source.length) {
    throw new Error(`Unexpected tile-major map length: consumed ${sourceOffset}/${source.length}`);
  }
  context.putImageData(image, 0, 0);
  return registerNativeIndexedCanvas(canvas, outputIndices, width, height);
}

function linearCanvas(source, width, height, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const colors = Array.from({ length: 256 }, (_, index) => nativePaletteRgb(palette, index));
  if (source.length < width * height) {
    throw new Error(`Unexpected linear map length: ${source.length}/${width * height}`);
  }
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const color = colors[source[pixel]];
    const target = pixel * 4;
    image.data[target] = color[0];
    image.data[target + 1] = color[1];
    image.data[target + 2] = color[2];
    image.data[target + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return registerNativeIndexedCanvas(
    canvas, source.subarray(0, width * height), width, height,
  );
}

function makeGlyphFont(data) {
  const single = new Map(data.singleCodes.map((code, index) => [code, index]));
  const double = new Map(data.doubleCodes.map((code, index) => [code, index]));
  return {
    single,
    double,
    singleBytes: hexBytes(data.singleMasksHex),
    doubleBytes: hexBytes(data.doubleMasksHex),
    maskHeight: data.maskHeight,
    height: data.textMetrics[0],
    cellWidth: data.textMetrics[5],
    verticalOffset: data.verticalOffset,
    cache: new Map(),
  };
}

export function makeBattlePhaseFont(data) {
  return {
    height: data.dib.height,
    cellWidth: data.glyphCellWidth,
    single: new Map(data.singleCodes.map((code, index) => [code, index])),
    double: new Map(data.doubleCodes.map((code, index) => [code, index])),
    singleBytes: hexBytes(data.singleMasksHex),
    doubleBytes: hexBytes(data.doubleMasksHex),
  };
}

function makeGbkCodeMap(...glyphBanks) {
  const map = new Map();
  for (const bank of glyphBanks) {
    for (let index = 0; index + 1 < bank.unicodeCodes.length; index += 2) {
      map.set(bank.unicodeCodes[index], bank.unicodeCodes[index + 1]);
    }
  }
  return map;
}

let nativeGbkEncoderCache = null;

function encodeNativeGbkText(text) {
  if (!nativeGbkEncoderCache) {
    const map = new Map();
    const decoder = new TextDecoder('gbk');
    for (let high = 0x81; high <= 0xfe; high += 1) {
      for (let low = 0x40; low <= 0xfe; low += 1) {
        if (low === 0x7f) continue;
        const decoded = decoder.decode(Uint8Array.of(high, low));
        if (decoded.length === 1 && decoded !== '\ufffd') map.set(decoded, (high << 8) | low);
      }
    }
    nativeGbkEncoderCache = map;
  }
  const output = [];
  for (const character of text) {
    const point = character.codePointAt(0);
    if (point < 0x80) {
      output.push(point);
      continue;
    }
    const code = nativeGbkEncoderCache.get(character);
    output.push(...(code === undefined ? [0x3f] : [code >> 8, code & 0xff]));
  }
  return Uint8Array.from(output);
}

function encodeBattlePhaseGbkText(text, codeMap) {
  const output = [];
  for (const character of text) {
    const point = character.codePointAt(0);
    if (point < 0x80) {
      output.push(point);
      continue;
    }
    const code = codeMap.get(point);
    if (code === undefined) {
      output.push(0x3f);
    } else {
      output.push(code >> 8, code & 0xff);
    }
  }
  return Uint8Array.from(output);
}

function makeRawBattlePhaseTextMask(raw, height, phaseFonts, titleFont) {
  let useTitleFont = height === 64 && raw.length > 0;
  for (let index = 0; useTitleFont && index < raw.length;) {
    const code = raw[index];
    if (code >= 0x81) {
      if (index + 1 >= raw.length || !titleFont.double.has((code << 8) | raw[index + 1])) {
        useTitleFont = false;
        break;
      }
      index += 2;
    } else {
      index += 1;
    }
  }
  const font = useTitleFont ? titleFont : phaseFonts.get(height);
  if (!font) throw new RangeError(`Unsupported native phase height ${height}`);
  return makeRawGlyphTextMask(raw, font);
}

export function makeRawGlyphTextMask(raw, font) {
  const sourceHeight = font.height;
  const cropTop = font.cropTop ?? 0;
  const outputHeight = font.outputHeight ?? sourceHeight;
  const parts = [];
  let width = 0;
  for (let index = 0; index < raw.length;) {
    const code = raw[index];
    const doubleByte = code >= 0x81 && index + 1 < raw.length;
    const value = doubleByte ? (code << 8) | raw[index + 1] : code;
    const glyphIndex = (doubleByte ? font.double : font.single).get(value);
    const cellWidth = doubleByte ? font.cellWidth * 2 : font.cellWidth;
    const rowBytes = Math.ceil(cellWidth / 8);
    const mask = doubleByte ? font.doubleBytes : font.singleBytes;
    const offset = glyphIndex === undefined ? -1 : glyphIndex * rowBytes * sourceHeight;
    parts.push({
      mask: offset < 0
        ? new Uint8Array(rowBytes * sourceHeight)
        : mask.slice(offset, offset + rowBytes * sourceHeight),
      width: cellWidth,
      rowBytes,
    });
    width += cellWidth;
    index += doubleByte ? 2 : 1;
  }
  const rowBytes = Math.ceil(width / 8);
  const mask = new Uint8Array(rowBytes * outputHeight);
  let cursor = 0;
  for (const part of parts) {
    for (let y = 0; y < outputHeight; y += 1) {
      for (let x = 0; x < part.width; x += 1) {
        const sourceRow = y + cropTop;
        if (sourceRow >= sourceHeight) continue;
        const source = part.mask[sourceRow * part.rowBytes + (x >> 3)] ?? 0;
        if ((source & (0x80 >> (x & 7))) === 0) continue;
        const targetX = cursor + x;
        const target = y * rowBytes + (targetX >> 3);
        mask[target] |= 0x80 >> (targetX & 7);
      }
    }
    cursor += part.width;
  }
  return { mask, width, height: outputHeight };
}

function makeBattlePhaseTextMask(
  text, height, phaseFonts, titleFont, codeMap,
) {
  return makeRawBattlePhaseTextMask(
    encodeBattlePhaseGbkText(text, codeMap), height, phaseFonts, titleFont,
  );
}

function battlePhaseMaskCanvas(textMask, color) {
  const canvas = document.createElement('canvas');
  canvas.width = textMask.width;
  canvas.height = textMask.height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(textMask.width, textMask.height);
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(color);
  const red = hex ? Number.parseInt(hex[1], 16) : Number.parseInt(rgb?.[1] ?? '0', 10);
  const green = hex ? Number.parseInt(hex[2], 16) : Number.parseInt(rgb?.[2] ?? '0', 10);
  const blue = hex ? Number.parseInt(hex[3], 16) : Number.parseInt(rgb?.[3] ?? '0', 10);
  const rowBytes = Math.ceil(textMask.width / 8);
  for (let y = 0; y < textMask.height; y += 1) {
    for (let x = 0; x < textMask.width; x += 1) {
      if ((textMask.mask[y * rowBytes + (x >> 3)] & (0x80 >> (x & 7))) === 0) continue;
      const target = (y * textMask.width + x) * 4;
      image.data[target] = red;
      image.data[target + 1] = green;
      image.data[target + 2] = blue;
      image.data[target + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function glyphCanvas(font, bytes, offset, width, color) {
  const key = `${width}:${offset}:${color}`;
  const cached = font.cache.get(key);
  if (cached) return cached;
  const rowBytes = Math.ceil(width / 8);
  const height = font.height ?? font.maskHeight;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const image = context.createImageData(width, height);
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(color);
  const red = match ? Number.parseInt(match[1], 16) : Number.parseInt(rgb?.[1] ?? '0', 10);
  const green = match ? Number.parseInt(match[2], 16) : Number.parseInt(rgb?.[2] ?? '0', 10);
  const blue = match ? Number.parseInt(match[3], 16) : Number.parseInt(rgb?.[3] ?? '0', 10);
  for (let row = 0; row < height; row += 1) {
    const sourceRow = row + (font.verticalOffset ?? 0);
    for (let column = 0; column < width; column += 1) {
      const source = sourceRow * rowBytes + (column >> 3);
      if ((bytes[offset + source] & (0x80 >> (column & 7))) === 0) continue;
      const target = (row * width + column) * 4;
      image.data[target] = red;
      image.data[target + 1] = green;
      image.data[target + 2] = blue;
      image.data[target + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  font.cache.set(key, canvas);
  return canvas;
}

function drawGlyphBytes(
  context, font, bytes, x, y, color, maxWidth, cellWidth, lineAdvance, scale = 1,
) {
  let cursorX = x;
  let cursorY = y;
  for (let index = 0; index < bytes.length; index += 1) {
    const value = bytes[index];
    if (value === 0x0a) {
      cursorX = x;
      cursorY += lineAdvance;
      continue;
    }
    let width = cellWidth;
    let maskOffset = -1;
    let glyphBytes = font.singleBytes;
    if (value >= 0x81 && index + 1 < bytes.length) {
      const code = (value << 8) | bytes[index + 1];
      const glyphIndex = font.double.get(code);
      if (glyphIndex !== undefined) {
        width <<= 1;
        maskOffset = glyphIndex * font.maskHeight * 2;
        glyphBytes = font.doubleBytes;
      }
      index += 1;
    } else {
      const glyphIndex = font.single.get(value);
      if (glyphIndex !== undefined) maskOffset = glyphIndex * font.maskHeight;
    }
    const drawWidth = width * scale;
    if (maskOffset >= 0 && cursorX + drawWidth <= x + maxWidth) {
      const glyph = glyphCanvas(font, glyphBytes, maskOffset, width, color);
      context.drawImage(
        glyph, cursorX, cursorY, drawWidth, glyph.height * scale,
      );
    }
    cursorX += drawWidth;
  }
  return cursorY;
}

function drawCenteredGlyphLines(
  context, font, bytes, x, y, color, maxWidth, cellWidth, lineAdvance,
) {
  const lines = [];
  let lineStart = 0;
  for (let index = 0; index <= bytes.length; index += 1) {
    if (index !== bytes.length && bytes[index] !== 0x0a) continue;
    const line = bytes.slice(lineStart, index);
    lines.push({
      bytes: line,
      width: nativeTextDisplayUnits(line) * cellWidth,
    });
    lineStart = index + 1;
  }
  const blockWidth = Math.min(
    maxWidth,
    Math.max(...lines.map((line) => line.width)),
  );
  lines.forEach((line, index) => {
    drawGlyphBytes(
      context,
      font,
      line.bytes,
      x + Math.trunc((blockWidth - line.width) / 2),
      y + index * lineAdvance,
      color,
      blockWidth,
      cellWidth,
      lineAdvance,
    );
  });
}

function nativeTextDisplayUnits(bytes) {
  let units = 0;
  for (let index = 0; index < bytes.length; index += 1) {
    const value = bytes[index];
    const doubleByte = value >= 0x81 && index + 1 < bytes.length;
    units += doubleByte ? 2 : 1;
    if (doubleByte) index += 1;
  }
  return units;
}

function indexedPatternCanvas(patternBytes, shades) {
  if (patternBytes.length !== 48 * 48) {
    throw new Error(`Unexpected native system-face pattern length ${patternBytes.length}`);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const context = canvas.getContext('2d');
  const image = context.createImageData(48, 48);
  for (let index = 0; index < patternBytes.length; index += 1) {
    const color = shades[patternBytes[index]];
    if (!color) throw new Error(`Unmapped native system-face shade ${patternBytes[index]}`);
    const target = index * 4;
    image.data[target] = color[0];
    image.data[target + 1] = color[1];
    image.data[target + 2] = color[2];
    image.data[target + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function saveListSurface(scene, kind) {
  const cache = scene.nativeDialogs.saveListSurfaces;
  const cached = cache.get(kind);
  if (cached) return cached;
  const shades = kind === 'saveSelected'
    ? { 20: [189, 56, 37], 21: [174, 52, 34], 22: [160, 48, 32] }
    : kind === 'selected'
      ? { 20: [18, 113, 170], 21: [17, 104, 157], 22: [16, 96, 144] }
      : kind === 'strategyUnavailable'
        ? { 20: [245, 245, 245], 21: [226, 226, 226], 22: [208, 208, 208] }
      : kind === 'normalOdd'
        ? { 20: [226, 226, 226], 21: [209, 209, 209], 22: [192, 192, 192] }
      : kind === 'dialogFace'
        ? { 20: [255, 255, 255], 21: [255, 255, 255], 22: [240, 240, 240] }
      : { 20: [255, 255, 255], 21: [244, 244, 244], 22: [224, 224, 224] };
  const image = indexedPatternCanvas(scene.nativeDialogs.saveListPattern, shades);
  cache.set(kind, image);
  return image;
}

function concatBytes(parts) {
  const size = parts.reduce((total, part) => total + part.length, 0);
  const output = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function encodeDialogText(scene, text) {
  return encodeBattlePhaseGbkText(text, scene.nativeDialogs.dialogGbkCodes);
}

// 0x41A518 assembles the third ListView column. D bytes 5..0x1a and
// 0x1b..0x34 are already CP936, so retain them verbatim and append only the
// native mode-specific suffix.
function saveRowDescriptionBytes(scene, row) {
  if (!row || row.version === 0) return scene.nativeDialogs.unusedSaveDescription;
  if (row.mode === 3) {
    return concatBytes([
      row.title,
      encodeDialogText(scene, ' - '),
      row.battleName,
      encodeDialogText(
        scene,
        ` - (第${String(row.turn).padStart(2, ' ')}回合)`,
      ),
    ]);
  }
  if (row.mode === 4) {
    return concatBytes([
      row.title,
      encodeDialogText(scene, ' - '),
      row.battleName,
      encodeDialogText(scene, ' - 战斗结束'),
    ]);
  }
  return concatBytes([row.title, encodeDialogText(scene, '  '), row.battleName]);
}

function saveConfirmationText(scene, row, slot, action) {
  // The native controller passes a two-space description buffer when the
  // selected slot has no header; this is visible in the comma alignment.
  const description = row
    ? saveRowDescriptionBytes(scene, row)
    : encodeDialogText(scene, '  ');
  return concatBytes([
    encodeDialogText(scene, `进度No.${String(slot + 1).padStart(2, ' ')}: `),
    description,
    encodeDialogText(scene, action === 101 ? '，\n可以保存吗？' : '，\n可以读取吗？'),
  ]);
}

function maxNativeLineWidth(bytes, cellWidth) {
  let width = 0;
  let current = 0;
  for (let index = 0; index < bytes.length; index += 1) {
    if (bytes[index] === 0x0a) {
      width = Math.max(width, current);
      current = 0;
    } else if (bytes[index] >= 0x81 && index + 1 < bytes.length) {
      current += cellWidth * 2;
      index += 1;
    } else {
      current += cellWidth;
    }
  }
  return Math.max(width, current);
}

function fillNativePattern(context, pattern, x, y, width, height, phaseX, phaseY) {
  const offsetX = ((Math.trunc(phaseX) % pattern.width) + pattern.width) % pattern.width;
  const offsetY = ((Math.trunc(phaseY) % pattern.height) + pattern.height) % pattern.height;
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  for (let sourceY = -offsetY; sourceY < height; sourceY += pattern.height) {
    for (let sourceX = -offsetX; sourceX < width; sourceX += pattern.width) {
      context.drawImage(pattern, x + sourceX, y + sourceY);
    }
  }
  context.restore();
}

function readString(engine, pointer, length) {
  return pointer && length > 0 ? engine.HEAPU8.slice(pointer, pointer + length) : new Uint8Array();
}

function drawNativeMenuGlyphs(context, engine, scene, pointer, length, x, y, color) {
  const bytes = readString(engine, pointer, length);
  drawGlyphBytes(
    context, scene.dialogFont, bytes, x, y, color, 0x180,
    scene.dialogFont.cellWidth, 16,
  );
}

function drawCustomNativeMenuPopup(
  context, engine, scene, root, popupX, popupY, selectedItem,
) {
  const width = engine._cc_engine_top_menu_popup_width(root);
  const height = engine._cc_engine_top_menu_popup_height(root);
  const surfaceX = popupX - 3;
  const surfaceY = popupY - 3;
  // The captured Win32 popup uses a three-pixel non-client border around a
  // flat menu face. Reuse those exact colours for extension menus while the
  // items remain shared-core data rather than browser-owned DOM.
  context.fillStyle = '#e5e5e5';
  context.fillRect(surfaceX, surfaceY, width + 6, height + 6);
  context.fillStyle = '#f9f9f9';
  context.fillRect(popupX, popupY, width, height);

  const count = engine._cc_engine_top_menu_item_count(root);
  for (let index = 0; index < count; index += 1) {
    const itemY = popupY + engine._cc_engine_top_menu_item_y(root, index);
    const state = engine._cc_engine_top_menu_item_state(root, index);
    if (index === selectedItem && state === 0) {
      context.fillStyle = '#f0f0f0';
      context.fillRect(popupX, itemY, width, 22);
    }
    if (engine._cc_engine_top_menu_item_checked(root, index)) {
      context.strokeStyle = '#000000';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(popupX + 7, itemY + 11);
      context.lineTo(popupX + 9, itemY + 13);
      context.lineTo(popupX + 13, itemY + 8);
      context.stroke();
    }
    drawNativeMenuGlyphs(
      context,
      engine,
      scene,
      engine._cc_engine_top_menu_item_label(root, index),
      engine._cc_engine_top_menu_item_label_size(root, index),
      popupX + 20,
      itemY + 3,
      state === 1 ? '#a0a0a0' : '#000000',
    );
  }
}

function nativeDialogFrameInsets(engine, width, height) {
  return {
    left: engine._cc_engine_native_dialog_client_x() -
      engine._cc_engine_native_dialog_x(),
    top: engine._cc_engine_native_dialog_client_y() -
      engine._cc_engine_native_dialog_y(),
    right: width - engine._cc_engine_native_dialog_client_width() -
      (engine._cc_engine_native_dialog_client_x() -
        engine._cc_engine_native_dialog_x()),
    bottom: height - engine._cc_engine_native_dialog_client_height() -
      (engine._cc_engine_native_dialog_client_y() -
        engine._cc_engine_native_dialog_y()),
  };
}

function drawSmallDialogFrame(
  context, scene, x, y, width, height, caption,
  insets = { left: 3, top: 29, right: 3, bottom: 3 },
) {
  context.save();
  context.fillStyle = '#ffffff';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#f3f3f3';
  context.fillRect(x, y, width, insets.top);
  context.fillStyle = '#f0f0f0';
  context.fillRect(
    x + insets.left,
    y + insets.top,
    width - insets.left - insets.right,
    height - insets.top - insets.bottom,
  );
  context.fillStyle = '#000000';
  context.fillRect(
    x, y + insets.top, insets.left, height - insets.top - insets.bottom,
  );
  context.fillRect(
    x + width - insets.right,
    y + insets.top,
    insets.right,
    height - insets.top - insets.bottom,
  );
  context.fillRect(
    x, y + height - insets.bottom, width, insets.bottom,
  );
  drawGlyphBytes(
    context,
    scene.dialogFont,
    encodeDialogText(scene, caption),
    x + 20,
    y + 8,
    '#6d6d6d',
    width - 44,
    scene.dialogFont.cellWidth,
    16,
  );
  if (context.canvas.dataset.nativeDialogHasCloseButton === '1') {
    const closeX = x + width - 20;
    const closeY = y + 9;
    context.strokeStyle = '#8a8a8a';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(closeX + 0.5, closeY + 0.5);
    context.lineTo(closeX + 8.5, closeY + 8.5);
    context.moveTo(closeX + 8.5, closeY + 0.5);
    context.lineTo(closeX + 0.5, closeY + 8.5);
    context.stroke();
  }
  context.restore();
}

function imagePatchDiff(first, firstX, firstY, second, secondX, secondY,
                        width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const sample = (image, x, y) => {
    context.clearRect(0, 0, width, height);
    context.drawImage(image, x, y, width, height, 0, 0, width, height);
    return context.getImageData(0, 0, width, height).data;
  };
  const before = sample(first, firstX, firstY);
  const after = sample(second, secondX, secondY);
  const pixels = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      if (before[offset] === after[offset] &&
          before[offset + 1] === after[offset + 1] &&
          before[offset + 2] === after[offset + 2] &&
          before[offset + 3] === after[offset + 3]) continue;
      pixels.push({
        x,
        y,
        selected: Array.from(before.subarray(offset, offset + 4)),
        cleared: Array.from(after.subarray(offset, offset + 4)),
      });
    }
  }
  return pixels;
}

function drawNativeControlPatch(context, x, y, pixels, selected) {
  for (const pixel of pixels) {
    const color = selected ? pixel.selected : pixel.cleared;
    context.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${color[3] / 255})`;
    context.fillRect(x + pixel.x, y + pixel.y, 1, 1);
  }
}

const NATIVE_ITEM_COLUMN_TYPES = Object.freeze({
  // 0x467F2E registers the equipment report columns in this native order.
  weapons: Object.freeze([0, 12, 3, 5, 1, 2, 10]),
  items: Object.freeze([0, 11, 4, 5]),
});

const NATIVE_ITEM_COLUMN_LABELS = Object.freeze([
  '名称', 'Lv', 'Exp', '属性', '功效', '效果', '价格',
  '总数', '装备', '卖价', '特殊效果', '库存', '持有者',
]);

const NATIVE_ITEM_WIDTH_SAMPLES = Object.freeze([
  '道具名文字数', 'Lv', 'MAX', '属性', '兵种上升', '效果', '价格',
  '总数', '装备', '价格', '特殊效果', '库存', '持有者',
]);

// 0x48BC50. 0x46776A resolves the native effect-category byte through this
// recovered table for the item-overview "功效" column.
const NATIVE_ITEM_EFFECT_LABELS = Object.freeze([
  '每回合恢复HP', '每回合恢复MP', '每回合恢复状态', '每回合获得Exp',
  '每回合获得武器Exp', '每回合获得护具Exp', '辅助攻击力', '辅助精神力',
  '辅助防御力', '辅助爆发力', '辅助士气', '辅助HP', '辅助MP',
  '辅助获得Exp', '辅助移动力', '突击移动', '恶路移动', '混乱攻击',
  '中毒攻击', '麻痹攻击', '封杀策略', '辅助攻击命中', '遇反击后反击',
  '致命一击攻击', '远距攻击', '穿透攻击', '无反击攻击', '骑马攻击',
  '引导攻击', '辅助火类策略', '辅助风类策略', '节约MP', '可以禁咒',
  '策略模仿', '辅助策略命中', '辅助攻击防御', '辅助策略防御',
  '辅助全防御', '防御远距攻击', '防御致命一击', '防御两次攻击',
  '减轻策略损伤', 'MP辅助防御', '减轻远距损伤', '自动使用豆',
  '恢复HP', '恢复MP', '治疗混乱', '治疗中毒', '治疗麻痹', '治疗禁咒',
  '恢复状态', '武力上升', '智力上升', '统率力上升', '敏捷上升',
  '运气上升', '等级上升', '兵种上升',
]);

const NATIVE_ITEM_OVERVIEW_TABS = Object.freeze([
  { label: '武器一览', icon: 'item-tab-weapons.png' },
  { label: '道具一览', icon: 'item-tab-items.png' },
]);

const NATIVE_TERRAIN_COLUMN_LABELS = Object.freeze([
  '\u5730\u5f62', '\u541b\u4e3b', '\u6b65\u5175', '\u5f13\u5175',
  '\u9a91\u5175', '\u5f13\u9a91', '\u70ae\u8f66', '\u6b66\u672f',
  '\u8d3c\u5175', '\u7b56\u58eb', '\u98ce\u6c34', '\u9053\u58eb',
  '\u9a91\u7b56', '\u821e\u5a18',
]);

const NATIVE_TERRAIN_ADAPTATION = Object.freeze([
  { limit: 1, text: '--', color: '#000000' },
  { limit: 9, text: '\u00d7', color: '#704080' },
  { limit: 10, text: '\u25b3', color: '#0000a0' },
  { limit: 11, text: '\u25cb', color: '#009000' },
  { limit: 12, text: '\u25ce', color: '#f06000' },
  { limit: 13, text: '\u2605', color: '#f09020' },
]);

function nativeItemRecordBytes(entry) {
  const values = entry.runtimeHex.match(/[0-9a-f]{2}/gi) ?? [];
  return Uint8Array.from(values, (value) => Number.parseInt(value, 16));
}

function nativeItemSlotClass(bytes) {
  const category = bytes[0x11] ?? 0xff;
  return category < 0x0e ? 0 : category < 0x12 ? 1 : category < 0x3f ? 2 : 3;
}

function nativeItemEffectLabel(entry) {
  const bytes = nativeItemRecordBytes(entry);
  const category = bytes[0x11] ?? 0xff;
  // 0x46776A case 4 resolves +0x14 for any equipment slot record and +0x11
  // for all other records, then subtracts 0x12 into the recovered label table.
  const effectByte = nativeItemSlotClass(bytes) < 2
    ? bytes[0x14] ?? category
    : category;
  const effectCategory = (effectByte - 0x12) & 0xff;
  return NATIVE_ITEM_EFFECT_LABELS[effectCategory] ?? '';
}

function nativeItemEffectText(entry, level) {
  const bytes = nativeItemRecordBytes(entry);
  const category = bytes[0x11] ?? 0xff;
  const slotClass = nativeItemSlotClass(bytes);
  // 0x4620FF -> 0x40C674: equipment values grow from +0x15 by +0x17 per
  // equipment level, capped at 0xFF. The original loops level - 1 times.
  if (slotClass < 2) {
    let value = bytes[0x15] ?? 0;
    const growth = bytes[0x17] ?? 0;
    for (let step = 0; step < ((level ?? 0) & 0xff) - 1; step += 1) {
      value = Math.min(0xff, value + growth);
    }
    return `+${value}`;
  }

  // 0x4621BB switches on +0x11 - 0x12 after applying the native record's
  // category transformation. Non-scaling effects use +0x15.
  const effectCategory = (category - 0x12) & 0xff;
  const value = bytes[0x15] ?? 0;
  const dashCategories = new Set([
    0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x0d, 0x0f, 0x10, 0x11,
    0x12, 0x13, 0x14, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x1b, 0x1c,
    0x1d, 0x1e, 0x1f, 0x20, 0x21, 0x26, 0x27, 0x28, 0x2a, 0x2c,
    0x2f, 0x30, 0x31, 0x32, 0x33, 0x39, 0x3a,
  ]);
  const plusCategories = new Set([
    0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0e,
    0x2d, 0x2e, 0x34, 0x35, 0x36, 0x37, 0x38,
  ]);
  if (dashCategories.has(effectCategory)) return '--';
  if (plusCategories.has(effectCategory)) {
    return value === 0xff ? 'ALL' : value === 0 ? '--' : `+${value}`;
  }
  if (effectCategory >= 0x15 && effectCategory <= 0x25 &&
      [0x15, 0x22, 0x23, 0x24, 0x25].includes(effectCategory)) {
    return `+${value}%`;
  }
  if (effectCategory === 0x29 || effectCategory === 0x2b) {
    return `-${value}%`;
  }
  return '';
}

const NATIVE_ITEM_DETAIL_CATEGORY_LABELS = Object.freeze([
  '\u5251', '\u67aa', '\u5f13', '\u68cd', '\u70ae\u8f66', '\u6247',
  '\u5b9d\u5251', '\u94e0\u7532', '\u8863\u670d', '\u8f85\u52a9',
  '\u9053\u5177',
]);

const NATIVE_ITEM_DETAIL_EFFECT_PREFIXES = Object.freeze([
  '\u653b\u51fb\u529b', '\u9632\u5fa1\u529b', '\u7cbe\u795e\u529b',
]);

function nativeItemDescriptionMap(text) {
  const descriptions = new Map();
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (!line) continue;
    const firstComma = line.indexOf(',');
    const lastComma = line.lastIndexOf(',');
    if (firstComma <= 0 || lastComma <= firstComma) continue;
    const id = Number.parseInt(line.slice(0, firstComma), 10);
    if (!Number.isInteger(id)) continue;
    descriptions.set(id, line.slice(firstComma + 1, lastComma));
  }
  return descriptions;
}

function nativeItemCategoryLabel(bytes) {
  const category = bytes[0x11] ?? 0xff;
  // 0x40C63A selects the 11 strings from PTR_DAT_0048BC20.
  const index = category < 0x12
    ? category >> 1
    : category < 0x3f ? 9 : 10;
  return NATIVE_ITEM_DETAIL_CATEGORY_LABELS[index] ?? '';
}

function nativeItemPrimaryEffectKind(bytes) {
  const category = bytes[0x11] ?? 0xff;
  // 0x40681A distinguishes attack, defense and spirit values from the
  // remaining item records.
  if (category < 0x0a || category === 0x18) return 0;
  if (category < 0x0e || category === 0x19) return 2;
  if (category < 0x12 || category === 0x1a) return 1;
  return null;
}

function nativeItemPrimaryEffectValue(bytes, level) {
  let value = bytes[0x15] ?? 0;
  const growth = bytes[0x17] ?? 0;
  for (let step = 0; step < ((level ?? 0) & 0xff) - 1; step += 1) {
    value = Math.min(0xff, value + growth);
  }
  return value;
}

function nativeItemIsSpecial(bytes) {
  return nativeItemSlotClass(bytes) < 2 && ((bytes[0x11] ?? 0xff) & 1) === 1;
}

function nativeItemSpecialEffectText(bytes) {
  const category = bytes[0x11] ?? 0xff;
  if (!nativeItemIsSpecial(bytes) && category < 0x12) return '--';
  const effectByte = nativeItemSlotClass(bytes) < 2
    ? bytes[0x14] ?? category
    : category;
  const effectCategory = (effectByte - 0x12) & 0xff;
  const label = NATIVE_ITEM_EFFECT_LABELS[effectCategory] ?? '';
  const value = nativeItemIsSpecial(bytes)
    ? bytes[0x16] ?? 0
    : bytes[0x15] ?? 0;
  const dashCategories = new Set([
    0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x0d, 0x0f, 0x10, 0x11,
    0x12, 0x13, 0x14, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x1b, 0x1c,
    0x1d, 0x1e, 0x1f, 0x20, 0x21, 0x26, 0x27, 0x28, 0x2a, 0x2c,
    0x2f, 0x30, 0x31, 0x32, 0x33, 0x39, 0x3a,
  ]);
  const plusCategories = new Set([
    0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0e,
    0x2d, 0x2e, 0x34, 0x35, 0x36, 0x37, 0x38,
  ]);
  if (dashCategories.has(effectCategory) || value === 0x00) return label;
  if (plusCategories.has(effectCategory)) {
    return value === 0xff ? `${label} (ALL)` : `${label} +${value}`;
  }
  if ([0x15, 0x22, 0x23, 0x24, 0x25].includes(effectCategory)) {
    return `${label} +${value}%`;
  }
  if (effectCategory === 0x29 || effectCategory === 0x2b) {
    return `${label} -${value}%`;
  }
  return label;
}

function nativeItemEquipGroups(engine, bytes) {
  const category = bytes[0x11] ?? 0xff;
  return Array.from({ length: 13 }, (_, group) => {
    if (category < 0x12) {
      return (engine._cc_engine_story_class_growth_byte(
        group * 3, 9 + category,
      ) ?? 0) !== 0;
    }
    if (category < 0x3f) {
      return (bytes[0x17] ?? 0xff) === 0xff ||
        (bytes[0x17] ?? 0xff) === group;
    }
    return false;
  });
}

function nativeItemDetailEntry(engine, scene, itemId, level) {
  const entry = scene.nativeDialogs.itemCatalog.entries.find(
    (candidate) => candidate.id === itemId,
  );
  if (!entry) return null;
  const bytes = nativeItemRecordBytes(entry);
  const kind = nativeItemPrimaryEffectKind(bytes);
  const effectText = kind === null
    ? nativeItemSpecialEffectText(bytes)
    : `${NATIVE_ITEM_DETAIL_EFFECT_PREFIXES[kind]} +${
      nativeItemPrimaryEffectValue(bytes, level)
    }`;
  return {
    ...entry,
    id: itemId,
    itemId,
    slotClass: nativeItemSlotClass(bytes),
    name: entry.name,
    categoryLabel: nativeItemCategoryLabel(bytes),
    price: (bytes[0x12] ?? 0xff) === 0xff
      ? null
      : (bytes[0x12] ?? 0) * 100,
    iconIndex: bytes[0x13] ?? 0xff,
    effectText,
    additionalEffectText: nativeItemIsSpecial(bytes)
      ? nativeItemSpecialEffectText(bytes)
      : '--',
    description: scene.nativeDialogs.itemDescriptions.get(itemId) ?? '',
    equipGroups: nativeItemEquipGroups(engine, bytes),
  };
}

function nativeItemOverviewRows(engine, catalog, tab, scene) {
  const rowCount = engine._cc_engine_item_overview_row_count();
  const rows = [];
  for (let index = 0; index < rowCount; index += 1) {
    const id = engine._cc_engine_item_overview_row_item(index);
    const entry = catalog.entries.find((candidate) => candidate.id === id);
    if (!entry) continue;
    const bytes = nativeItemRecordBytes(entry);
    const ownerId = engine._cc_engine_item_overview_row_owner(index);
    const level = tab === 0
      ? engine._cc_engine_item_overview_row_level(index)
      : null;
    const category = bytes[0x11] ?? 0xff;
    const slotClass = nativeItemSlotClass(bytes);
    const price = (bytes[0x12] ?? 0xff) * 100;
    const stock = tab === 0
      ? 0
      : engine._cc_engine_story_consumable_stock(id);
    rows.push({
      id,
      name: entry.name,
      level,
      slotClass,
      maxLevel: null,
      attribute: nativeItemCategoryLabel(bytes),
      effectLabel: tab === 0 ? '--' : nativeItemEffectLabel(entry),
      effect: nativeItemEffectText(entry, level),
      iconIndex: bytes[0x13] ?? 0xff,
      price,
      priceDisabled: engine._cc_engine_story_money() < price,
      total: stock,
      equipped: tab === 0,
      salePrice: null,
      special: nativeItemSlotClass(bytes) < 2 && (category & 1) !== 0,
      stock,
      owner: ownerId >= 0
        ? scene.targetPanel.characters.get(ownerId) ??
          encodeNativeGbkText(String(ownerId))
        : null,
      ownerId,
      experience: tab === 0
        ? engine._cc_engine_item_overview_row_experience(index)
        : null,
    });
  }
  return rows;
}

const NATIVE_ROSTER_COLUMN_LABELS = Object.freeze([
  '\u6b66\u5c06\u540d', '\u90e8\u961f\u5c5e\u6027', 'Lv', 'Exp', 'HP', 'MP',
  '\u653b\u51fb', '\u7cbe\u795e', '\u9632\u5fa1', '\u7206\u53d1', '\u58eb\u6c14',
]);

const NATIVE_ROSTER_COLUMN_ALIGNMENTS = Object.freeze([
  0, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1,
]);

const NATIVE_ROSTER_COLUMN_WIDTHS = Object.freeze([
  57, 75, 28, 36, 66, 66, 44, 44, 44, 44, 44,
]);

function nativeItemCellText(type, row) {
  switch (type) {
    case 0: return row.name;
    case 1: return row.level === null || row.slotClass === 2
      ? '--'
      : String(row.level);
    case 2: return row.experience === null || row.slotClass === 2
      ? '--'
      : row.experience === 0xff ? 'MAX' : String(row.experience);
    case 3: return row.attribute;
    case 4: return row.effectLabel;
    case 5: return row.effect;
    case 6: return String(row.price);
    case 7: return String(row.total);
    case 8: return row.equipped ? '○' : '×';
    case 9: return row.salePrice === null ? '---' : String(row.salePrice);
    case 10: return row.special === null ? '--' : row.special ? '有' : '无';
    case 11: return String(row.stock);
    case 12: return row.owner ?? '仓库';
    default: return '';
  }
}

function nativeItemCellColor(type, row, selected) {
  if (selected) return '#ffffff';
  if (type === 6 && row.priceDisabled) return '#909090';
  if (type === 8 && !row.equipped) return '#909090';
  if (type === 9 && row.salePrice === null) return '#909090';
  if (type === 10 && row.special === true) return '#909090';
  if (type === 12 && row.owner === null) return '#909090';
  return '#202020';
}

function nativeItemColumnWidth(type, measure) {
  const sample = NATIVE_ITEM_WIDTH_SAMPLES[type];
  if (sample === undefined) return 0;
  const padding = type === 0 ? 0x17 : type === 2 ? 10 : 12;
  return measure(sample) + padding;
}

function nativeFitItemColumns(types, requested, clientWidth) {
  const requestedTotal = requested.reduce((sum, value) => sum + value, 0);
  if (requestedTotal <= 0) return requested.slice();
  const fitted = requested.map((value) => Math.floor(
    (value * clientWidth + Math.trunc(requestedTotal / 2)) / requestedTotal,
  ));
  const used = fitted.reduce((sum, value) => sum + value, 0);
  fitted[0] += clientWidth - used;
  return fitted;
}

function drawNativeItemTab(context, scene, x, y, width, height, tab, active) {
  context.fillStyle = active ? '#f0f0f0' : '#e3e3e3';
  context.fillRect(x, y, width, height + 2);
  context.fillStyle = '#ffffff';
  context.fillRect(x, y, width, 1);
  context.fillRect(x, y, 1, height);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x + width - 1, y, 1, height);
  if (active) {
    context.fillStyle = '#f0f0f0';
    context.fillRect(x + 1, y + height - 1, width - 2, 2);
  }
  drawGlyphBytes(
    context,
    scene.dialogFont,
    encodeNativeGbkText(tab.label),
    x + 6,
    y + Math.trunc((height - scene.dialogFont.height) / 2),
    '#000000',
    width - 8,
    scene.dialogFont.cellWidth,
    16,
  );
}

function nativeTerrainAdaptation(value) {
  return NATIVE_TERRAIN_ADAPTATION.find((entry) => value < entry.limit)
    ?? NATIVE_TERRAIN_ADAPTATION.at(-1);
}

function nativeTerrainColumnWidth(column, measure) {
  return column === 0
    ? Math.max(measure('\u5b9d\u7269\u5e93') + 5, 0x33) + 0x36
    : measure('\u541b\u4e3b') + 10;
}

function drawNativeTerrainOverviewDialog(context, engine, scene) {
  const template = scene.nativeDialogs.templates.get(335);
  const movement = scene.nativeDialogs.terrainMovement;
  const icons = scene.nativeDialogs.terrainIcons;
  if (!template || !movement || !icons) return false;
  const canvas = context.canvas;
  const originX = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_x();
  const originY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_y();
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  const clientX = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_client_x();
  const clientY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_client_y();
  const clientWidth = engine._cc_engine_native_dialog_client_width();
  const clientHeight = engine._cc_engine_native_dialog_client_height();
  const listX = clientX + 12;
  const listY = clientY + 26;
  const listWidth = 570;
  const listHeight = 324;
  const headerHeight = 16;
  const rowHeight = 49;
  const visibleRows = 6;
  const scroll = engine._cc_engine_terrain_overview_scroll_row();
  const selectedRow = engine._cc_engine_terrain_overview_selected_row();

  context.drawImage(
    scene.nativeDialogs.terrainOverviewWindow,
    originX,
    originY,
    width,
    height,
  );

  context.fillStyle = '#f0f0f0';
  context.fillRect(clientX + 6, clientY + 3, 581, 350);
  context.fillStyle = '#ffffff';
  context.fillRect(clientX + 6, clientY + 3, 581, 1);
  context.fillRect(clientX + 6, clientY + 3, 1, 350);
  context.fillStyle = '#a0a0a0';
  context.fillRect(clientX + 6, clientY + 352, 581, 1);
  context.fillRect(clientX + 586, clientY + 3, 1, 350);

  context.fillStyle = '#ffffff';
  context.fillRect(listX + 1, listY + 1, listWidth - 2, listHeight - 2);
  context.fillStyle = '#a0a0a0';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, listHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY + listHeight - 1, listWidth, 1);
  context.fillRect(listX + listWidth - 1, listY, 1, listHeight);

  const measure = (text) => nativeTextDisplayUnits(
    encodeNativeGbkText(text),
  ) * scene.dialogFont.cellWidth;
  const columnWidths = NATIVE_TERRAIN_COLUMN_LABELS.map(
    (_, column) => nativeTerrainColumnWidth(column, measure),
  );
  const listClientLeft = listX + 2;
  const listClientTop = listY + 2;
  const listClientWidth = listWidth - 21;
  const listClientBottom = listY + listHeight - 2;
  context.fillStyle = '#f0f0f0';
  context.fillRect(
    listClientLeft,
    listClientTop,
    listClientWidth,
    headerHeight,
  );
  let columnX = listClientLeft;
  for (let column = 0; column < columnWidths.length; column += 1) {
    const label = encodeNativeGbkText(NATIVE_TERRAIN_COLUMN_LABELS[column]);
    const labelWidth = nativeTextDisplayUnits(label) * scene.dialogFont.cellWidth;
    const textX = column === 0
      ? columnX + 5
      : columnX + Math.trunc((columnWidths[column] - labelWidth) / 2);
    drawGlyphBytes(
      context,
      scene.dialogFont,
      label,
      textX,
      listClientTop + Math.trunc((headerHeight - scene.dialogFont.height) / 2),
      '#000000',
      Math.max(1, columnWidths[column] - 2),
      scene.dialogFont.cellWidth,
      16,
    );
    context.fillStyle = '#a0a0a0';
    context.fillRect(columnX + columnWidths[column], listClientTop, 1, headerHeight);
    columnX += columnWidths[column];
  }

  const firstRowY = listClientTop + headerHeight;
  context.save();
  context.beginPath();
  context.rect(
    listClientLeft,
    firstRowY,
    listClientWidth,
    Math.max(0, listClientBottom - firstRowY),
  );
  context.clip();
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const rowIndex = scroll + visible;
    if (rowIndex >= 28) break;
    const rowY = firstRowY + visible * rowHeight;
    const selected = rowIndex === selectedRow;
    context.fillStyle = selected ? '#1271aa' : '#ffffff';
    context.fillRect(listClientLeft, rowY, listClientWidth, rowHeight);

    const icon = icons[rowIndex];
    if (icon) context.drawImage(icon, listClientLeft + 1, rowY + 1, 48, 48);
    const rawName = scene.nativeDialogs.terrainNames.get(rowIndex);
    const name = rawName ? new TextDecoder('gbk').decode(rawName) : '';
    const nameBytes = encodeNativeGbkText(name);
    drawGlyphBytes(
      context,
      scene.dialogFont,
      nameBytes,
      listClientLeft + 0x35,
      rowY + Math.trunc((rowHeight - scene.dialogFont.height) / 2),
      selected ? '#ffffff' : '#202020',
      Math.max(1, columnWidths[0] - 0x38),
      scene.dialogFont.cellWidth,
      16,
    );

    let left = listClientLeft + columnWidths[0];
    for (let column = 1; column <= 13; column += 1) {
      const record = movement.find(
        (candidate) => candidate.movementType === column - 1,
      );
      const value = record?.adaptation?.[rowIndex] ?? 0xff;
      const badge = nativeTerrainAdaptation(value);
      const bytes = encodeNativeGbkText(badge.text);
      const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
      drawGlyphBytes(
        context,
        scene.dialogFont,
        bytes,
        left + Math.trunc((columnWidths[column] - textWidth) / 2),
        rowY + Math.trunc((rowHeight - scene.dialogFont.height) / 2),
        selected ? '#ffffff' : badge.color,
        Math.max(1, columnWidths[column] - 2),
        scene.dialogFont.cellWidth,
        16,
      );
      left += columnWidths[column];
    }
  }
  context.restore();

  drawNativeItemScrollbar(
    context,
    listX + listWidth - 17,
    firstRowY,
    listHeight - 2 - headerHeight,
    28,
    visibleRows,
    scroll,
  );
  drawNativeTerrainOkButton(context, engine, scene, clientX, clientY);

  canvas.dataset.nativeDialogX = String(originX);
  canvas.dataset.nativeDialogY = String(originY);
  canvas.dataset.nativeDialogWidth = String(width);
  canvas.dataset.nativeDialogHeight = String(height);
  canvas.dataset.nativeDialogClientX = String(clientX);
  canvas.dataset.nativeDialogClientY = String(clientY);
  canvas.dataset.nativeDialogClientWidth = String(clientWidth);
  canvas.dataset.nativeDialogClientHeight = String(clientHeight);
  canvas.dataset.terrainOverviewRows = '28';
  canvas.dataset.terrainOverviewScroll = String(scroll);
  canvas.dataset.terrainOverviewSelected = String(selectedRow);
  return true;
}

function drawNativeTerrainOkButton(context, engine, scene, clientX, clientY) {
  const x = clientX + 518;
  const y = clientY + 356;
  const width = 66;
  const height = 21;
  const pressed = engine._cc_engine_native_dialog_pressed_control() === 2 &&
    engine._cc_engine_native_dialog_hovered_control() === 2;
  if (!pressed) return;
  context.fillStyle = '#f0f0f0';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#696969';
  context.fillRect(x, y, width - 1, 1);
  context.fillStyle = '#ffffff';
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x + width - 1, y, 1, height);
  const bytes = encodeNativeGbkText('\u786e\u5b9a');
  const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
  drawGlyphBytes(
    context,
    scene.dialogFont,
    bytes,
    x + Math.trunc((width - textWidth) / 2),
    y + Math.trunc((height - scene.dialogFont.height) / 2),
    '#000000',
    width - 8,
    scene.dialogFont.cellWidth,
    16,
  );
  drawNativeDefaultButtonOuterFrame(context, x, y, width, height);
}

function drawNativeItemOverviewDialog(context, engine, scene) {
  const template = scene.nativeDialogs.templates.get(325);
  const catalog = scene.nativeDialogs.itemCatalog;
  if (!template || !catalog) return false;
  const canvas = context.canvas;
  const originX = engine._cc_engine_client_origin_x() + engine._cc_engine_native_dialog_x();
  const originY = engine._cc_engine_client_origin_y() + engine._cc_engine_native_dialog_y();
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  const clientX = engine._cc_engine_client_origin_x() + engine._cc_engine_native_dialog_client_x();
  const clientY = engine._cc_engine_client_origin_y() + engine._cc_engine_native_dialog_client_y();
  const clientWidth = engine._cc_engine_native_dialog_client_width();
  const clientHeight = engine._cc_engine_native_dialog_client_height();
  const tab = engine._cc_engine_item_overview_tab();
  const rows = nativeItemOverviewRows(engine, catalog, tab, scene);
  const types = tab === 0 ? NATIVE_ITEM_COLUMN_TYPES.weapons : NATIVE_ITEM_COLUMN_TYPES.items;
  // 0x4680E7 creates control 1457 for the equipment report and control 1003
  // for the item report. 0x4682D6 toggles their visibility without resizing
  // either child ListView, so the two tabs intentionally have different body
  // widths and retain independent list state.
  const listControlId = tab === 0 ? 1457 : 1003;
  const listRect = template.controls.find(
    (control) => control.id === listControlId,
  )?.nativeRectPixels ?? (tab === 0 ? [3, 23, 461, 260] : [3, 23, 380, 260]);
  const [listOffsetX, listOffsetY, listWidth, listHeight] = listRect;
  const listX = clientX + listOffsetX;
  const listY = clientY + listOffsetY;
  const headerHeight = 16;
  const rowHeight = 16;
  const scroll = engine._cc_engine_item_overview_scroll_row();
  const selectedRow = engine._cc_engine_item_overview_selected_row();

  // Resource 325 supplies the non-client frame, title, face and normal OK
  // button. The list/tab controls are painted by their owner-draw paths below.
  context.drawImage(scene.nativeDialogs.itemOverviewWindow, originX, originY, width, height);

  for (let index = 0; index < NATIVE_ITEM_OVERVIEW_TABS.length; index += 1) {
    drawNativeItemTab(
      context,
      scene,
      clientX + 4 + index * 60,
      clientY + 4,
      60,
      18,
      NATIVE_ITEM_OVERVIEW_TABS[index],
      index === tab,
    );
  }

  // Tab control body and ListView client are white with the original
  // single-pixel 3D bevels.
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY, listWidth, listHeight);
  context.fillStyle = '#a0a0a0';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, listHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY + listHeight - 1, listWidth, 1);
  context.fillRect(listX + listWidth - 1, listY, 1, listHeight);

  const measure = (text) => nativeTextDisplayUnits(encodeNativeGbkText(text)) *
    scene.dialogFont.cellWidth;
  const requested = types.map((type) => nativeItemColumnWidth(type, measure));
  const visibleRows = 15;
  const hasScrollbar = rows.length > visibleRows;
  const columnsWidth = nativeFitItemColumns(
    types,
    requested,
    listWidth - 2 - (hasScrollbar ? 17 : 0),
  );
  const alignments = [0, 1, 1, 2, 2, 1, 1, 1, 2, 1, 2, 1, 2];
  context.fillStyle = '#f0f0f0';
  context.fillRect(listX + 1, listY + 1, listWidth - 2, headerHeight);
  let columnX = listX + 1;
  for (let column = 0; column < types.length; column += 1) {
    const type = types[column];
    const columnWidth = columnsWidth[column];
    const align = alignments[type] ?? 0;
    const label = NATIVE_ITEM_COLUMN_LABELS[type] ?? '';
    const labelBytes = encodeNativeGbkText(label);
    const labelWidth = nativeTextDisplayUnits(labelBytes) * scene.dialogFont.cellWidth;
    const textX = align === 1
      ? columnX + columnWidth - 5 - labelWidth
      : align === 2 ? columnX + Math.trunc((columnWidth - labelWidth) / 2) : columnX + 5;
    drawGlyphBytes(
      context,
      scene.dialogFont,
      labelBytes,
      textX,
      listY + 1 + Math.trunc((headerHeight - scene.dialogFont.height) / 2),
      '#202020',
      Math.max(1, columnWidth - 6),
      scene.dialogFont.cellWidth,
      16,
    );
    context.fillStyle = '#a0a0a0';
    context.fillRect(columnX + columnWidth - 1, listY + 1, 1, headerHeight);
    columnX += columnWidth;
  }

  const firstRowY = listY + 1 + headerHeight;
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const rowIndex = scroll + visible;
    const row = rows[rowIndex];
    if (!row) break;
    const y = firstRowY + visible * rowHeight;
    const selected = rowIndex === selectedRow;
    context.fillStyle = selected ? '#1271aa' : (visible & 1) ? '#f4f4f4' : '#ffffff';
    context.fillRect(listX + 1, y, listWidth - 2 - (hasScrollbar ? 17 : 0), rowHeight);
    let left = listX + 1;
    for (let column = 0; column < types.length; column += 1) {
      const type = types[column];
      const columnWidth = columnsWidth[column];
      let textLeft = left + 5;
      if (type === 0) {
        const icon = scene.nativeDialogs.itemIcons.get(row.iconIndex);
        if (icon) context.drawImage(icon, left + 1, y, 16, 16);
        textLeft = left + 17;
      }
      const text = nativeItemCellText(type, row);
      // Owner names come directly from the native GBK name table and must not
      // be fed back through the Unicode encoder.
      const bytes = text instanceof Uint8Array
        ? text
        : encodeNativeGbkText(text);
      const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
      const align = alignments[type] ?? 0;
      const textX = align === 1
        ? left + columnWidth - 5 - textWidth
        : align === 2 ? left + Math.trunc((columnWidth - textWidth) / 2) : textLeft;
      drawGlyphBytes(
        context,
        scene.dialogFont,
        bytes,
        textX,
        y + Math.trunc((rowHeight - scene.dialogFont.height) / 2),
        nativeItemCellColor(type, row, selected),
        Math.max(1, left + columnWidth - textX - 4),
        scene.dialogFont.cellWidth,
        16,
      );
      left += columnWidth;
    }
  }

  if (hasScrollbar) drawNativeItemScrollbar(
    context,
    listX + listWidth - 17,
    firstRowY,
    listHeight - 2 - headerHeight,
    rows.length,
    visibleRows,
    scroll,
  );

  drawNativeItemOkButton(context, engine, scene, clientX, clientY);
  canvas.dataset.nativeDialogX = String(originX);
  canvas.dataset.nativeDialogY = String(originY);
  canvas.dataset.nativeDialogWidth = String(width);
  canvas.dataset.nativeDialogHeight = String(height);
  canvas.dataset.nativeDialogClientX = String(clientX);
  canvas.dataset.nativeDialogClientY = String(clientY);
  canvas.dataset.nativeDialogClientWidth = String(clientWidth);
  canvas.dataset.nativeDialogClientHeight = String(clientHeight);
  canvas.dataset.itemOverviewTab = String(tab);
  canvas.dataset.itemOverviewRows = String(rows.length);
  canvas.dataset.itemOverviewScroll = String(scroll);
  canvas.dataset.itemOverviewSelected = String(selectedRow);
  canvas.dataset.itemOverviewColumns = types.join(',');
  canvas.dataset.itemOverviewListControl = String(listControlId);
  canvas.dataset.itemOverviewListWidth = String(listWidth);
  canvas.dataset.itemOverviewFirstEffect = rows[0]
    ? nativeItemCellText(5, rows[0])
    : '';
  canvas.dataset.itemOverviewEffects = rows
    .map((row) => nativeItemCellText(5, row))
    .join(',');
  canvas.dataset.itemOverviewFirstPrice = rows[0]
    ? nativeItemCellText(6, rows[0])
    : '';
  canvas.dataset.itemOverviewFirstSpecial = rows[0]
    ? nativeItemCellText(10, rows[0])
    : '';
  canvas.dataset.itemOverviewLevels = rows
    .map((row) => nativeItemCellText(1, row))
    .join(',');
  canvas.dataset.itemOverviewExperiences = rows
    .map((row) => nativeItemCellText(2, row))
    .join(',');
  canvas.dataset.itemOverviewAttributes = rows
    .map((row) => nativeItemCellText(3, row))
    .join(',');
  return true;
}

function drawNativeItemScrollbar(
  context, x, y, height, rowCount, visibleRows, scroll,
) {
  const maximum = Math.max(1, rowCount - visibleRows);
  const thumbHeight = Math.max(18, Math.floor(height * visibleRows / rowCount));
  const thumbY = y + Math.floor((height - thumbHeight) * scroll / maximum);
  context.fillStyle = '#f0f0f0';
  context.fillRect(x, y, 17, height);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x, y, 1, height);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y, 16, 1);
  drawNativeScrollButton(context, x, y, 17, 17, 0);
  drawNativeScrollButton(context, x, y + height - 17, 17, 17, 1);
  context.fillStyle = '#e3e3e3';
  context.fillRect(x + 2, thumbY + 1, 13, thumbHeight - 2);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 2, thumbY + 1, 13, 1);
  context.fillRect(x + 2, thumbY + 1, 1, thumbHeight - 2);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x + 2, thumbY + thumbHeight - 2, 13, 1);
  context.fillRect(x + 14, thumbY + 1, 1, thumbHeight - 2);
}

function drawNativeScrollButton(context, x, y, width, height, direction) {
  context.fillStyle = '#f0f0f0';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x + 1, y, width - 2, 1);
  context.fillRect(x + 1, y + height - 1, width - 2, 1);
  context.fillRect(x, y + 1, 1, height - 2);
  context.fillRect(x + width - 1, y + 1, 1, height - 2);
  context.fillStyle = '#202020';
  const cx = x + 8;
  const cy = y + 8;
  if (direction === 0) {
    for (let row = 0; row < 4; row += 1) context.fillRect(cx - row, cy - 2 + row, row * 2 + 1, 1);
  } else {
    for (let row = 0; row < 4; row += 1) context.fillRect(cx - 3 + row, cy - 2 + row, 7 - row * 2, 1);
  }
}

function drawNativeItemOkButton(context, engine, scene, clientX, clientY) {
  const x = clientX + 401;
  const y = clientY + 290;
  const width = 75;
  const height = 21;
  const pressed = engine._cc_engine_native_dialog_pressed_control() === 2 &&
    engine._cc_engine_native_dialog_hovered_control() === 2;
  if (!pressed) return;
  context.fillStyle = '#f0f0f0';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#696969';
  context.fillRect(x, y, width - 1, 1);
  context.fillStyle = '#ffffff';
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x + width - 1, y, 1, height);
  const bytes = encodeNativeGbkText('确定');
  const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
  drawGlyphBytes(
    context,
    scene.dialogFont,
    bytes,
    x + Math.trunc((width - textWidth) / 2),
    y + Math.trunc((height - scene.dialogFont.height) / 2),
    '#000000',
    width - 8,
    scene.dialogFont.cellWidth,
    16,
  );
  drawNativeDefaultButtonOuterFrame(context, x, y, width, height);
}

const NATIVE_DIALOG_BUTTON_IDS = new Map([
  [107, [1, 2]],
  [337, [2]],
  [338, [2]],
  [339, [1]],
  [340, [6, 7]],
  [348, [2]],
]);

function nativeDialogEngineControlId(resource, templateControlId) {
  // Resource 339's live button is exposed on the normalized OK control id.
  return resource === 339 && templateControlId === 1
    ? 6
    : templateControlId;
}

function drawNativePressedButtonFrame(context, x, y, width, height) {
  const dark = '#696969';
  const shadow = '#a0a0a0';
  const light = '#e3e3e3';
  const white = '#ffffff';
  context.fillStyle = dark;
  context.fillRect(x, y, width - 1, 1);
  context.fillStyle = white;
  context.fillRect(x + width - 1, y, 1, 1);
  context.fillStyle = dark;
  context.fillRect(x, y + 1, 1, 1);
  context.fillStyle = shadow;
  context.fillRect(x + 1, y + 1, width - 3, 1);
  context.fillStyle = light;
  context.fillRect(x + width - 2, y + 1, 1, 1);
  context.fillStyle = white;
  context.fillRect(x + width - 1, y + 1, 1, 1);
  context.fillStyle = dark;
  context.fillRect(x, y + 2, 1, height - 4);
  context.fillStyle = shadow;
  context.fillRect(x + 1, y + 2, 1, height - 4);
  context.fillStyle = light;
  context.fillRect(x + width - 2, y + 2, 1, height - 4);
  context.fillStyle = white;
  context.fillRect(x + width - 1, y + 2, 1, height - 4);
  context.fillStyle = dark;
  context.fillRect(x, y + height - 2, 1, 1);
  context.fillStyle = light;
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillStyle = white;
  context.fillRect(x + width - 1, y + height - 2, 1, 1);
  context.fillRect(x, y + height - 1, width, 1);
}

function drawNativeClassicButtonFace(
  context,
  scene,
  x,
  y,
  width,
  height,
  pressed,
  faceOriginX = x,
  faceOriginY = y,
) {
  fillNativePattern(
    context,
    saveListSurface(scene, 'dialogFace'),
    x,
    y,
    width,
    height,
    x - faceOriginX,
    y - faceOriginY,
  );
  if (pressed) {
    drawNativePressedButtonFrame(context, x, y, width, height);
    return;
  }
  context.fillStyle = '#ffffff';
  context.fillRect(x, y, width - 1, 1);
  context.fillRect(x, y, 1, height - 1);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillRect(x + width - 2, y + 1, 1, height - 2);
  context.fillStyle = '#696969';
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x + width - 1, y, 1, height);
}

function drawNativeDefaultButtonOuterFrame(context, x, y, width, height) {
  context.fillStyle = '#a0a0a0';
  context.fillRect(x + 2, y + height - 3, width - 4, 1);
  context.fillRect(x + width - 3, y + 2, 1, height - 4);
  context.fillStyle = '#696969';
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillRect(x + width - 2, y + 1, 1, height - 2);
  context.fillStyle = '#646464';
  context.fillRect(x, y, width, 1);
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x, y, 1, height);
  context.fillRect(x + width - 1, y, 1, height);
}

function drawNativeDialogPressedControl(context, engine, scene, resource) {
  const hovered = engine._cc_engine_native_dialog_hovered_control();
  const pressed = engine._cc_engine_native_dialog_pressed_control();
  if (hovered < 0 || pressed !== hovered) return;
  const template = scene.nativeDialogs.templates.get(resource);
  if (!template) return;
  const templateControlIds = NATIVE_DIALOG_BUTTON_IDS.get(resource) ?? [];
  const templateControlId = templateControlIds.find(
    (id) => nativeDialogEngineControlId(resource, id) === pressed,
  );
  if (templateControlId === undefined) return;
  const control = template.controls.find((item) => item.id === templateControlId);
  if (!control?.nativeRectPixels || typeof control.text !== 'string') return;
  const x = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_control_x(pressed);
  const y = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_control_y(pressed);
  const width = engine._cc_engine_native_dialog_control_width(pressed);
  const height = engine._cc_engine_native_dialog_control_height(pressed);
  const faceX = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_client_x();
  const faceY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_client_y();
  fillNativePattern(
    context,
    saveListSurface(scene, 'dialogFace'),
    x,
    y,
    width,
    height,
    faceX - x,
    faceY - y,
  );
  drawNativePressedButtonFrame(context, x, y, width, height);
  if (engine._cc_engine_native_dialog_control_default(pressed) === 1) {
    drawNativeDefaultButtonOuterFrame(context, x, y, width, height);
  }
  const label = encodeDialogText(scene, control.text);
  const labelWidth = nativeTextDisplayUnits(label) * scene.dialogFont.cellWidth;
  drawGlyphBytes(
    context,
    scene.dialogFont,
    label,
    x + 1 + Math.trunc((width - 4 - labelWidth) / 2),
    y + 1 + Math.trunc((height - 4 - scene.dialogFont.height) / 2),
    '#000000',
    Math.max(1, width - 8),
    scene.dialogFont.cellWidth,
    16,
  );
}

function makeNativeMenuHoverPatch(normal, hover) {
  const width = hover.naturalWidth;
  const height = 22;
  const x = 6;
  const y = 3;
  const canvas = document.createElement('canvas');
  canvas.width = width - x * 2;
  canvas.height = height;
  const painter = canvas.getContext('2d');
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = width;
  normalCanvas.height = hover.naturalHeight;
  const normalContext = normalCanvas.getContext('2d');
  normalContext.drawImage(normal, 0, 0);
  painter.drawImage(hover, x, y, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  const hovered = painter.getImageData(0, 0, canvas.width, canvas.height);
  const plain = normalContext.getImageData(x, y, canvas.width, canvas.height);
  for (let index = 0; index < hovered.data.length; index += 4) {
    if (hovered.data[index] === plain.data[index] &&
        hovered.data[index + 1] === plain.data[index + 1] &&
        hovered.data[index + 2] === plain.data[index + 2] &&
        hovered.data[index + 3] === plain.data[index + 3]) {
      hovered.data[index + 3] = 0;
    }
  }
  painter.putImageData(hovered, 0, 0);
  return canvas;
}

export function drawNativeApplicationMenu(context, engine, scene, clientX) {
  if (!scene) return;
  const openRoot = engine._cc_engine_top_menu_open_root();
  const hoveredRoot = engine._cc_engine_top_menu_hovered_root();
  const hoveredItem = engine._cc_engine_top_menu_hovered_item();
  const pressedItem = engine._cc_engine_top_menu_pressed_item();

  for (let root = 0; root < engine._cc_engine_top_menu_count(); root += 1) {
    const state = engine._cc_engine_top_menu_root_state(root);
    const x = clientX + engine._cc_engine_top_menu_root_x(root);
    const y = engine._cc_engine_client_origin_y() +
      engine._cc_engine_top_menu_root_y(root);
    const width = engine._cc_engine_top_menu_root_width(root);
    const height = engine._cc_engine_top_menu_root_height(root);
    if (state === 0 && (root === openRoot || root === hoveredRoot)) {
      context.fillStyle = '#f3f3f3';
      context.fillRect(x, y, width, height);
    }
    const label = engine._cc_engine_top_menu_label(root);
    const labelSize = engine._cc_engine_top_menu_label_size(root);
    drawNativeMenuGlyphs(
      context,
      engine,
      scene,
      label,
      labelSize,
      x + 6,
      y + 1,
      state === 1 ? '#a0a0a0' : '#000000',
    );
  }

  if (openRoot < 0) return;
  const popupX = clientX + engine._cc_engine_top_menu_popup_x(openRoot);
  const popupY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_top_menu_popup_y(openRoot);
  const nativePopup = scene.nativeMenu?.popups[openRoot];
  const selectedItem = pressedItem >= 0 ? pressedItem : hoveredItem;
  if (!nativePopup) {
    drawCustomNativeMenuPopup(
      context, engine, scene, openRoot, popupX, popupY, selectedItem,
    );
    return;
  }

  // A native popup menu is the item rectangle plus a three-pixel non-client
  // border. The captured #32768 surface therefore starts three pixels above
  // and to the left of the menu item origin.
  const surfaceX = popupX - 3;
  const surfaceY = popupY - 3;
  context.drawImage(nativePopup.normal, surfaceX, surfaceY);
  if (selectedItem >= 0 &&
      engine._cc_engine_top_menu_item_state(openRoot, selectedItem) === 0) {
    const itemY = popupY + engine._cc_engine_top_menu_item_y(
      openRoot, selectedItem,
    );
    context.drawImage(
      scene.nativeMenu.hoverPatches[openRoot],
      popupX + 3,
      itemY,
    );
  }
}

function drawNativeBorderlessWindowFrame(context, scene, x, y, width, height) {
  context.fillStyle = '#e3e3e3';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, width - 2, height - 2);
  const face = saveListSurface(scene, 'dialogFace');
  fillNativePattern(context, face, x + 2, y + 2, width - 4, height - 4, 0, 0);
  context.fillStyle = '#696969';
  context.fillRect(x + width - 1, y + 1, 1, height - 2);
  context.fillStyle = '#7f7f7f';
  context.fillRect(x + 1, y + height - 1, width - 2, 1);
}

function drawNativeTreasureCatalogFrame(context, scene, x, y, width, height) {
  const image = scene.nativeDialogs.treasureCatalogWindow;
  const captionHeight = 31;
  context.fillStyle = '#000000';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#f3f3f3';
  context.fillRect(x, y, width, captionHeight);
  if (image) {
    const leftWidth = Math.min(210, image.naturalWidth, width);
    context.drawImage(image, 0, 0, leftWidth, captionHeight,
      x, y, leftWidth, captionHeight);
    if (width > 20) {
      context.drawImage(
        image,
        Math.max(0, image.naturalWidth - 20), 0, 20, captionHeight,
        x + width - 20, y, 20, captionHeight,
      );
    }
  }
  const face = saveListSurface(scene, 'dialogFace');
  fillNativePattern(context, face, x + 8, y + 31, width - 16, height - 39, 0, 0);
}

function drawNativeTreasureButton(
  context, engine, scene, x, y, width, height, label = '\u786e\u5b9a',
  faceOriginX = null, faceOriginY = null,
) {
  const pressed = engine._cc_engine_native_dialog_pressed_control() === 2 &&
    engine._cc_engine_native_dialog_hovered_control() === 2;
  context.canvas.dataset.nativeDialogButtonLabel = label;
  if (!pressed && width === 75 && height === 21 &&
      scene.nativeDialogs.itemOverviewWindow) {
    // Resource 325's captured OK control is the shared classic Win32
    // push-button face, including its focused dotted rectangle.
    context.drawImage(
      scene.nativeDialogs.itemOverviewWindow,
      409, 321, 75, 21, x, y, 75, 21,
    );
    return;
  }
  drawNativeClassicButtonFace(
    context, scene, x, y, width, height, pressed,
    faceOriginX ?? x, faceOriginY ?? y,
  );
  const bytes = encodeNativeGbkText(label);
  const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
  const offset = pressed ? 1 : 0;
  drawGlyphBytes(
    context, scene.dialogFont, bytes,
    x + offset + Math.trunc((width - textWidth) / 2),
    y + offset + Math.trunc((height - scene.dialogFont.height) / 2),
    '#000000', width - 8, scene.dialogFont.cellWidth, 16,
  );
  drawNativeDefaultButtonOuterFrame(context, x, y, width, height);
}

function nativeTreasureDiscovered(engine, entry) {
  if (Number.isInteger(entry.discoveryFlagIndex) &&
      typeof engine._cc_engine_story_item_discovered === 'function') {
    return engine._cc_engine_story_item_discovered(entry.discoveryFlagIndex) !== 0;
  }
  return entry.discovered !== false;
}

function nativeTreasureCardText(entry, discovered) {
  const number = String(entry.number).padStart(2, '0');
  if (!discovered) return `No.${number}: \u672a\u77e5`;
  return `No.${number}: ${entry.name}`;
}

function drawNativeTreasureCard(
  context, scene, entry, discovered, x, y, width, height,
) {
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  drawNativeBorderlessWindowFrame(context, scene, x, y, width, height);
  const iconIndex = discovered ? (entry.iconIndex & 0xff) : 0x68;
  const icon = scene.nativeDialogs.itemIcons.get(iconIndex);
  if (icon) context.drawImage(icon, x + 14, y + 15, 27, 30);
  const title = encodeNativeGbkText(nativeTreasureCardText(entry, discovered));
  drawGlyphBytes(
    context, scene.dialogFont, title,
    x + 51, y + 14, discovered ? '#000000' : '#808080',
    width - 55, scene.dialogFont.cellWidth, 12,
  );
  if (discovered && entry.additionalEffectText) {
    drawGlyphBytes(
      context, scene.dialogFont,
      encodeNativeGbkText(entry.additionalEffectText),
      x + 51, y + 41, '#000000', width - 55,
      scene.dialogFont.cellWidth, 12,
    );
  }
  context.restore();
}

function drawTreasureGroupBox(context, scene, x, y, rect, label) {
  const left = x + rect[0];
  const top = y + rect[1];
  const right = left + Math.max(0, rect[2] - 2);
  const bottom = top + Math.max(6, rect[3] - 2);
  context.fillStyle = '#a0a0a0';
  context.fillRect(left, top + 6, 7, 1);
  context.fillRect(left, top + 6, 1, Math.max(0, bottom - top - 5));
  context.fillRect(right, top + 6, 1, Math.max(0, bottom - top - 5));
  context.fillRect(left, bottom, Math.max(0, right - left + 1), 1);
  context.fillStyle = '#ffffff';
  context.fillRect(left, top + rect[3] - 1, rect[2], 1);
  const labelBytes = encodeNativeGbkText(label);
  const labelWidth = nativeTextDisplayUnits(labelBytes) * scene.dialogFont.cellWidth;
  const labelRight = left + 9 + Math.ceil(labelWidth) + 2;
  context.fillRect(left + 1, top + 7, rect[2] - 3, 1);
  context.fillRect(left + 1, top + 7, 1, rect[3] - 9);
  context.fillRect(left + rect[2] - 1, top + 7, 1, rect[3] - 9);
  context.fillStyle = '#a0a0a0';
  context.fillRect(labelRight, top + 6, Math.max(0, right - labelRight + 1), 1);
  drawGlyphBytes(
    context, scene.dialogFont, labelBytes, left + 9, top,
    '#000000', labelWidth + 2, scene.dialogFont.cellWidth, 12,
  );
}

function drawNativeTreasureDetail(context, engine, scene, entry, options = {}) {
  const template = scene.nativeDialogs.templates.get(167);
  if (!template || !entry) return;
  const {
    discovered: discoveredOverride,
    amount = '1',
    experience = null,
    showAmount = true,
    showExperience = true,
  } = options;
  const [windowWidth, windowHeight] =
    template.nativeWindowPixels ?? [308, 224];
  const [clientOriginX, clientOriginY] =
    template.nativeClientOriginPixels ?? [3, 3];
  const [clientWidth, clientHeight] =
    template.nativeClientPixels ?? [302, 218];
  const nativeOriginX = engine._cc_engine_native_item_detail_origin_x();
  const nativeOriginY = engine._cc_engine_native_item_detail_origin_y();
  const originX = engine._cc_engine_client_origin_x() +
    (nativeOriginX >= 0
      ? nativeOriginX
      : Math.trunc((engine._cc_engine_client_width() - windowWidth) / 2));
  const originY = engine._cc_engine_client_origin_y() +
    (nativeOriginY >= 0
      ? nativeOriginY
      : Math.trunc((engine._cc_engine_client_height() - windowHeight) / 2));
  const controls = new Map(template.controls.map((control) => [control.id, control]));
  const dynamicIds = new Set([
    2, 1016, 1023, 1018, 1025, 1455, 1070, 1045, 1452, 1017,
    1472, 1473, 1474, 1475, 1476, 1477, 1478,
    1479, 1480, 1481, 1482, 1483, 1484,
  ]);
  drawNativeBorderlessWindowFrame(
    context, scene, originX, originY, windowWidth, windowHeight,
  );
  context.fillStyle = '#a0a0a0';
  context.fillRect(originX + clientOriginX, originY + clientOriginY,
    clientWidth, 1);
  context.fillRect(originX + clientOriginX, originY + clientOriginY,
    1, clientHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(originX + clientOriginX,
    originY + clientOriginY + clientHeight - 1, clientWidth, 1);
  context.fillRect(originX + clientOriginX + clientWidth - 1,
    originY + clientOriginY, 1, clientHeight);

  for (const control of template.controls) {
    const rect = control.nativeRectPixels;
    if (!rect || ((control.style ?? 0) & 0xf) !== 7) continue;
    drawTreasureGroupBox(
      context, scene, originX, originY, rect,
      typeof control.text === 'string' ? control.text : '',
    );
  }
  for (const control of template.controls) {
    const rect = control.nativeRectPixels;
    if (!rect || dynamicIds.has(control.id) ||
        ((control.style ?? 0) & 0xf) === 7 ||
        typeof control.text !== 'string' || control.text.length === 0) {
      continue;
    }
    drawGlyphBytes(
      context, scene.dialogFont, encodeNativeGbkText(control.text),
      originX + rect[0], originY + rect[1], '#000000',
      rect[2], scene.dialogFont.cellWidth, rect[3],
    );
  }
  const drawValue = (id, text, align = 'left', color = '#000000') => {
    const rect = controls.get(id)?.nativeRectPixels;
    if (!rect) return;
    const bytes = encodeNativeGbkText(String(text ?? ''));
    const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
    const left = align === 'right'
      ? originX + rect[0] + rect[2] - textWidth
      : originX + rect[0];
    drawGlyphBytes(
      context, scene.dialogFont, bytes, left, originY + rect[1], color,
      Math.max(1, rect[2]), scene.dialogFont.cellWidth, rect[3],
    );
  };
  const discovered = discoveredOverride ?? nativeTreasureDiscovered(engine, entry);
  const icon = scene.nativeDialogs.itemIcons.get(
    discovered ? (entry.iconIndex & 0xff) : 0x68,
  );
  const iconRect = controls.get(1045)?.nativeRectPixels;
  if (icon && iconRect) {
    context.drawImage(
      icon, originX + iconRect[0], originY + iconRect[1],
      iconRect[2], iconRect[3],
    );
  }
  drawValue(1016, discovered ? entry.name : '\u672a\u77e5');
  if (showAmount) drawValue(1452, amount, 'right');
  drawValue(1023, entry.categoryLabel);
  drawValue(1018, entry.price === null ? '--' : entry.price, 'right');
  drawValue(1025, discovered ? entry.effectText : '');
  drawValue(1455, discovered ? entry.additionalEffectText : '');
  if (showExperience && experience !== null) {
    const gaugeRect = controls.get(1381)?.nativeRectPixels;
    if (gaugeRect) {
      nativeUnitInfoDrawProgressBar(
        context, scene,
        originX + gaugeRect[0], originY + gaugeRect[1],
        gaugeRect[2], gaugeRect[3], [experience, 100, 100], 5,
        { controlId: 1381, frameBefore: true, frameAfter: false },
      );
    }
  }
  const descriptionRect = controls.get(1070)?.nativeRectPixels ?? [12, 102, 194, 84];
  if (discovered && entry.description) {
    nativeWrappedGlyphLines(
      entry.description, scene.dialogFont.cellWidth, descriptionRect[2] - 2,
    ).slice(0, Math.max(1, Math.floor(descriptionRect[3] / 12))).forEach(
      (line, index) => drawGlyphBytes(
        context, scene.dialogFont, line,
        originX + descriptionRect[0] + 1,
        originY + descriptionRect[1] + index * 12,
        '#000000', descriptionRect[2] - 2, scene.dialogFont.cellWidth, 12,
      ),
    );
  }
  for (let index = 0; index < 13; index += 1) {
    const control = controls.get(1472 + index);
    const rect = control?.nativeRectPixels;
    if (!rect || typeof control.text !== 'string') continue;
    drawGlyphBytes(
      context, scene.dialogFont, encodeNativeGbkText(control.text),
      originX + rect[0], originY + rect[1],
      discovered && entry.equipGroups?.[index] ? '#000000' : '#a0a0a0',
      rect[2], scene.dialogFont.cellWidth, rect[3],
    );
  }
  const confirmControl = controls.get(2);
  const confirm = confirmControl?.nativeRectPixels ?? [228, 192, 68, 20];
  drawNativeTreasureButton(
    context, engine, scene,
    originX + confirm[0], originY + confirm[1], confirm[2], confirm[3],
    typeof confirmControl?.text === 'string' ? confirmControl.text : '\u786e\u8ba4',
    originX + 2, originY + 2,
  );
}

function drawNativeUnitInfoItemDetail(context, engine, scene) {
  const itemId = engine._cc_engine_unit_info_item_detail_item_id();
  const level = engine._cc_engine_unit_info_item_detail_level();
  const experience = engine._cc_engine_unit_info_item_detail_experience();
  const entry = nativeItemDetailEntry(engine, scene, itemId, level);
  if (!entry) return false;
  const showEquipmentProgress = entry.slotClass < 2;
  drawNativeTreasureDetail(context, engine, scene, entry, {
    discovered: true,
    amount: showEquipmentProgress && level !== 0xff ? String(level) : '',
    experience,
    showAmount: showEquipmentProgress && level !== 0xff,
    showExperience: showEquipmentProgress,
  });
  context.canvas.dataset.unitInfoItemDetailOpen = '1';
  context.canvas.dataset.unitInfoItemDetailItemId = String(itemId);
  context.canvas.dataset.unitInfoItemDetailLevel = String(level);
  context.canvas.dataset.unitInfoItemDetailExperience = String(experience);
  context.canvas.dataset.unitInfoItemDetailAmount =
    showEquipmentProgress && level !== 0xff ? String(level) : '--';
  context.canvas.dataset.unitInfoItemDetailExperienceGauge =
    showEquipmentProgress ? '1' : '0';
  return true;
}

function drawNativeItemOverviewItemDetail(context, engine, scene) {
  const itemId = engine._cc_engine_item_overview_item_detail_item_id();
  const level = engine._cc_engine_item_overview_item_detail_level();
  const experience =
    engine._cc_engine_item_overview_item_detail_experience();
  const entry = nativeItemDetailEntry(engine, scene, itemId, level);
  if (!entry) return false;
  const showEquipmentProgress = entry.slotClass < 2;
  drawNativeTreasureDetail(context, engine, scene, entry, {
    discovered: true,
    amount: showEquipmentProgress && level !== 0xff ? String(level) : '',
    experience,
    showAmount: showEquipmentProgress && level !== 0xff,
    showExperience: showEquipmentProgress,
  });
  context.canvas.dataset.itemOverviewItemDetailOpen = '1';
  context.canvas.dataset.itemOverviewItemDetailItemId = String(itemId);
  context.canvas.dataset.itemOverviewItemDetailLevel = String(level);
  context.canvas.dataset.itemOverviewItemDetailExperience =
    String(experience);
  context.canvas.dataset.itemOverviewItemDetailCategory =
    entry.categoryLabel;
  context.canvas.dataset.itemOverviewItemDetailPrice =
    entry.price === null ? '--' : String(entry.price);
  context.canvas.dataset.itemOverviewItemDetailEffect = entry.effectText;
  context.canvas.dataset.itemOverviewItemDetailAdditional =
    entry.additionalEffectText;
  context.canvas.dataset.itemOverviewItemDetailDescription =
    entry.description;
  context.canvas.dataset.itemOverviewItemDetailAmount =
    showEquipmentProgress && level !== 0xff ? String(level) : '--';
  context.canvas.dataset.itemOverviewItemDetailExperienceGauge =
    showEquipmentProgress ? '1' : '0';
  return true;
}

function drawNativeTreasureCatalogDialog(context, engine, scene) {
  const catalog = scene.nativeDialogs.treasureCatalog;
  if (!catalog?.entries?.length) return false;
  const canvas = context.canvas;
  const originX = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_x();
  const originY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_y();
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  const clientX = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_client_x();
  const clientY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_client_y();
  const clientWidth = engine._cc_engine_native_dialog_client_width();
  const clientHeight = engine._cc_engine_native_dialog_client_height();
  const scroll = engine._cc_engine_treasure_catalog_scroll_row();
  const hovered = engine._cc_engine_treasure_catalog_hovered_index();
  const detailIndex = engine._cc_engine_treasure_catalog_detail_index();
  const columns = 3;
  const visibleRows = 6;
  const cardWidth = 170;
  const cardHeight = 66;

  drawNativeTreasureCatalogFrame(context, scene, originX, originY, width, height);
  context.fillStyle = '#f0f0f0';
  context.fillRect(clientX, clientY, clientWidth, clientHeight);
  context.save();
  context.beginPath();
  context.rect(clientX, clientY, clientWidth, clientHeight);
  context.clip();
  for (let row = 0; row < visibleRows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = (scroll + row) * columns + column;
      const entry = catalog.entries[index];
      if (!entry) continue;
      drawNativeTreasureCard(
        context, scene, entry, nativeTreasureDiscovered(engine, entry),
        clientX + column * cardWidth, clientY + row * cardHeight,
        cardWidth, cardHeight,
      );
    }
  }
  context.restore();

  const scrollbarX = clientX + clientWidth - 16;
  const totalRows = Math.ceil(catalog.entries.length / columns);
  drawNativeItemScrollbar(
    context, scrollbarX, clientY, clientHeight,
    totalRows, visibleRows, scroll,
  );
  const found = catalog.entries.filter((entry) =>
    nativeTreasureDiscovered(engine, entry)).length;
  drawGlyphBytes(
    context, scene.dialogFont,
    encodeNativeGbkText(`Find: ${found} / ${catalog.entries.length}`),
    clientX + 6, clientY + 141, '#000000', 240,
    scene.dialogFont.cellWidth, 12,
  );
  drawNativeTreasureButton(
    context, engine, scene, clientX + 202, clientY + 137, 75, 21,
  );

  canvas.dataset.treasureCatalogRows = String(catalog.entries.length);
  canvas.dataset.treasureCatalogScroll = String(scroll);
  canvas.dataset.treasureCatalogHovered = String(hovered);
  canvas.dataset.treasureCatalogDetail = String(detailIndex);
  if (detailIndex >= 0 && catalog.entries[detailIndex]) {
    drawNativeTreasureDetail(
      context, engine, scene, catalog.entries[detailIndex],
    );
  }
  return true;
}

function nativeRosterRow(engine, scene, index) {
  const slot = engine._cc_engine_roster_overview_row_slot(index);
  if (slot < 0) return null;
  const unitId = engine._cc_engine_story_battle_actor_unit(slot);
  const classId = engine._cc_engine_story_battle_actor_class(slot) & 0xff;
  return {
    slot,
    unitId,
    classId,
    name: scene.targetPanel.characters.get(unitId) ??
      encodeNativeGbkText(String(unitId)),
    className: scene.targetPanel.classes.get(classId) ??
      encodeNativeGbkText(String(classId)),
    level: engine._cc_engine_story_battle_actor_level(slot) & 0xff,
    experience: engine._cc_engine_story_battle_actor_experience(slot),
    hp: engine._cc_engine_story_battle_actor_hp(slot) >>> 0,
    maxHp: engine._cc_engine_story_battle_actor_max_hp(slot) >>> 0,
    mp: engine._cc_engine_story_battle_actor_mp(slot) >>> 0,
    maxMp: engine._cc_engine_story_battle_actor_max_mp(slot) >>> 0,
    attack: engine._cc_engine_story_battle_actor_attack(slot) & 0xffff,
    spirit: engine._cc_engine_story_battle_actor_spirit(slot) & 0xffff,
    defense: engine._cc_engine_story_battle_actor_defense(slot) & 0xffff,
    agility: engine._cc_engine_story_battle_actor_agility(slot) & 0xffff,
    luck: engine._cc_engine_story_battle_actor_luck(slot) & 0xffff,
    gaugeTypes: [0x18, 0x1a, 0x19, 0x1b, 0x1c].map(
      (offset) => engine._cc_engine_story_battle_actor_native_byte(slot, offset) & 0xff,
    ),
    actorFlags: engine._cc_engine_roster_overview_row_actor_byte(index, 0x1e),
    attackTier: engine._cc_engine_roster_overview_row_actor_byte(index, 0x18),
    defenseTier: engine._cc_engine_roster_overview_row_actor_byte(index, 0x19),
    spiritTier: engine._cc_engine_roster_overview_row_actor_byte(index, 0x1a),
    agilityTier: engine._cc_engine_roster_overview_row_actor_byte(index, 0x1b),
    luckTier: engine._cc_engine_roster_overview_row_actor_byte(index, 0x1c),
  };
}

function nativeRosterCellBytes(column, row) {
  switch (column) {
    case 0: return row.name;
    case 1: return row.className;
    case 2: return encodeNativeGbkText(String(row.level));
    case 3: return encodeNativeGbkText(
      row.experience < 0 ? 'MAX' : String(row.experience),
    );
    case 4: return encodeNativeGbkText(
      `${String(row.hp).padStart(3, ' ')}/${String(row.maxHp).padStart(3, ' ')}`,
    );
    case 5: return encodeNativeGbkText(
      `${String(row.mp).padStart(3, ' ')}/${String(row.maxMp).padStart(3, ' ')}`,
    );
    case 6: return encodeNativeGbkText(String(row.attack));
    case 7: return encodeNativeGbkText(String(row.spirit));
    case 8: return encodeNativeGbkText(String(row.defense));
    case 9: return encodeNativeGbkText(String(row.agility));
    case 10: return encodeNativeGbkText(String(row.luck));
    default: return new Uint8Array();
  }
}

function nativeRosterCellColor(column, row, selected) {
  if (selected) return '#ffffff';
  const classDisabled = row.unitId < 0xae && row.classId < 0x27 &&
    row.classId % 3 < 2 && row.level >= (row.classId % 3 + 1) * 0x0f;
  if (column === 1 && classDisabled) return '#909090';
  if (column === 4 && (row.actorFlags & 0x10) !== 0) return '#909090';
  if (column === 5 && (row.actorFlags & 0x04) !== 0) return '#909090';
  const tier = column === 6 ? row.attackTier
    : column === 7 ? row.spiritTier
      : column === 8 ? row.defenseTier
        : column === 9 ? row.agilityTier
          : column === 10 ? row.luckTier : undefined;
  if (tier < 0) return '#202020';
  if (tier < 3) return '#909090';
  if (tier > 3) return '#ff0000';
  return '#202020';
}

const NATIVE_UNIT_INFO_TAB_LABELS = Object.freeze([
  '能力', '装备', '策略', '武将列传', '部队特性',
]);
const NATIVE_UNIT_INFO_PAGE_RESOURCES = Object.freeze([178, 179, 200, 205, 284]);
const NATIVE_UNIT_INFO_AFFILIATIONS = Object.freeze([
  '[ 我军 ]', '[ 友军 ]', '[ 敌军 ]', '[ 敌军 ]',
]);
const NATIVE_CLASS_EQUIPMENT_LABELS = Object.freeze([
  '剑', '枪', '弓', '棍', '炮车', '扇', '宝剑', '铠甲', '衣服', '辅助', '道具',
]);
const NATIVE_CLASS_ATTRIBUTE_LABELS = Object.freeze([
  '地下', 'C', 'B', 'A', 'S', '君主', '步兵', '弓兵', '骑兵', '弓骑兵',
  '炮车', '武术家', '贼兵', '策士', '风水士', '道士',
]);

function nativeUnitInfoBytes(value) {
  if (value instanceof Uint8Array) return value;
  return encodeNativeGbkText(String(value ?? ''));
}

function nativeUnitInfoMessage(scene, index) {
  const entries = scene.nativeDialogs.unitInfo?.messages?.entries ?? [];
  return entries.find((entry) => entry.index === index)?.text ?? '';
}

function nativeUnitInfoStatusText(engine, slot) {
  if (slot < 0) return '正常';
  const byte = (offset) =>
    engine._cc_engine_story_battle_actor_native_byte(slot, offset);
  const append = [];
  const stateMask = byte(0x1e);
  if (stateMask & 0x08) append.push('混乱 ');
  if (stateMask & 0x02) append.push('麻痹 ');
  if (stateMask & 0x10) append.push('中毒 ');
  if (stateMask & 0x04) append.push('禁咒 ');
  for (const [offset, label] of [
    [0x18, '攻击力'], [0x1a, '精神力'], [0x19, '防御力'],
    [0x1b, '爆发力'], [0x1c, '士气'],
  ]) {
    const value = byte(offset);
    if (value < 3) append.push(`${label}减少 `);
    else if (value > 3) append.push(`${label}增加 `);
  }
  if ((byte(0x0d) & 0x02) !== 0) append.push(' 行动完毕');
  return append.length ? append.join('') : '正常';
}

function nativeUnitInfoSnapshot(engine, scene) {
  const unitId = engine._cc_engine_unit_info_unit_id();
  const slot = engine._cc_engine_unit_info_actor_slot();
  if (unitId < 0 || unitId >= 0x200 || slot < 0) return null;
  const characterByte = (offset) =>
    engine._cc_engine_story_character_byte(unitId, offset);
  const classId = engine._cc_engine_story_battle_actor_class(slot) & 0xff;
  const equipment = [0, 1, 2].map((index) => {
    const itemId = characterByte(0x2e + index * 3) & 0xff;
    const level = characterByte(0x2f + index * 3) & 0xff;
    const item = scene.nativeDialogs.itemCatalog.entries.find(
      (candidate) => candidate.id === itemId,
    );
    const detail = item ? nativeItemDetailEntry(engine, scene, itemId, level) : null;
    return {
      itemId,
      level,
      experience: characterByte(0x30 + index * 3) & 0xff,
      item,
      name: detail?.name ?? '',
      iconIndex: detail?.iconIndex ?? 0xff,
      effectText: detail?.effectText ?? '',
    };
  });
  const rank = (index) =>
    engine._cc_engine_story_character_attribute_rank(unitId, index);
  const tierLabel = (offset) => NATIVE_CLASS_ATTRIBUTE_LABELS[
    engine._cc_engine_story_class_attribute_rank_byte(classId, offset) & 0xff
  ] ?? '';
  const equipmentType = (armor) => {
    const index = engine._cc_engine_story_class_equipment_index(classId, armor ? 1 : 0);
    return index < 0 ? '--' : NATIVE_CLASS_EQUIPMENT_LABELS[index] ?? '--';
  };
  const strategies = Array.from(
    { length: engine._cc_engine_unit_info_strategy_count(slot) },
    (_, index) => {
      const effectId = engine._cc_engine_unit_info_strategy_effect_id(slot, index);
      const effect = scene.actionMenu?.strategy?.effects.get(effectId);
      return {
        effectId,
        name: effect?.name ?? String(effectId),
        effectText: effect?.effectText ?? '',
        cost: effect?.cost ?? 0xff,
        iconIndex: effect?.iconIndex ?? 0xff,
        supported: effect !== undefined,
      };
    },
  ).filter((row) => row.effectId >= 0);
  return {
    unitId,
    slot,
    classId,
    name: scene.targetPanel.characters.get(unitId) ?? nativeUnitInfoBytes(unitId),
    className: scene.targetPanel.classes.get(classId) ?? nativeUnitInfoBytes(classId),
    portraitIndex: engine._cc_engine_story_portrait_for_unit(unitId),
    level: engine._cc_engine_story_battle_actor_level(slot) & 0xff,
    experience: engine._cc_engine_story_battle_actor_experience(slot),
    hp: engine._cc_engine_story_battle_actor_hp(slot) >>> 0,
    maxHp: engine._cc_engine_story_battle_actor_max_hp(slot) >>> 0,
    mp: engine._cc_engine_story_battle_actor_mp(slot) >>> 0,
    maxMp: engine._cc_engine_story_battle_actor_max_mp(slot) >>> 0,
    attack: engine._cc_engine_story_battle_actor_attack(slot) & 0xffff,
    spirit: engine._cc_engine_story_battle_actor_spirit(slot) & 0xffff,
    defense: engine._cc_engine_story_battle_actor_defense(slot) & 0xffff,
    agility: engine._cc_engine_story_battle_actor_agility(slot) & 0xffff,
    luck: engine._cc_engine_story_battle_actor_luck(slot) & 0xffff,
    gaugeMaximums: [0, 1, 2, 3, 4].map((attribute) =>
      engine._cc_engine_story_class_ability_gauge_max(unitId, classId, attribute)),
    gaugeTypes: [0, 1, 2, 3, 4].map((attribute) =>
      engine._cc_engine_story_class_ability_gauge_type(classId, attribute)),
    baseStats: [rank(0), rank(2), rank(1), rank(3), rank(4)],
    affiliation: engine._cc_engine_story_battle_actor_affiliation(slot) & 0xff,
    statusText: nativeUnitInfoStatusText(engine, slot),
    equipment,
    biography: nativeUnitInfoMessage(
      scene,
      engine._cc_engine_unit_info_biography_message_id(slot),
    ),
    classDescription: nativeUnitInfoMessage(scene, 350 + classId),
    strategies,
    battleSummary: (characterByte(0x2a) & 0xff) === 0
      ? `出阵数 ${String(characterByte(0x27) & 0xff).padStart(2, ' ')}  ` +
        `撤退数 ${String(characterByte(0x29) & 0xff).padStart(2, ' ')}`
      : '',
    classTraits: {
      weaponType: equipmentType(false),
      armorType: equipmentType(true),
      attackRank: tierLabel(0),
      spiritRank: tierLabel(1),
      defenseRank: tierLabel(2),
      agilityRank: tierLabel(3),
      luckRank: tierLabel(4),
      move: engine._cc_engine_story_class_movement(classId) & 0xff,
    },
    attackRange: engine._cc_engine_story_class_attack_range(classId),
  };
}

function nativeUnitInfoStrategyColumnWidths(listWidth) {
  const availableWidth = Math.max(0, listWidth - 4);
  const requested = [75, 26];
  const requestedTotal = requested[0] + requested[1];
  const second = requestedTotal === 0 ? 0 : Math.floor(
    (requested[1] * availableWidth + Math.trunc(requestedTotal / 2)) /
      requestedTotal,
  );
  return [availableWidth - second, second];
}

function drawNativeUnitInfoStrategyPage(context, scene, view, x, y, rect) {
  const listX = x + rect[0];
  const listY = y + rect[1];
  const [listWidth, listHeight] = rect.slice(2);
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY, listWidth, listHeight);
  context.fillStyle = '#a0a0a0';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, listHeight);
  context.fillStyle = '#e3e3e3';
  context.fillRect(listX + 1, listY + listHeight - 2, listWidth - 2, 1);
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY + listHeight - 1, listWidth, 1);
  context.fillRect(listX + listWidth - 1, listY, 1, listHeight);

  const innerLeft = listX + 1;
  const innerTop = listY + 1;
  const innerWidth = listWidth - 2;
  const innerHeight = listHeight - 2;
  const headerHeight = 16;
  const rowHeight = 17;
  const widths = nativeUnitInfoStrategyColumnWidths(listWidth);
  const header = scene.nativeDialogs.unitInfo.strategyHeader;
  if (header) context.drawImage(header, listX, listY);

  const rowsTop = innerTop + headerHeight + 1;
  const visibleRows = Math.max(1, Math.floor((innerHeight - headerHeight) / rowHeight));
  const maximum = Math.max(0, view.strategies.length - visibleRows);
  const scrollState = scene.nativeDialogs.unitInfo.pageScroll;
  const scroll = Math.min(maximum, scrollState.get(200) ?? 0);
  scrollState.set(200, scroll);
  context.canvas.dataset.unitInfoStrategyScroll = String(scroll);
  context.canvas.dataset.unitInfoStrategyVisibleRows = String(visibleRows);
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const rowIndex = scroll + visible;
    const rowY = rowsTop + visible * rowHeight;
    const strategy = view.strategies[rowIndex];
    const costEnabled = strategy && strategy.cost <= view.mp;
    const surface = (rowIndex & 1) === 0 ? 'normalEven' : 'normalOdd';
    fillNativePattern(
      context, saveListSurface(scene, surface), innerLeft, rowY,
      innerWidth, rowHeight, listX - 2, rowY + 22,
    );
    context.fillStyle = '#696969';
    context.fillRect(listX + 1, rowY, 1, rowHeight);
    context.fillStyle = '#ffffff';
    context.fillRect(listX + 2, rowY, 1, rowHeight);
    context.fillStyle = (rowIndex & 1) === 0 ? '#c0c0c0' : 'rgb(160,160,164)';
    context.fillRect(listX + 87, rowY, 1, rowHeight);
    context.fillStyle = '#ffffff';
    context.fillRect(listX + 88, rowY, 1, rowHeight);
    context.fillStyle = (rowIndex & 1) === 0 ? '#c0c0c0' : 'rgb(160,160,164)';
    context.fillRect(listX + 116, rowY, 1, rowHeight);
    context.fillStyle = '#e3e3e3';
    context.fillRect(listX + 117, rowY, 1, rowHeight);
    context.fillStyle = '#ffffff';
    context.fillRect(listX + 118, rowY, 1, rowHeight);
    if (!strategy) continue;
    const icon = scene.actionMenu?.strategy?.icons.get(strategy.iconIndex);
    if (icon) context.drawImage(icon, innerLeft + 2, rowY, 16, 16);
    const rowColor = !costEnabled ? '#909090'
      : (rowIndex & 1) === 0 ? '#202020' : '#000000';
    const name = encodeNativeGbkText(strategy.name);
    const nameX = innerLeft + 18;
    drawGlyphBytes(
      context, scene.dialogFont, name, nameX, rowY + 2,
      rowColor, Math.max(1, innerLeft + widths[0] - 6 - nameX),
      scene.dialogFont.cellWidth, rowHeight,
    );
    const cost = encodeNativeGbkText(String(strategy.cost & 0xff));
    const costWidth = nativeTextDisplayUnits(cost) * scene.dialogFont.cellWidth;
    const secondLeft = innerLeft + widths[0] + 5;
    const secondRight = secondLeft + widths[1] - 5;
    drawGlyphBytes(
      context, scene.dialogFont, cost,
      secondRight + 1 - costWidth, rowY + 2,
      costEnabled ? rowColor : '#800000', widths[1] - 1,
      scene.dialogFont.cellWidth, rowHeight,
    );
  }
  if (maximum > 0) {
    drawNativeItemScrollbar(
      context, listX + listWidth - 17, rowsTop,
      innerHeight - headerHeight, view.strategies.length, visibleRows, scroll,
    );
  }
}

function nativeUnitInfoDrawText(
  context, scene, bytes, x, y, maxWidth, color = '#000000', lineAdvance = 12,
) {
  drawGlyphBytes(
    context, scene.dialogFont, bytes, x, y, color, maxWidth,
    scene.dialogFont.cellWidth, lineAdvance,
  );
}

function nativeUnitInfoControlText(
  context, scene, control, originX, originY, value, color = '#000000',
) {
  const rect = control.nativeRectPixels;
  if (!rect) return;
  const bytes = nativeUnitInfoBytes(value ?? control.text ?? '');
  const width = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
  const groupBox = (Number(control.style ?? 0) & 0x0f) === 7;
  const alignRight = (Number(control.exStyle ?? 0) & 0x1000) !== 0;
  const textX = originX + rect[0] + (groupBox ? 7 : alignRight
    ? Math.max(1, rect[2] - width - 1) : 0);
  const textY = originY + rect[1] + (groupBox ? 4
    : Math.trunc((rect[3] - scene.dialogFont.height) / 2));
  nativeUnitInfoDrawText(
    context, scene, bytes, textX, textY,
    Math.max(1, rect[2] - (textX - originX - rect[0])), color,
  );
}

function nativeUnitInfoDrawWrapped(
  context, scene, bytes, rect, originX, originY,
) {
  if (!rect) return;
  const lines = nativeWrappedGlyphLines(
    bytes, scene.dialogFont.cellWidth, Math.max(8, rect[2] - 2),
  );
  const maximum = Math.max(1, Math.trunc((rect[3] - 2) / 12));
  lines.slice(0, maximum).forEach((line, index) => {
    nativeUnitInfoDrawText(
      context, scene, line, originX + rect[0] + 1,
      originY + rect[1] + 1 + index * 12, rect[2] - 2,
    );
  });
}

function nativeProgressCssColor(value) {
  const color = Number(value) >>> 0;
  return `rgb(${color & 0xff},${(color >>> 8) & 0xff},${(color >>> 16) & 0xff})`;
}

function nativeUnitInfoProgressPattern(scene, offset, width, height) {
  const assets = scene.nativeDialogs.unitInfo;
  const cache = assets.progressPatternCache;
  if (assets.progressPatternPalette !== scene.palette) {
    cache.clear();
    assets.progressPatternPalette = scene.palette;
  }
  const key = `${offset >>> 0}:${width}:${height}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const encoded = assets.progressBrushes.brushes[String(offset >>> 0)];
  if (!encoded || width <= 0 || height <= 0) return null;
  const source = base64Bytes(encoded);
  const sourceWidth = assets.progressBrushes.width;
  const sourceHeight = assets.progressBrushes.height;
  if (source.length !== sourceWidth * sourceHeight) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const patternContext = canvas.getContext('2d');
  const image = patternContext.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    const sourceY = height === 1 ? 0 : Math.min(
      sourceHeight - 1, Math.round(y * sourceHeight / height),
    );
    for (let x = 0; x < width; x += 1) {
      const sourceX = width === 1 ? 0 : Math.min(
        sourceWidth - 1, Math.round(x * sourceWidth / width),
      );
      const [red, green, blue] = nativePaletteRgb(
        scene.palette, source[sourceY * sourceWidth + sourceX],
      );
      const target = (y * width + x) * 4;
      image.data[target] = red;
      image.data[target + 1] = green;
      image.data[target + 2] = blue;
      image.data[target + 3] = 255;
    }
  }
  patternContext.putImageData(image, 0, 0);
  cache.set(key, canvas);
  return canvas;
}

function nativeProgressText(record, mode) {
  const numerator = record[0] >>> 0;
  const current = record[1] >>> 0;
  if (mode === 5 && numerator === 0xff) return 'MAX ';
  if (current === 0) return `${String(numerator).padStart(3, ' ')} `;
  return `${String(numerator).padStart(3, ' ')}/${String(current).padStart(3, ' ')} `;
}

function nativeUnitInfoDrawProgressText(
  context, scene, text, bounds, flags, color, originX, originY, controlId,
) {
  const bytes = nativeUnitInfoBytes(text);
  const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
  const anchor = flags & 2
    ? originX + bounds.right
    : flags & 1
      ? originX + Math.trunc((bounds.left + bounds.right) / 2)
      : originX + bounds.left;
  const textX = anchor + 1 + (controlId === 1381 ? -3 : 0) - textWidth;
  const textY = originY + Math.trunc(
    (bounds.top + bounds.bottom - scene.dialogFont.height) / 2,
  );
  nativeUnitInfoDrawText(
    context, scene, bytes, textX, textY,
    Math.max(1, bounds.right - bounds.left), color,
  );
}

function nativeUnitInfoDrawProgressBar(
  context, scene, x, y, width, height, record, mode, options = {},
) {
  const {
    controlId = -1, partialBar = false, ability = false,
    frameBefore = ability, frameAfter = !ability,
  } = options;
  const config = {
    1: { foreground: 0x80, pattern: -1, text: 0x000000 },
    2: { foreground: 0x140, pattern: -1, text: 0x000000 },
    3: { foreground: 0x40, pattern: -1, text: 0x000000 },
    4: { foreground: 0x140, pattern: -1, text: 0x000000 },
    5: { foreground: 0x140, pattern: -1, text: 0x000000 },
    6: { foreground: 0xc0, pattern: -1, text: 0x000000 },
    7: { foreground: 0xc0, pattern: 0, text: 0x0200ffff },
    8: { foreground: 0xc0, pattern: 0x100, text: 0x02000080 },
    9: { foreground: 0x40, pattern: 0, text: 0x0200ffff },
  }[mode];
  if (!config) return false;
  const bounds = { left: 1, top: 1, right: width - 1, bottom: height - 1 };
  const drawFrame = () => {
    context.fillStyle = '#a0a0a0';
    context.fillRect(x, y, width - 1, 1);
    context.fillRect(x, y + 1, 1, height - 2);
    context.fillStyle = '#ffffff';
    context.fillRect(x, y + height - 1, width, 1);
    context.fillRect(x + width - 1, y, 1, height);
  };
  if (frameBefore) drawFrame();
  fillNativePattern(
    context, saveListSurface(scene, 'dialogFace'), x + bounds.left,
    y + bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top,
    x + bounds.left, y + bounds.top,
  );
  const numerator = record[0] >>> 0;
  const current = record[1] >>> 0;
  const denominator = record[2] >>> 0;
  const backgroundEnd = { ...bounds };
  if (denominator !== 0) {
    backgroundEnd.right = Math.trunc(
      bounds.left + (bounds.right - bounds.left) * current / denominator,
    );
  }
  let previousGaugePattern;
  const drawPattern = (offset, left, top, right, bottom) => {
    const patternWidth = right - left;
    const patternHeight = bottom - top;
    if (offset < 0 || patternWidth <= 0 || patternHeight <= 0) return;
    const image = nativeUnitInfoProgressPattern(
      scene, offset, patternWidth, patternHeight,
    );
    if (!image) return;
    if (ability && previousGaugePattern &&
        previousGaugePattern.offset === 0x100 && offset === 0xc0 &&
        right > previousGaugePattern.right) {
      const luck = controlId === 1386;
      const split = previousGaugePattern.right + (luck ? 1 : 0);
      const trailingExtra = controlId === 1385 ? 3 : luck ? 4 : 2;
      const trailingRight = Math.min(width - 1, right + trailingExtra);
      context.drawImage(
        image, x + left, y + top, split - left, patternHeight,
      );
      context.drawImage(
        previousGaugePattern.image, x + split, y + top,
        trailingRight - split, patternHeight,
      );
    } else {
      context.drawImage(image, x + left, y + top);
      if (ability && right < width - 1) {
        const extended = nativeUnitInfoProgressPattern(
          scene, offset, patternWidth + 1, patternHeight,
        );
        if (extended) context.drawImage(
          extended, patternWidth, 0, 1, patternHeight,
          x + left + patternWidth, y + top, 1, patternHeight,
        );
      }
    }
    previousGaugePattern = { offset, right, image };
  };
  if (config.pattern >= 0) {
    drawPattern(
      config.pattern, bounds.left, bounds.top,
      backgroundEnd.right, bounds.bottom,
    );
  }
  const foreground = { ...bounds };
  if (current === 0) {
    foreground.right = denominator === 0 ? bounds.right : Math.trunc(
      bounds.left + (bounds.right - bounds.left) * numerator / denominator,
    );
  } else {
    foreground.right = Math.trunc(
      backgroundEnd.left + (backgroundEnd.right - backgroundEnd.left) *
        numerator / current,
    );
  }
  let foregroundRight = foreground.right;
  if (controlId === 1380 || controlId === 1381) {
    foregroundRight = Math.min(width - 1, foregroundRight + 2);
  }
  drawPattern(
    config.foreground, foreground.left, foreground.top,
    foregroundRight, foreground.bottom,
  );
  const text = nativeProgressText(record, mode);
  const flags = 0x26;
  const passes = [
    [backgroundEnd.right, bounds.right, 0x000000],
    [foreground.right, backgroundEnd.right, config.text],
    [foreground.left, foreground.right, 0x02ff0000],
  ];
  let excludedMiddleClip;
  let applyExcludedMiddleClip = false;
  for (const [passLeft, passRight, color] of passes) {
    let selected = {
      left: passLeft, top: bounds.top,
      right: passRight, bottom: bounds.bottom,
    };
    if (partialBar) {
      if (selected.left === 1 && selected.right < width - 1) {
        selected.right += 2;
      } else if (selected.right === width - 1 && selected.left > 1) {
        selected.left += 2;
      }
    }
    if (selected.right < selected.left || selected.bottom < selected.top) {
      excludedMiddleClip = {
        left: Math.min(selected.left, selected.right),
        top: Math.min(selected.top, selected.bottom),
        right: Math.max(selected.left, selected.right) + (ability ? 2 : 0),
        bottom: Math.max(selected.top, selected.bottom),
      };
      selected = { ...excludedMiddleClip };
      applyExcludedMiddleClip = false;
    } else {
      applyExcludedMiddleClip = excludedMiddleClip !== undefined;
    }
    context.save();
    context.beginPath();
    context.rect(
      x + selected.left, y + selected.top,
      selected.right - selected.left, selected.bottom - selected.top,
    );
    if (applyExcludedMiddleClip && excludedMiddleClip) {
      const holeLeft = Math.max(selected.left, excludedMiddleClip.left);
      const holeTop = Math.max(selected.top, excludedMiddleClip.top);
      const holeRight = Math.min(selected.right, excludedMiddleClip.right);
      const holeBottom = Math.min(selected.bottom, excludedMiddleClip.bottom);
      if (holeLeft < holeRight && holeTop < holeBottom) {
        context.rect(
          x + holeLeft, y + holeTop,
          holeRight - holeLeft, holeBottom - holeTop,
        );
      }
      context.clip('evenodd');
    } else {
      context.clip();
    }
    nativeUnitInfoDrawProgressText(
      context, scene, text, bounds, flags, nativeProgressCssColor(color),
      x, y, controlId,
    );
    if (applyExcludedMiddleClip) excludedMiddleClip = undefined;
    context.restore();
  }
  if (frameAfter) drawFrame();
  return true;
}

function nativeUnitInfoDrawCharacterGauge(
  context, scene, engine, view, x, y, width, height, id,
) {
  const record = id === 1376
    ? [view.hp, view.maxHp, view.maxHp]
    : id === 1380
      ? [view.mp, view.maxMp, view.maxMp]
      : [view.experience, 100, 100];
  let mode = id === 1376 ? 1 : id === 1380 ? 3 : 5;
  const stateMask = engine._cc_engine_story_battle_actor_native_byte(
    view.slot, 0x1e,
  ) & 0xff;
  if (id === 1376 && (stateMask & 0x10) !== 0) mode = 2;
  if (id === 1380 && (stateMask & 0x04) !== 0) mode = 4;
  nativeUnitInfoDrawProgressBar(
    context, scene, x, y, width, height, record, mode,
    {
      controlId: id,
      partialBar: id === 1380 ? view.mp < view.maxMp :
        id === 1381 ? view.experience < 100 : false,
    },
  );
  if (id === 1376 && view.hp >= view.maxHp) {
    const transform = context.getTransform();
    const pixels = context.getImageData(
      x + width - 4 + transform.e, y + 1 + transform.f, 1, height - 2,
    ).data;
    for (let row = 0; row < height - 2; row += 1) {
      const offset = row * 4;
      context.fillStyle = `rgb(${pixels[offset]},${pixels[offset + 1]},${pixels[offset + 2]})`;
      context.fillRect(x + width - 3, y + 1 + row, 2, 1);
    }
  }
}

function nativeUnitInfoDrawAbilityGauge(
  context, scene, view, x, y, width, height, id,
) {
  const index = [1382, 1383, 1384, 1385, 1386].indexOf(id);
  if (index < 0) return;
  const values = [
    view.attack, view.spirit, view.defense, view.agility, view.luck,
  ];
  let value = values[index];
  let maximum = view.gaugeMaximums[index];
  const type = view.gaugeTypes[index];
  let mode;
  if (type < 3) {
    const old = value;
    value = maximum;
    maximum = old;
    mode = 7;
  } else if (type < 4) {
    maximum = 0;
    mode = 6;
  } else {
    mode = 8;
  }
  nativeUnitInfoDrawProgressBar(
    context, scene, x, y, width, height,
    [value >>> 0, maximum >>> 0, 400], mode,
    { controlId: id, ability: true },
  );
}

function nativeUnitInfoDrawButton(
  context, engine, scene, control, originX, originY, enabled,
) {
  const rect = control.nativeRectPixels;
  if (!rect) return;
  const x = originX + rect[0];
  const y = originY + rect[1];
  const pressed = enabled &&
    engine._cc_engine_native_dialog_hovered_control() === control.id &&
    engine._cc_engine_native_dialog_pressed_control() === control.id;
  if (!pressed) {
    const buttonStrip = scene.nativeDialogs.unitInfo?.buttonStrip;
    const sourceX = control.id === 1027 && !enabled
      ? 0
      : control.id === 1028 && enabled
        ? 60
        : control.id === 2
          ? 165
          : null;
    if (buttonStrip && sourceX !== null) {
      context.drawImage(
        buttonStrip,
        sourceX, 0, rect[2], rect[3], x, y, rect[2], rect[3],
      );
      return;
    }
  }
  fillNativePattern(
    context,
    saveListSurface(scene, 'dialogFace'),
    x,
    y,
    rect[2],
    rect[3],
    x - originX,
    y - originY,
  );
  context.fillStyle = pressed ? '#696969' : '#ffffff';
  context.fillRect(x, y, rect[2] - 1, 1);
  context.fillRect(x, y, 1, rect[3] - 1);
  if (!pressed) {
    context.fillStyle = '#a0a0a0';
    context.fillRect(x + 1, y + rect[3] - 2, rect[2] - 2, 1);
    context.fillRect(x + rect[2] - 2, y + 1, 1, rect[3] - 2);
  }
  context.fillStyle = pressed ? '#ffffff' : '#696969';
  context.fillRect(x, y + rect[3] - 1, rect[2], 1);
  context.fillRect(x + rect[2] - 1, y, 1, rect[3]);
  const bytes = nativeUnitInfoBytes(control.text ?? '');
  const width = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
  nativeUnitInfoDrawText(
    context, scene, bytes,
    x + Math.trunc((rect[2] - width) / 2),
    y + Math.trunc((rect[3] - scene.dialogFont.height) / 2),
    rect[2] - 4, enabled ? '#000000' : '#a0a0a0',
  );
}

function nativeUnitInfoPageValue(resource, controlId, view) {
  if (resource === 178) {
    return ({
      1382: view.gaugeMaximums[0], 1383: view.gaugeMaximums[1],
      1384: view.gaugeMaximums[2], 1385: view.gaugeMaximums[3],
      1386: view.gaugeMaximums[4],
      1008: view.classTraits.move,
    })[controlId];
  }
  if (resource === 179) {
    const equipmentTitle = (index) => {
      const equipment = view.equipment[index];
      const name = equipment.itemId === 0xff ? '\u65e0' : equipment.name || '\u65e0';
      return ['\u6b66\u5668', '\u62a4\u5177', '\u8f85\u52a9'][index] + '\u2236 ' + name;
    };
    if (controlId === 1391) return equipmentTitle(0);
    if (controlId === 1394) return equipmentTitle(1);
    if (controlId === 1397) return equipmentTitle(2);
    if (controlId === 1392) {
      return view.equipment[0].itemId === 0xff ? '' : String(view.equipment[0].level);
    }
    if (controlId === 1395) {
      return view.equipment[1].itemId === 0xff ? '' : String(view.equipment[1].level);
    }
    if (controlId === 1418) return view.equipment[0].itemId === 0xff ? '' : 'Lv';
    if (controlId === 1419) return view.equipment[0].itemId === 0xff ? '' : 'Exp';
    if (controlId === 1420) return view.equipment[1].itemId === 0xff ? '' : 'Lv';
    if (controlId === 1421) return view.equipment[1].itemId === 0xff ? '' : 'Exp';
    if (controlId === 1401) return view.equipment[0].effectText;
    if (controlId === 1400) return view.equipment[1].effectText;
    if (controlId === 1402) return view.equipment[2].effectText;
  }
  if (resource === 205) {
    return ({
      1018: view.baseStats[0], 1377: view.baseStats[1],
      1009: view.baseStats[2], 1378: view.baseStats[3],
      1379: view.baseStats[4], 1446: view.biography,
      1486: view.battleSummary,
    })[controlId];
  }
  if (resource === 284) {
    return ({
      1016: view.className, 1448: view.classTraits.weaponType,
      1447: view.classTraits.armorType, 1140: view.classTraits.attackRank,
      1377: view.classTraits.spiritRank, 1009: view.classTraits.defenseRank,
      1378: view.classTraits.agilityRank, 1379: view.classTraits.luckRank,
      1380: String(view.classTraits.move), 1446: view.classDescription,
    })[controlId];
  }
  return undefined;
}

function drawNativeUnitInfoPage(context, engine, scene, view, x, y) {
  const page = engine._cc_engine_unit_info_page();
  const hoveredItem = engine._cc_engine_unit_info_hovered_item();
  const resource = NATIVE_UNIT_INFO_PAGE_RESOURCES[page];
  const template = scene.nativeDialogs.templates.get(resource);
  const assets = scene.nativeDialogs.unitInfo;
  if (!template || !assets) return;
  context.drawImage(assets.pageBackground, x, y);
  if (resource === 178) {
    for (const group of assets.groupFaces.groups) {
      const image = assets.groups[group.index];
      if (image) context.drawImage(image, x + group.rect[0], y + group.rect[1]);
    }
  }
  if (resource === 205) {
    context.drawImage(assets.additionalGroup, x + 11, y + 6);
    context.drawImage(assets.staticBackgrounds[0], x + 12, y + 79);
  }
  if (resource === 284) {
    context.drawImage(assets.staticBackgrounds[1], x + 12, y + 154);
    if (!scene.partySetup.ready()) void scene.partySetup.ensure();
    const move = template.controls.find((control) => control.id === 1018);
    const range = template.controls.find((control) => control.id === 1449);
    const drawOwnerBorder = (rect) => {
      if (!rect) return;
      context.fillStyle = '#a0a0a0';
      context.fillRect(x + rect[0], y + rect[1], rect[2] - 1, 1);
      context.fillRect(x + rect[0], y + rect[1] + 1, 1, rect[3] - 2);
    };
    const drawCentered = (rect, image) => {
      if (!rect || !image) return;
      context.fillStyle = '#ffffff';
      context.fillRect(x + rect[0] + rect[2] - 1, y + rect[1], 1, rect[3]);
      context.fillRect(x + rect[0], y + rect[1] + rect[3] - 1, rect[2], 1);
      context.save();
      context.beginPath();
      context.rect(x + rect[0], y + rect[1], rect[2], rect[3]);
      context.clip();
      context.drawImage(
        image,
        x + rect[0] + Math.trunc((rect[2] - image.width) / 2),
        y + rect[1] + Math.trunc((rect[3] - image.height) / 2),
      );
      context.restore();
    };
    const moveRect = move?.nativeRectPixels;
    const rangeRect = range?.nativeRectPixels;
    drawOwnerBorder(moveRect);
    drawOwnerBorder(rangeRect);
    drawCentered(moveRect, assets.movementBackground);
    const movementResource = scene.partySetup.ready()
      ? scene.partySetup.unitMovementResource(engine, view.unitId, view.slot)
      : -1;
    context.canvas.dataset.unitInfoMovementResource = String(movementResource);
    drawCentered(
      moveRect,
      scene.partySetup.ready()
        ? scene.partySetup.unitMovementFrame(engine, view.unitId, false, view.slot)
        : null,
    );
    drawCentered(rangeRect, scene.strategyRangeFrame('hit', view.attackRange));
  }
  if (resource === 200) {
    const list = template.controls.find((control) => control.id === 1313);
    const rect = list?.nativeRectPixels;
    if (rect) {
      drawNativeUnitInfoStrategyPage(context, scene, view, x, y, rect);
    }
  }
  if (resource === 179) {
    view.equipment.forEach((equipment, index) => {
      const control = template.controls.find(
        (candidate) => candidate.id === 1410 + index,
      );
      const icon = scene.nativeDialogs.itemIcons.get(equipment.iconIndex);
      const rect = control?.nativeRectPixels;
      if (!rect || !icon) return;
      const frameWidth = rect[2] + 4;
      const frameHeight = rect[3] + 4;
      context.fillStyle = '#a0a0a0';
      context.fillRect(x + rect[0], y + rect[1], frameWidth - 1, 1);
      context.fillRect(x + rect[0], y + rect[1] + 1, 1, frameHeight - 2);
      context.fillStyle = '#ffffff';
      context.fillRect(
        x + rect[0], y + rect[1] + frameHeight - 1, frameWidth, 1,
      );
      context.fillRect(
        x + rect[0] + frameWidth - 1, y + rect[1], 1, frameHeight,
      );
      fillNativePattern(
        context, saveListSurface(scene, 'dialogFace'),
        x + rect[0] + 1, y + rect[1] + 1, 32, 32,
        x + rect[0] + 1, y + rect[1] + 1,
      );
      context.save();
      context.beginPath();
      context.rect(x + rect[0] + 1, y + rect[1] + 1, 32, 32);
      context.clip();
      context.drawImage(icon, x + rect[0] + 1, y + rect[1] + 1, 32, 32);
      context.restore();
    });
  }
  for (const control of template.controls) {
    if (control.id === 1313) continue;
    if (resource === 179 && (control.id === 1422 || control.id === 1423)) {
      const equipment = view.equipment[control.id - 1422];
      const rect = control.nativeRectPixels;
      if (equipment && equipment.itemId !== 0xff && rect) {
        nativeUnitInfoDrawProgressBar(
          context, scene, x + rect[0], y + rect[1], rect[2], rect[3],
          [equipment.experience, 100, 100], 5,
          { controlId: control.id, frameBefore: true, frameAfter: false },
        );
      }
      continue;
    }
    const value = nativeUnitInfoPageValue(resource, control.id, view);
    if (value === undefined && control.id !== 4294967295 && control.id !== 65535 &&
        typeof control.text !== 'string') continue;
    if (resource === 178 && control.id >= 1382 && control.id <= 1386) {
      const rect = control.nativeRectPixels;
      nativeUnitInfoDrawAbilityGauge(
        context, scene, view,
        x + rect[0], y + rect[1], rect[2], rect[3], control.id,
      );
      continue;
    }
    if ((resource === 205 || resource === 284) && control.id === 1446) {
      nativeUnitInfoDrawWrapped(
        context, scene, nativeUnitInfoBytes(value ?? ''),
        control.nativeRectPixels, x, y,
      );
      continue;
    }
    const rect = control.nativeRectPixels;
    if (rect && ((resource === 179 && control.id === 1402) ||
        (resource === 205 && control.id === 1486))) {
      const clientOriginX = engine._cc_engine_native_dialog_client_x() -
        engine._cc_engine_native_dialog_x();
      const clientOriginY = engine._cc_engine_native_dialog_client_y() -
        engine._cc_engine_native_dialog_y();
      fillNativePattern(
        context, saveListSurface(scene, 'dialogFace'),
        x + rect[0], y + rect[1], rect[2], rect[3],
        x - clientOriginX + rect[0], y - clientOriginY + rect[1],
      );
    }
    const itemIndex = resource === 179
      ? [1391, 1394, 1397].indexOf(control.id)
      : -1;
    const itemSelected = rect && itemIndex >= 0 && itemIndex === hoveredItem;
    if (itemSelected) {
      // 0x4775C6 paints the selected item label with COLOR_HIGHLIGHT and
      // COLOR_HIGHLIGHTTEXT. The configured native values are #0078d7/#fff.
      context.fillStyle = '#0078d7';
      context.fillRect(x + rect[0], y + rect[1], rect[2], rect[3]);
    }
    nativeUnitInfoControlText(
      context, scene, control, x, y, value,
      itemSelected ? '#ffffff' : '#000000',
    );
    if (rect && resource === 179 && (control.id === 1444 || control.id === 1445)) {
      context.fillStyle = '#ffffff';
      context.fillRect(x + rect[0], y + rect[1] + 1, rect[2], 1);
    }
  }
}

function drawNativeUnitInfoDialog(context, engine, scene) {
  const template = scene.nativeDialogs.templates.get(166);
  const assets = scene.nativeDialogs.unitInfo;
  const view = nativeUnitInfoSnapshot(engine, scene);
  if (!template || !assets || !view) return false;
  const page = engine._cc_engine_unit_info_page();
  const canvas = context.canvas;
  const originX = engine._cc_engine_client_origin_x() + engine._cc_engine_native_dialog_x();
  const originY = engine._cc_engine_client_origin_y() + engine._cc_engine_native_dialog_y();
  const clientX = engine._cc_engine_client_origin_x() + engine._cc_engine_native_dialog_client_x();
  const clientY = engine._cc_engine_client_origin_y() + engine._cc_engine_native_dialog_client_y();
  const clientWidth = engine._cc_engine_native_dialog_client_width();
  const clientHeight = engine._cc_engine_native_dialog_client_height();
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  drawSmallDialogFrame(
    context, scene, originX, originY, width, height,
    template.title || '武将情报',
    nativeDialogFrameInsets(engine, width, height),
  );
  const activeCaption = scene.nativeDialogs.unitInfoCaptionActive;
  if (engine._cc_engine_focused() === 1 && activeCaption) {
    context.drawImage(activeCaption, originX, originY);
  }
  fillNativePattern(
    context, saveListSurface(scene, 'dialogFace'),
    clientX, clientY, clientWidth, clientHeight, 0, 0,
  );
  for (const group of assets.groupFaces.rootGroups) {
    const image = assets.rootGroups[group.index];
    if (image) context.drawImage(image, clientX + group.rect[0], clientY + group.rect[1]);
  }
  const portraitRect = template.controls.find((control) => control.id === 1076)
    ?.nativeRectPixels ?? [5, 5, 57, 86];
  const face = scene.faces.get(view.portraitIndex);
  if (face) {
    const portrait = scene.portraitCache.get(view.portraitIndex) ??
      portraitCanvas(face, scene.portraitPalette);
    scene.portraitCache.set(view.portraitIndex, portrait);
    context.fillStyle = '#a0a0a0';
    context.fillRect(clientX + portraitRect[0], clientY + portraitRect[1], portraitRect[2] - 1, 1);
    context.fillRect(clientX + portraitRect[0], clientY + portraitRect[1] + 1, 1, portraitRect[3] - 1);
    context.fillStyle = '#ffffff';
    context.fillRect(clientX + portraitRect[0], clientY + portraitRect[1] + portraitRect[3] - 1, portraitRect[2], 1);
    const portraitX = Math.trunc((
      portraitRect[0] - 2 + portraitRect[0] + portraitRect[2] - portrait.width
    ) / 2);
    const portraitY = Math.trunc((
      portraitRect[1] - 2 + portraitRect[1] + portraitRect[3] - portrait.height
    ) / 2);
    context.drawImage(portrait, clientX + portraitX, clientY + portraitY);
  }
  const values = new Map([
    [1002, view.name], [1015, NATIVE_UNIT_INFO_AFFILIATIONS[view.affiliation]],
    [1016, view.className], [1017, String(view.level)],
    [1381, String(view.experience)], [1376, `${view.hp}/${view.maxHp}`],
    [1380, `${view.mp}/${view.maxMp}`], [1443, view.statusText],
  ]);
  if (view.unitId === 0) {
    values.set(1323, '现金');
    values.set(1074, String(engine._cc_engine_story_money() >>> 0));
  }
  for (const control of template.controls) {
    if ([2, 1027, 1028, 1029, 1076].includes(control.id)) continue;
    if (control.id === 1376 || control.id === 1380 || control.id === 1381) continue;
    if (values.has(control.id)) {
      if (control.id === 1443) {
        nativeUnitInfoDrawWrapped(
          context, scene, nativeUnitInfoBytes(values.get(control.id)),
          control.nativeRectPixels, clientX, clientY,
        );
      } else {
        nativeUnitInfoControlText(
          context, scene, control, clientX, clientY, values.get(control.id),
        );
      }
      continue;
    }
    if ([1002, 1015, 1016, 1017, 1381, 1323, 1074].includes(control.id)) continue;
    nativeUnitInfoControlText(context, scene, control, clientX, clientY);
  }
  for (const id of [1376, 1380, 1381]) {
    const rect = template.controls.find((control) => control.id === id)?.nativeRectPixels;
    if (rect) nativeUnitInfoDrawCharacterGauge(
      context, scene, engine, view,
      clientX + rect[0], clientY + rect[1], rect[2], rect[3], id,
    );
  }
  const tab = template.controls.find((control) => control.id === 1029);
  const tabRect = tab?.nativeRectPixels ?? [125, 5, 150, 273];
  const pageX = clientX + tabRect[0] + 2;
  const pageY = clientY + tabRect[1] + 38;
  drawNativeUnitInfoPage(context, engine, scene, view, pageX, pageY);
  const frame = assets.tabFrames[page];
  if (frame) context.drawImage(frame, clientX + tabRect[0], clientY + tabRect[1]);
  for (const id of [1027, 1028, 2]) {
    const control = template.controls.find((candidate) => candidate.id === id);
    if (!control) continue;
    const enabled = id === 1027 ? engine._cc_engine_unit_info_can_previous() !== 0
      : id === 1028 ? engine._cc_engine_unit_info_can_next() !== 0 : true;
    nativeUnitInfoDrawButton(context, engine, scene, control, clientX, clientY, enabled);
  }
  canvas.dataset.unitInfoUnitId = String(view.unitId);
  canvas.dataset.unitInfoRosterRow = String(engine._cc_engine_unit_info_roster_row());
  canvas.dataset.unitInfoPage = String(page);
  canvas.dataset.unitInfoPageResource = String(NATIVE_UNIT_INFO_PAGE_RESOURCES[page]);
  canvas.dataset.unitInfoHoveredItem = String(
    engine._cc_engine_unit_info_hovered_item(),
  );
  canvas.dataset.unitInfoItemDetailOpen = String(
    engine._cc_engine_unit_info_item_detail_open(),
  );
  canvas.dataset.unitInfoStrategyCount = String(view.strategies.length);
  canvas.dataset.unitInfoGaugeMaximums = view.gaugeMaximums.join(',');
  canvas.dataset.unitInfoGaugeTypes = view.gaugeTypes.join(',');
  canvas.dataset.unitInfoAbilityValues = view.gaugeMaximums.join(',');
  canvas.dataset.unitInfoEquipmentEffects =
    view.equipment.map((entry) => entry.effectText).join('|');
  canvas.dataset.unitInfoEquipmentLabels = [1391, 1394, 1397]
    .map((id) => nativeUnitInfoPageValue(179, id, view) ?? '')
    .join('|');
  canvas.dataset.unitInfoEquipmentLevels = [1392, 1395]
    .map((id) => nativeUnitInfoPageValue(179, id, view) ?? '')
    .join('|');
  canvas.dataset.unitInfoClassRankBytes = [2, 4, 3, 5, 6]
    .map((offset) => engine._cc_engine_story_class_growth_byte(view.classId, offset))
    .join(',');
  canvas.dataset.unitInfoClassMove = String(view.classTraits.move);
  canvas.dataset.unitInfoClassRanks = [
    view.classTraits.attackRank,
    view.classTraits.spiritRank,
    view.classTraits.defenseRank,
    view.classTraits.agilityRank,
    view.classTraits.luckRank,
  ].join('|');
  canvas.dataset.unitInfoCanPrevious = String(engine._cc_engine_unit_info_can_previous());
  canvas.dataset.unitInfoCanNext = String(engine._cc_engine_unit_info_can_next());
  return true;
}

function drawNativeRosterOverviewDialog(context, engine, scene) {
  const template = scene.nativeDialogs.templates.get(186);
  if (!template) return false;
  const canvas = context.canvas;
  const originX = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_x();
  const originY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_y();
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  const clientX = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_client_x();
  const clientY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_client_y();
  const clientWidth = engine._cc_engine_native_dialog_client_width();
  const clientHeight = engine._cc_engine_native_dialog_client_height();
  const rowCount = engine._cc_engine_roster_overview_row_count();
  const scroll = engine._cc_engine_roster_overview_scroll_row();
  const selectedRow = engine._cc_engine_roster_overview_selected_row();
  const friendly = engine._cc_engine_roster_overview_friendly() === 1;

  drawSmallDialogFrame(
    context, scene, originX, originY, width, height,
    template.title || '\u90e8\u961f\u60c5\u62a5\u4e00\u89c8',
    nativeDialogFrameInsets(engine, width, height),
  );
  const rosterCaption = engine._cc_engine_focused() === 1
    ? scene.nativeDialogs.rosterCaptionActive
    : scene.nativeDialogs.rosterCaptionInactive;
  if (rosterCaption) context.drawImage(rosterCaption, originX, originY);
  fillNativePattern(
    context,
    saveListSurface(scene, 'dialogFace'),
    clientX, clientY, clientWidth, clientHeight, 0, 0,
  );

  const listX = clientX + 6;
  const listY = clientY + 3;
  const listWidth = 569;
  const listHeight = 230;
  const headerHeight = 16;
  const rowHeight = 14;
  const visibleRows = 15;
  const bodyWidth = listWidth - 21;
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY, listWidth, listHeight);
  context.fillStyle = '#a0a0a0';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, listHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY + listHeight - 1, listWidth, 1);
  context.fillRect(listX + listWidth - 1, listY, 1, listHeight);

  const headerX = listX;
  const headerY = listY + 2;
  context.fillStyle = '#f0f0f0';
  context.fillRect(headerX, headerY, bodyWidth, headerHeight);
  let columnX = headerX;
  for (let column = 0; column < NATIVE_ROSTER_COLUMN_LABELS.length; column += 1) {
    const columnWidth = NATIVE_ROSTER_COLUMN_WIDTHS[column];
    const align = NATIVE_ROSTER_COLUMN_ALIGNMENTS[column];
    const label = encodeNativeGbkText(NATIVE_ROSTER_COLUMN_LABELS[column]);
    const labelWidth = nativeTextDisplayUnits(label) * scene.dialogFont.cellWidth;
    const textX = align === 1 ? columnX + columnWidth - 5 - labelWidth
      : align === 2 ? columnX + Math.trunc((columnWidth - labelWidth) / 2)
        : columnX + 5;
    drawGlyphBytes(
      context, scene.dialogFont, label, textX,
      headerY + Math.trunc((headerHeight - scene.dialogFont.height) / 2),
      '#202020', Math.max(1, columnWidth - 5), scene.dialogFont.cellWidth, 16,
    );
    context.fillStyle = '#a0a0a0';
    context.fillRect(columnX + columnWidth, headerY, 1, headerHeight);
    columnX += columnWidth;
  }

  const firstRowY = headerY + headerHeight;
  context.save();
  context.beginPath();
  context.rect(headerX, firstRowY, bodyWidth, listHeight - 4 - headerHeight);
  context.clip();
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const rowIndex = scroll + visible;
    if (rowIndex >= rowCount) break;
    const row = nativeRosterRow(engine, scene, rowIndex);
    if (!row) break;
    const y = firstRowY + visible * rowHeight;
    const selected = rowIndex === selectedRow;
    context.fillStyle = selected ? '#1271aa'
      : (rowIndex & 1) === 0 ? '#ffffff' : '#e2e2e2';
    context.fillRect(headerX, y, bodyWidth, rowHeight);
    let left = headerX;
    for (let column = 0; column < NATIVE_ROSTER_COLUMN_LABELS.length; column += 1) {
      const columnWidth = NATIVE_ROSTER_COLUMN_WIDTHS[column];
      const bytes = nativeRosterCellBytes(column, row);
      const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
      const align = NATIVE_ROSTER_COLUMN_ALIGNMENTS[column];
      const textX = align === 1 ? left + columnWidth - 5 - textWidth
        : align === 2 ? left + Math.trunc((columnWidth - textWidth) / 2)
          : left + 5;
      drawGlyphBytes(
        context, scene.dialogFont, bytes, textX,
        y + Math.trunc((rowHeight - scene.dialogFont.height) / 2),
        nativeRosterCellColor(column, row, selected),
        Math.max(1, left + columnWidth - textX - 4),
        scene.dialogFont.cellWidth, 16,
      );
      if (!selected) {
        context.fillStyle = column === 0 ? '#c0c0c0' : '#d0d0d0';
        context.fillRect(left + columnWidth, y, 1, rowHeight);
      }
      left += columnWidth;
    }
  }
  context.restore();

  if (rowCount > visibleRows) {
    drawNativeItemScrollbar(
      context, listX + listWidth - 17, firstRowY,
      listHeight - 2 - headerHeight, rowCount, visibleRows, scroll,
    );
  }

  for (const [controlId, checked, label] of [
    [1033, friendly, '\u6211\u519b'],
    [1043, !friendly, '\u654c\u519b'],
  ]) {
    const controlX = engine._cc_engine_client_origin_x() +
      engine._cc_engine_native_dialog_control_x(controlId);
    const controlY = engine._cc_engine_client_origin_y() +
      engine._cc_engine_native_dialog_control_y(controlId);
    const boxX = controlX + 1;
    const boxY = controlY + Math.trunc((14 - 13) / 2);
    if (!drawNativeClassicRadioFace(context, scene, boxX, boxY, checked)) {
      context.beginPath();
      context.arc(boxX + 6.5, boxY + 6.5, 6, 0, Math.PI * 2);
      context.fillStyle = '#ffffff';
      context.fill();
      context.strokeStyle = '#a0a0a0';
      context.lineWidth = 1;
      context.stroke();
      if (checked) {
        context.beginPath();
        context.arc(boxX + 6.5, boxY + 6.5, 2, 0, Math.PI * 2);
        context.fillStyle = '#000000';
        context.fill();
      }
    }
    if (nativeEnvironmentControlPressed(engine, controlId)) {
      drawNativeEnvironmentToggleFace(
        context, boxX, boxY, checked, true, true,
      );
    }
    drawGlyphBytes(
      context, scene.dialogFont, encodeNativeGbkText(label),
      boxX + 17, controlY + Math.trunc((14 - scene.dialogFont.height) / 2),
      '#000000', 40, scene.dialogFont.cellWidth, 16,
    );
  }

  const rosterButtonPressed =
    engine._cc_engine_native_dialog_pressed_control() === 2 &&
    engine._cc_engine_native_dialog_hovered_control() === 2;
  if (rosterButtonPressed || !scene.nativeDialogs.rosterOverviewButton) {
    drawNativeTreasureButton(
      context, engine, scene,
      clientX + 507, clientY + 240, 68, 20,
    );
  } else {
    context.drawImage(
      scene.nativeDialogs.rosterOverviewButton,
      clientX + 507, clientY + 240,
    );
    canvas.dataset.nativeDialogButtonLabel = '\u786e\u5b9a';
  }

  canvas.dataset.nativeDialogX = String(originX);
  canvas.dataset.nativeDialogY = String(originY);
  canvas.dataset.nativeDialogWidth = String(width);
  canvas.dataset.nativeDialogHeight = String(height);
  canvas.dataset.nativeDialogClientX = String(clientX);
  canvas.dataset.nativeDialogClientY = String(clientY);
  canvas.dataset.nativeDialogClientWidth = String(clientWidth);
  canvas.dataset.nativeDialogClientHeight = String(clientHeight);
  canvas.dataset.rosterOverviewRows = String(rowCount);
  canvas.dataset.rosterOverviewScroll = String(scroll);
  canvas.dataset.rosterOverviewSelected = String(selectedRow);
  canvas.dataset.rosterOverviewSortColumn =
    String(engine._cc_engine_roster_overview_sort_column());
  canvas.dataset.rosterOverviewFriendly = friendly ? '1' : '0';
  return true;
}

function drawNativeEditorButton(context, engine, scene, controlId, label) {
  const originX = engine._cc_engine_client_origin_x();
  const originY = engine._cc_engine_client_origin_y();
  const x = originX + engine._cc_engine_native_dialog_control_x(controlId);
  const y = originY + engine._cc_engine_native_dialog_control_y(controlId);
  const width = engine._cc_engine_native_dialog_control_width(controlId);
  const height = engine._cc_engine_native_dialog_control_height(controlId);
  const hovered = engine._cc_engine_native_dialog_hovered_control() === controlId;
  const pressed = hovered &&
    engine._cc_engine_native_dialog_pressed_control() === controlId;
  const enabled = engine._cc_engine_native_dialog_control_state(controlId) !== 0;

  context.fillStyle = enabled ? '#f0f0f0' : '#d8d8d8';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x, y, width, 1);
  context.fillRect(x, y, 1, height);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, width - 2, 1);
  context.fillRect(x + 1, y + 1, 1, height - 2);
  context.fillStyle = '#696969';
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillRect(x + width - 2, y + 1, 1, height - 2);
  context.fillStyle = '#646464';
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x + width - 1, y, 1, height);
  if (pressed) {
    drawNativePressedButtonFrame(context, x, y, width, height);
  }
  if (engine._cc_engine_native_dialog_control_default(controlId) === 1) {
    drawNativeDefaultButtonOuterFrame(context, x, y, width, height);
  }

  const bytes = encodeDialogText(scene, label);
  const textWidth = nativeTextDisplayUnits(bytes) * scene.dialogFont.cellWidth;
  const offset = pressed ? 1 : 0;
  drawGlyphBytes(
    context,
    scene.dialogFont,
    bytes,
    x + offset + Math.trunc((width - textWidth) / 2),
    y + offset + Math.trunc((height - scene.dialogFont.height) / 2),
    enabled ? '#000000' : '#808080',
    width,
    scene.dialogFont.cellWidth,
    scene.dialogFont.height,
  );
}

function drawNativeEditorDialog(context, engine, scene) {
  scene.ensureNativeClassNames().catch((error) => {
    context.canvas.dataset.nativeClassNamesError = String(error);
  });
  const originX = engine._cc_engine_client_origin_x();
  const originY = engine._cc_engine_client_origin_y();
  const x = originX + engine._cc_engine_native_dialog_x();
  const y = originY + engine._cc_engine_native_dialog_y();
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  const clientX = originX + engine._cc_engine_native_dialog_client_x();
  const clientY = originY + engine._cc_engine_native_dialog_client_y();

  drawSmallDialogFrame(
    context, scene, x, y, width, height, '兵种攻击范围编辑器',
    nativeDialogFrameInsets(engine, width, height),
  );

  const listX = clientX + 8;
  const listY = clientY + 8;
  const listWidth = 454;
  const headerHeight = 20;
  const rowHeight = 24;
  const visibleRows = 11;
  const rowCount = engine._cc_engine_editor_row_count();
  const selected = engine._cc_engine_editor_selected_row();
  const hovered = engine._cc_engine_editor_hovered_row();
  const scroll = engine._cc_engine_editor_scroll_row();

  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY, listWidth, headerHeight + visibleRows * rowHeight);
  context.fillStyle = '#d4d0c8';
  context.fillRect(listX, listY, listWidth, headerHeight);
  context.fillStyle = '#808080';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, headerHeight + visibleRows * rowHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(listX + 1, listY + 1, listWidth - 2, 1);
  context.fillRect(listX + 1, listY + 1, 1, headerHeight + visibleRows * rowHeight - 2);
  context.fillStyle = '#696969';
  context.fillRect(listX + 1, listY + headerHeight - 1, listWidth - 1, 1);

  const headerClass = encodeDialogText(scene, '兵种');
  const headerRange = encodeDialogText(scene, '攻击范围');
  drawGlyphBytes(
    context, scene.dialogFont, headerClass, listX + 9, listY + 3,
    '#000000', 120, scene.dialogFont.cellWidth, headerHeight,
  );
  drawGlyphBytes(
    context, scene.dialogFont, headerRange, listX + 164, listY + 3,
    '#000000', 180, scene.dialogFont.cellWidth, headerHeight,
  );

  for (let visibleRow = 0; visibleRow < visibleRows; visibleRow += 1) {
    const row = scroll + visibleRow;
    if (row >= rowCount) break;
    const rowY = listY + headerHeight + visibleRow * rowHeight;
    const active = row === selected;
    const highlighted = active || row === hovered;
    if (highlighted) {
      context.fillStyle = active ? '#000080' : '#e8e8e8';
      context.fillRect(listX + 1, rowY, listWidth - 18, rowHeight);
    }
    context.fillStyle = '#c0c0c0';
    context.fillRect(listX + 1, rowY + rowHeight - 1, listWidth - 18, 1);
    context.fillRect(listX + 148, rowY, 1, rowHeight);

    const classText = scene.nativeClassNames.get(row) ??
      encodeDialogText(scene, String(row).padStart(2, '0'));
    const range = engine._cc_engine_story_class_attack_range(row);
    const rangeText = encodeDialogText(scene, String(range).padStart(2, '0'));
    const color = active ? '#ffffff' : '#000000';
    drawGlyphBytes(
      context, scene.dialogFont, classText, listX + 76, rowY + 4,
      color, 64, scene.dialogFont.cellWidth, rowHeight,
    );
    drawGlyphBytes(
      context, scene.dialogFont, rangeText, listX + 258, rowY + 4,
      color, 64, scene.dialogFont.cellWidth, rowHeight,
    );
  }

  context.fillStyle = '#c0c0c0';
  context.fillRect(listX + listWidth - 17, listY + 1, 16, headerHeight + visibleRows * rowHeight - 2);
  context.fillStyle = '#f0f0f0';
  context.fillRect(listX + listWidth - 16, listY + 2, 14, headerHeight + visibleRows * rowHeight - 4);
  context.fillStyle = '#a0a0a0';
  context.fillRect(listX + listWidth - 15, listY + 3, 12, 18);

  drawNativeEditorButton(context, engine, scene, 4101, '减少');
  drawNativeEditorButton(context, engine, scene, 4102, '增加');
  drawNativeEditorButton(context, engine, scene, 4103, '重置');
  drawNativeEditorButton(context, engine, scene, 2, '确定');

  const hint = encodeDialogText(scene, '点击行选择，左右键调整');
  drawGlyphBytes(
    context, scene.dialogFont, hint, clientX + 146, clientY + 307,
    '#303030', 140, scene.dialogFont.cellWidth, 16,
  );

  const canvas = context.canvas;
  canvas.dataset.nativeDialogX = String(x);
  canvas.dataset.nativeDialogY = String(y);
  canvas.dataset.nativeDialogWidth = String(width);
  canvas.dataset.nativeDialogHeight = String(height);
  canvas.dataset.nativeDialogClientX = String(clientX);
  canvas.dataset.nativeDialogClientY = String(clientY);
  canvas.dataset.nativeDialogClientWidth = String(
    engine._cc_engine_native_dialog_client_width(),
  );
  canvas.dataset.nativeDialogClientHeight = String(
    engine._cc_engine_native_dialog_client_height(),
  );
  canvas.dataset.editorSelectedRow = String(selected);
  canvas.dataset.editorHoveredRow = String(hovered);
  canvas.dataset.editorScrollRow = String(scroll);
  canvas.dataset.editorRowCount = String(rowCount);
  canvas.dataset.editorSelectedClassName = Array.from(
    scene.nativeClassNames.get(selected) ?? [],
    (byte) => byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function drawNativeDialog(context, engine, scene, saveRows = []) {
  const resource = engine._cc_engine_native_dialog_resource();
  const canvas = context.canvas;
  canvas.dataset.nativeDialogResource = String(resource);
  canvas.dataset.nativeDialogHoveredControl = String(
    engine._cc_engine_native_dialog_hovered_control(),
  );
  canvas.dataset.nativeDialogPressedControl = String(
    engine._cc_engine_native_dialog_pressed_control(),
  );
  const hasCloseButton =
    engine._cc_engine_native_dialog_has_close_button() === 1;
  const active = engine._cc_engine_focused() === 1;
  const closePressed = active &&
    engine._cc_engine_native_dialog_close_pressed() === 1;
  canvas.dataset.nativeDialogHasCloseButton = hasCloseButton ? '1' : '0';
  canvas.dataset.nativeDialogClosePressed = closePressed ? '1' : '0';
  if (resource === 40152) {
    drawNativeEditorDialog(context, engine, scene);
    return;
  }
  if (resource === 325) {
    const drawn = drawNativeItemOverviewDialog(context, engine, scene);
    if (drawn &&
        engine._cc_engine_item_overview_item_detail_open() !== 0) {
      drawNativeItemOverviewItemDetail(context, engine, scene);
    }
    return drawn;
  }
  if (resource === 335) {
    drawNativeTerrainOverviewDialog(context, engine, scene);
    return;
  }
  if (resource === 333) {
    drawNativeTreasureCatalogDialog(context, engine, scene);
    return;
  }
  if (resource === 186) {
    drawNativeRosterOverviewDialog(context, engine, scene);
    return;
  }
  if (resource === 166) {
    const drawn = drawNativeUnitInfoDialog(context, engine, scene);
    if (drawn && engine._cc_engine_unit_info_item_detail_open() !== 0) {
      drawNativeUnitInfoItemDetail(context, engine, scene);
    }
    return drawn;
  }
  if ((resource !== 348 && resource !== 107 && resource !== 337 &&
       resource !== 338 && resource !== 339 && resource !== 340) ||
      !scene.nativeDialogs) return;

  let saveConfirmPrompt = null;
  let saveConfirmAction = 0;
  if (resource === 340) {
    const slot = engine._cc_engine_pending_save_slot();
    saveConfirmAction = engine._cc_engine_pending_save_action();
    saveConfirmPrompt = saveConfirmationText(
      scene, saveRows[slot] ?? null, slot, saveConfirmAction,
    );
    const lineWidth = maxNativeLineWidth(
      saveConfirmPrompt, scene.dialogFont.cellWidth,
    );
    // A long save description expands the native resource-340 window instead
    // of clipping the first line. The default 164-pixel message control leaves
    // no additional width for the observed empty-slot layout.
    engine._cc_engine_set_native_dialog_message_width(
      164 + Math.max(0, lineWidth - 110),
    );
  } else {
    engine._cc_engine_set_native_dialog_message_width(164);
  }

  const x = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_x();
  const y = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_y();
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  const clientX = engine._cc_engine_client_origin_x() +
    engine._cc_engine_native_dialog_client_x();
  const clientY = engine._cc_engine_client_origin_y() +
    engine._cc_engine_native_dialog_client_y();
  const clientWidth = engine._cc_engine_native_dialog_client_width();
  const clientHeight = engine._cc_engine_native_dialog_client_height();
  if (resource === 337 || resource === 338 || resource === 339 || resource === 340) {
    if (resource === 337 || resource === 338) {
      const image = resource === 337
        ? scene.nativeDialogs.saveLoad
        : scene.nativeDialogs.saveSave;
      drawNativeSaveDialogFrame(
        context, scene, image, x, y, width, height,
      );
      drawSaveSlotRows(context, engine, scene, x, y, resource, saveRows);
    } else if (resource === 340) {
      const image = scene.nativeDialogs.saveConfirmClient;
      drawNativeAssetDialogShell(
        context, scene, scene.nativeDialogs.saveConfirm,
        x, y, width, height,
      );
      if (clientWidth === 182) {
        context.drawImage(image, clientX, clientY, 182, 86);
        fillNativePattern(
          context,
          saveListSurface(scene, 'dialogFace'),
          clientX + 64,
          clientY,
          clientWidth - 64,
          54,
          64,
          0,
        );
      } else {
        fillNativePattern(
          context,
          saveListSurface(scene, 'dialogFace'),
          clientX,
          clientY,
          clientWidth,
          86,
          0,
          0,
        );
        context.drawImage(image, 8, 0, 48, 54, clientX + 8, clientY, 48, 54);
        const yesX = engine._cc_engine_native_dialog_control_x(6) - clientX;
        const noX = engine._cc_engine_native_dialog_control_x(7) - clientX;
        context.drawImage(image, 10, 54, 75, 21, clientX + yesX, clientY + 54, 75, 21);
        context.drawImage(image, 96, 54, 75, 21, clientX + noX, clientY + 54, 75, 21);
      }
      drawCenteredGlyphLines(
        context,
        scene.dialogFont,
        saveConfirmPrompt,
        clientX + 64,
        clientY + 15,
        '#000000',
        clientWidth - 64,
        scene.dialogFont.cellWidth,
        12,
      );
    } else {
      drawNativeAssetDialogShell(
        context, scene, scene.nativeDialogs.saveNotice,
        x, y, width, height,
      );
      context.drawImage(
        scene.nativeDialogs.saveNoticeClient,
        clientX, clientY, clientWidth, clientHeight,
      );
    }
    drawNativeDialogPressedControl(context, engine, scene, resource);
    canvas.dataset.nativeDialogX = String(x);
    canvas.dataset.nativeDialogY = String(y);
    canvas.dataset.nativeDialogWidth = String(width);
    canvas.dataset.nativeDialogHeight = String(height);
    canvas.dataset.nativeDialogClientX = String(clientX);
    canvas.dataset.nativeDialogClientY = String(clientY);
    canvas.dataset.nativeDialogClientWidth = String(clientWidth);
    canvas.dataset.nativeDialogClientHeight = String(clientHeight);
    canvas.dataset.saveDialogSelectedRow = String(
      engine._cc_engine_save_dialog_selected_row(),
    );
    return;
  }
  const caption = resource === 107
    ? (active
      ? scene.nativeDialogs.environmentActive
      : scene.nativeDialogs.environmentInactive)
    : (active
      ? scene.nativeDialogs.versionInfoCaptionActive
      : scene.nativeDialogs.versionInfoCaptionInactive);
  const client = resource === 107
    ? scene.nativeDialogs.environmentClient
    : scene.nativeDialogs.versionInfoClient;

  context.fillStyle = '#000000';
  context.fillRect(x, y + 31, width, height - 31);
  context.drawImage(
    client,
    clientX,
    clientY,
    clientWidth,
    clientHeight,
  );
  if (closePressed) {
    context.fillStyle = '#f3f3f3';
    context.fillRect(x, y, width, 31);
  }
  context.save();
  if (closePressed) context.globalAlpha = 0.4;
  context.drawImage(caption, 0, 0, width, 31, x, y, width, 31);
  context.restore();
  if (resource === 107) {
    drawEnvironmentDialogControls(context, engine, scene, clientX, clientY);
  }
  drawNativeDialogPressedControl(context, engine, scene, resource);

  canvas.dataset.nativeDialogX = String(x);
  canvas.dataset.nativeDialogY = String(y);
  canvas.dataset.nativeDialogWidth = String(width);
  canvas.dataset.nativeDialogHeight = String(height);
  canvas.dataset.nativeDialogClientX = String(clientX);
  canvas.dataset.nativeDialogClientY = String(clientY);
  canvas.dataset.nativeDialogClientWidth = String(clientWidth);
  canvas.dataset.nativeDialogClientHeight = String(clientHeight);
}

function drawNativeSaveDialogFrame(context, scene, image, x, y, width, height) {
  context.save();
  context.imageSmoothingEnabled = false;
  const closePressed =
    context.canvas.dataset.nativeDialogClosePressed === '1';

  // The hidden dialog template is 372x248, while the live native save window
  // is 362x229 with its client at (3,29). The captured resource therefore has
  // five redundant columns on each side and two hidden template rows above the
  // live caption/client boundary.
  const sourceX = 5;
  const sourceY = 2;
  context.drawImage(
    image,
    sourceX, sourceY, width, height,
    x, y, width, height,
  );
  if (closePressed) {
    context.fillStyle = '#f3f3f3';
    context.fillRect(x + 3, y, width - 6, 29);
    context.globalAlpha = 0.4;
    context.drawImage(
      image,
      sourceX + 3, sourceY, width - 6, 29,
      x + 3, y, width - 6, 29,
    );
    context.globalAlpha = 1;
  }

  // The live native window shortens the 153-pixel template list to 143 pixels
  // and moves the cancel button up by nine client pixels. Preserve the original
  // caption, prompt, frame and list top from the captured resource, then rebuild
  // only the changed lower client area against the native face pattern.
  const listX = x + 9;
  const listY = y + 52;
  const listWidth = 343;
  const listHeight = 143;
  const lowerClientY = listY + listHeight;
  fillNativePattern(
    context,
    saveListSurface(scene, 'dialogFace'),
    x + 3,
    lowerClientY,
    width - 6,
    height - (lowerClientY - y) - 3,
    0,
    lowerClientY - (y + 29),
  );
  context.fillStyle = '#e3e3e3';
  context.fillRect(listX + 1, listY + listHeight - 1, listWidth - 1, 1);
  context.fillStyle = '#000000';
  context.fillRect(x, y + height - 3, width, 3);
  context.drawImage(
    image, 283, 213, 75, 21,
    x + 278, y + 202, 75, 21,
  );
  context.restore();
}

function drawNativeAssetDialogShell(context, scene, image, x, y, width, height) {
  context.save();
  context.imageSmoothingEnabled = false;
  const sourceWidth = image.naturalWidth;
  const frameWidth = 8;
  if (width === sourceWidth) {
    context.drawImage(image, x, y, width, height);
    context.restore();
    return;
  }

  const sourceInteriorWidth = sourceWidth - frameWidth;
  const extensionWidth = width - sourceWidth;
  context.drawImage(
    image,
    0, 0, sourceInteriorWidth, height,
    x, y, sourceInteriorWidth, height,
  );
  context.fillStyle = '#f3f3f3';
  context.fillRect(
    x + sourceInteriorWidth, y, extensionWidth, 31,
  );
  fillNativePattern(
    context,
    saveListSurface(scene, 'dialogFace'),
    x + sourceInteriorWidth,
    y + 31,
    extensionWidth,
    height - 36,
    sourceInteriorWidth - 8,
    0,
  );
  context.fillStyle = '#000000';
  context.fillRect(
    x + sourceInteriorWidth,
    y + height - 5,
    extensionWidth,
    5,
  );
  context.drawImage(
    image,
    sourceInteriorWidth, 0, frameWidth, height,
    x + width - frameWidth, y, frameWidth, height,
  );
  context.restore();
}

function drawSaveSlotRows(context, engine, scene, x, y, resource, rows) {
  const selected = engine._cc_engine_save_dialog_selected_row();
  const hovered = engine._cc_engine_save_dialog_hovered_row();
  const activeRow = hovered >= 0 ? hovered : selected;
  const innerLeft = x + 12;
  const innerTop = y + 54;
  const innerWidth = 338;
  const rowHeight = 14;
  const normalSurface = saveListSurface(scene, 'normalEven');
  const selectedSurface = saveListSurface(
    scene,
    resource === 338 ? 'saveSelected' : 'selected',
  );
  const dialogCellWidth = scene.dialogFont.cellWidth || 6;
  const encodeAscii = (text) => Uint8Array.from(text, (character) => character.charCodeAt(0));
  const drawCell = (bytes, cellLeft, cellRight, align, color, rowY) => {
    const textWidth = nativeTextDisplayUnits(bytes) * dialogCellWidth;
    const anchor = align === 'right'
      ? cellRight
      : align === 'center'
        ? Math.trunc((cellLeft + cellRight) / 2) - 1
        : cellLeft - 1;
    const textX = align === 'right'
      ? anchor - textWidth
      : align === 'center' ? anchor - Math.trunc(textWidth / 2) : anchor;
    context.save();
    context.beginPath();
    context.rect(cellLeft, rowY, cellRight - cellLeft, rowHeight);
    context.clip();
    drawGlyphBytes(
      context,
      scene.dialogFont,
      bytes,
      textX,
      rowY + 1,
      color,
      Math.max(1, cellRight - textX),
      dialogCellWidth,
      rowHeight,
    );
    context.restore();
  };
  for (let slot = 0; slot < 10; slot += 1) {
    const rowY = innerTop + slot * rowHeight;
    fillNativePattern(
      context,
      slot === activeRow ? selectedSurface : normalSurface,
      innerLeft,
      rowY,
      innerWidth,
      rowHeight,
      9,
      25 + slot * rowHeight,
    );
    for (const rule of [52, 94]) {
      context.fillStyle = '#c0c0c0';
      context.fillRect(x + rule, rowY, 1, rowHeight);
      context.fillStyle = '#ffffff';
      context.fillRect(x + rule + 1, rowY, 1, rowHeight);
    }
    const color = slot === activeRow ? '#ffffff' : '#202020';
    const row = rows[slot];
    const column0 = { left: x + 17, right: x + 49 };
    const column1 = { left: x + 59, right: x + 91 };
    const column2 = { left: x + 101, right: x + 325 };
    drawCell(
      encodeAscii(`No.${String(slot + 1).padStart(2, ' ')}`),
      column0.left,
      column0.right,
      'left',
      color,
      rowY,
    );
    drawCell(
      encodeAscii(row?.level > 0 ? `Lv.${String(row.level).padStart(2, ' ')}` : 'Lv.--'),
      column1.left,
      column1.right,
      'center',
      color,
      rowY,
    );
    drawCell(
      saveRowDescriptionBytes(scene, row),
      column2.left,
      column2.right,
      'left',
      color,
      rowY,
    );
  }
}

function nativeEnvironmentControlPressed(engine, controlId) {
  return engine._cc_engine_native_dialog_pressed_control() === controlId &&
    engine._cc_engine_native_dialog_hovered_control() === controlId;
}

function drawNativeClassicRadioFace(context, scene, x, y, selected) {
  const image = scene.nativeDialogs.environmentClient;
  if (!image) return false;
  context.drawImage(
    image, selected ? 104 : 44, 185, 13, 13, x, y, 13, 13,
  );
  return true;
}

function drawNativeEnvironmentToggleFace(
  context,
  x,
  y,
  selected,
  radio,
  pressed,
) {
  if (radio) {
    context.fillStyle = '#f0f0f0';
    context.fillRect(x, y, 12, 12);
    context.fillRect(x + 12, y, 1, 4);
    context.fillRect(x + 12, y + 8, 1, 4);
    context.fillStyle = pressed ? '#f0f0f0' : '#ffffff';
    for (const [row, left, right] of [
      [2, 5, 8], [3, 4, 9], [4, 3, 10], [5, 3, 10],
      [6, 3, 10], [7, 3, 10], [8, 4, 9], [9, 5, 8],
      [2, 11, 11], [3, 11, 11], [8, 11, 11], [9, 11, 11],
      [10, 3, 4], [10, 9, 10], [11, 5, 8],
    ]) {
      context.fillRect(x + left, y + row, right - left + 1, 1);
    }
    for (const [dx, dy, shade] of [
      [5, 0, 160], [6, 0, 160], [7, 0, 160], [8, 0, 160],
      [3, 1, 160], [4, 1, 160], [5, 1, 105], [6, 1, 105],
      [7, 1, 105], [8, 1, 105], [9, 1, 160], [10, 1, 160],
      [2, 2, 160], [3, 2, 105], [4, 2, 105], [9, 2, 105],
      [10, 2, 105], [2, 3, 160], [3, 3, 105], [10, 3, 227],
      [1, 4, 160], [2, 4, 105], [11, 4, 227],
      [1, 5, 160], [2, 5, 105], [11, 5, 227],
      [1, 6, 160], [2, 6, 105], [11, 6, 227],
      [1, 7, 160], [2, 7, 105], [11, 7, 227],
      [2, 8, 160], [3, 8, 105], [10, 8, 227],
      [2, 9, 160], [3, 9, 227], [4, 9, 227], [9, 9, 227],
      [10, 9, 227], [5, 10, 227], [6, 10, 227], [7, 10, 227],
      [8, 10, 227],
    ]) {
      context.fillStyle = shade === 160
        ? '#a0a0a0'
        : shade === 105
          ? '#696969'
          : '#e3e3e3';
      context.fillRect(x + dx, y + dy, 1, 1);
    }
    if (selected) {
      context.fillStyle = '#000000';
      for (const [dx, dy] of [
        [6, 4], [7, 4], [5, 5], [6, 5], [7, 5], [8, 5],
        [5, 6], [6, 6], [7, 6], [8, 6], [6, 7], [7, 7],
      ]) {
        context.fillRect(x + dx, y + dy, 1, 1);
      }
    }
    return;
  }

  context.fillStyle = pressed ? '#f0f0f0' : '#ffffff';
  context.fillRect(x, y, 13, 13);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x, y, 12, 1);
  context.fillRect(x, y, 1, 12);
  context.fillStyle = '#696969';
  context.fillRect(x + 1, y + 1, 10, 1);
  context.fillRect(x + 1, y + 1, 1, 10);
  context.fillStyle = '#e3e3e3';
  context.fillRect(x + 11, y + 1, 1, 10);
  context.fillRect(x + 1, y + 11, 11, 1);
  if (selected) {
    context.fillStyle = '#000000';
    for (const [dx, dy] of [
      [9, 3], [8, 4], [9, 4], [3, 5], [7, 5], [8, 5], [9, 5],
      [3, 6], [4, 6], [6, 6], [7, 6], [8, 6],
      [3, 7], [4, 7], [5, 7], [6, 7], [7, 7],
      [4, 8], [5, 8], [6, 8], [5, 9],
    ]) {
      context.fillRect(x + dx, y + dy, 1, 1);
    }
  }
}

function drawEnvironmentDialogControls(context, engine, scene, clientX, clientY) {
  const checkboxIds = [1036, 1037, 1038, 1005, 1006];
  const radioIds = [1033, 1043, 1035, 1034, 1044, 1040];
  const originX = engine._cc_engine_client_origin_x();
  const originY = engine._cc_engine_client_origin_y();

  for (const controlId of checkboxIds) {
    const x = originX + engine._cc_engine_native_dialog_control_x(controlId);
    const y = originY + engine._cc_engine_native_dialog_control_y(controlId);
    const height = engine._cc_engine_native_dialog_control_height(controlId);
    const faceY = y + Math.trunc((height - 12) / 2);
    if (engine._cc_engine_native_dialog_control_state(controlId) === 0) {
      drawNativeControlPatch(
        context,
        x,
        faceY,
        scene.nativeDialogs.environmentCheckboxDiff,
        false,
      );
    }
    if (nativeEnvironmentControlPressed(engine, controlId)) {
      drawNativeEnvironmentToggleFace(
        context,
        x,
        faceY,
        engine._cc_engine_native_dialog_control_state(controlId) === 1,
        false,
        true,
      );
    }
  }

  for (const controlId of radioIds) {
    const x = originX + engine._cc_engine_native_dialog_control_x(controlId);
    const y = originY + engine._cc_engine_native_dialog_control_y(controlId);
    const selected = engine._cc_engine_native_dialog_control_state(controlId) === 1;
    const baselineSelected = controlId === 1043 || controlId === 1044;
    if (selected !== baselineSelected) {
      drawNativeControlPatch(
        context,
        x,
        y,
        scene.nativeDialogs.environmentRadioDiff,
        selected,
      );
    }
    if (nativeEnvironmentControlPressed(engine, controlId)) {
      drawNativeEnvironmentToggleFace(context, x, y, selected, true, true);
    }
  }

  const pattern = engine._cc_engine_native_dialog_control_state(1488);
  const originalComboX = originX + engine._cc_engine_native_dialog_control_x(1488);
  const originalComboY = originY + engine._cc_engine_native_dialog_control_y(1488);
  const originalComboWidth = engine._cc_engine_native_dialog_control_width(1488);
  const originalComboHeight = engine._cc_engine_native_dialog_control_height(1488);
  if (pattern !== 0) {
    context.fillStyle = '#ffffff';
    context.fillRect(
      originalComboX + 1,
      originalComboY + 1,
      originalComboWidth - 20,
      originalComboHeight - 2,
    );
    drawNativeMenuGlyphs(
      context,
      engine,
      scene,
      engine._cc_engine_environment_dialogue_pattern_label(pattern),
      engine._cc_engine_environment_dialogue_pattern_label_size(pattern),
      originalComboX + 4,
      originalComboY + 3,
      '#000000',
    );
  }

  if (engine._cc_engine_environment_combo_open() !== 1) return;
  const comboX = originalComboX;
  const comboY = originalComboY;
  const comboWidth = originalComboWidth;
  const comboHeight = originalComboHeight;
  const popupY = comboY + comboHeight;
  const popupHeight = 62;
  const hovered = engine._cc_engine_environment_combo_hovered_option();
  context.fillStyle = '#ffffff';
  context.fillRect(comboX, popupY, comboWidth, popupHeight);
  context.fillStyle = '#000000';
  context.fillRect(comboX, popupY, comboWidth, 1);
  context.fillRect(comboX, popupY, 1, popupHeight);
  context.fillRect(comboX, popupY + popupHeight - 1, comboWidth, 1);
  context.fillRect(comboX + comboWidth - 1, popupY, 1, popupHeight);
  for (let option = 0; option < 5; option += 1) {
    const optionY = popupY + 1 + option * 12;
    if (option === hovered) {
      context.fillStyle = '#0078d7';
      context.fillRect(comboX + 1, optionY, comboWidth - 2, 12);
    }
    drawNativeMenuGlyphs(
      context,
      engine,
      scene,
      engine._cc_engine_environment_dialogue_pattern_label(option),
      engine._cc_engine_environment_dialogue_pattern_label_size(option),
      comboX + 4,
      optionY,
      option === hovered ? '#ffffff' : '#000000',
    );
  }
}

function actorFrames(bytes, palette) {
  return Array.from({ length: 20 }, (_, index) => {
    const offset = index * 48 * 64;
    return indexedCanvas(bytes.subarray(offset, offset + 48 * 64), 48, 64, palette, 0);
  });
}

/**
 * Native 0x426C6A expands two PMAPOBJ resources into four twenty-frame
 * direction banks. The second resource supplies facing 0, the first supplies
 * mirrored facing 1, the first supplies facing 2, and the second supplies
 * mirrored facing 3. Keeping this mapping explicit prevents diagonal and
 * left-facing story actors from selecting an unrelated source bank.
 */
export function nativePmapObjectDirectionBank(direction) {
  const facing = direction & 3;
  return {
    secondResource: facing === 0 || facing === 3,
    mirrored: facing === 1 || facing === 3,
  };
}

function unitMovementFrames(bytes, palette) {
  const frameSize = BATTLE_TILE * BATTLE_TILE;
  if (bytes.length !== frameSize * 11) {
    throw new Error(`Unexpected UNIT_MOV length ${bytes.length}`);
  }
  return Array.from({ length: 11 }, (_, index) => {
    const offset = index * frameSize;
    return indexedCanvas(bytes.subarray(offset, offset + frameSize), 48, 48, palette, 0);
  });
}

function checkerHatch(rgb, paletteIndex) {
  const canvas = document.createElement("canvas");
  canvas.width = BATTLE_TILE;
  canvas.height = BATTLE_TILE;
  const context = canvas.getContext("2d");
  const image = context.createImageData(BATTLE_TILE, BATTLE_TILE);
  const indices = new Uint8Array(BATTLE_TILE * BATTLE_TILE);
  const alpha = new Uint8ClampedArray(BATTLE_TILE * BATTLE_TILE);
  for (let y = 0; y < BATTLE_TILE; y += 1) {
    for (let x = 0; x < BATTLE_TILE; x += 1) {
      if (((x + y) & 1) !== 0) continue;
      const offset = (y * BATTLE_TILE + x) * 4;
      const pixel = y * BATTLE_TILE + x;
      image.data[offset] = rgb[0];
      image.data[offset + 1] = rgb[1];
      image.data[offset + 2] = rgb[2];
      image.data[offset + 3] = 255;
      indices[pixel] = paletteIndex;
      alpha[pixel] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return registerNativeIndexedCanvas(
    canvas, indices, BATTLE_TILE, BATTLE_TILE, alpha,
  );
}

function portraitCanvas(face, palette) {
  return indexedCanvas(base64Bytes(face.pixelsBase64), 64, 80, palette, 0);
}

export async function loadNativeScene(engine) {
  const battleData = await loadBytes('battle-data.bin');
  const battleDataPointer = engine._malloc(battleData.length);
  try {
    engine.HEAPU8.set(battleData, battleDataPointer);
    if (engine._cc_engine_story_load_battle_data(battleDataPointer, battleData.length) === 0) {
      throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    }
  } finally {
    engine._free(battleDataPointer);
  }
  const combatData = await loadBytes('combat-data.bin');
  const combatDataPointer = engine._malloc(combatData.length);
  try {
    engine.HEAPU8.set(combatData, combatDataPointer);
    if (engine._cc_engine_story_load_combat_data(
      combatDataPointer,
      combatData.length,
    ) === 0) {
      throw new Error(engine.UTF8ToString(engine._cc_engine_story_error()));
    }
  } finally {
    engine._free(combatDataPointer);
  }
  const effectLearning = await loadBytes('effect-learning.bin');
  const effectLearningPointer = engine._malloc(effectLearning.length);
  try {
    engine.HEAPU8.set(effectLearning, effectLearningPointer);
    if (engine._cc_engine_story_load_effect_learning(
      effectLearningPointer,
      effectLearning.length,
    ) === 0) throw new Error('Unable to load native effect-learning table');
  } finally {
    engine._free(effectLearningPointer);
  }
  engine._cc_engine_story_set_battle_map(20, 20);
  const terrain = await loadBytes('S_00-terrain.bin');
  if (terrain.length < 4) throw new Error('S_00 terrain header is truncated');
  const terrainWidth = terrain[0] | (terrain[1] << 8);
  const terrainHeight = terrain[2] | (terrain[3] << 8);
  if (terrain.length !== 4 + terrainWidth * terrainHeight) {
    throw new Error(`Unexpected S_00 terrain length ${terrain.length}`);
  }
  const terrainPointer = engine._malloc(terrainWidth * terrainHeight);
  try {
    engine.HEAPU8.set(terrain.subarray(4), terrainPointer);
    if (engine._cc_engine_story_load_battle_terrain(
      terrainPointer,
      terrainWidth * terrainHeight,
      terrainWidth,
      terrainHeight,
    ) === 0) throw new Error('Unable to load native S_00 terrain');
  } finally {
    engine._free(terrainPointer);
  }
  const names = [
    "Mmap_0070.bin", "Pmpalet_0070.bin", "Pmap_0030.bin", "Mark.e5",
    "portraits.json",
    "dialog-glyphs.json", "name-glyphs.json", "Pmapobj_0000.bin",
    "Pmapobj_0001.bin", "Pmapobj_0314.bin", "Pmapobj_0315.bin",
    "Pmapobj_0338.bin", "Pmapobj_0339.bin", "Pmapobj_0340.bin",
    "Pmapobj_0341.bin", "map-data/native-windows-system-palette.json",
  ];
  const loaded = await Promise.all(names.map(async (name) => {
    const bytes = await loadBytes(name);
    return name.endsWith(".json") ? JSON.parse(new TextDecoder().decode(bytes)) : bytes;
  }));
  const [mmap, palette, pmap, mark, portraits, dialogGlyphs, nameGlyphs] = loaded;
  const pmapPointer = engine._malloc(pmap.length);
  try {
    engine.HEAPU8.set(pmap, pmapPointer);
    if (engine._cc_engine_story_load_pmap(pmapPointer, pmap.length) === 0) {
      throw new Error('Unable to load native PMAP 30');
    }
  } finally {
    engine._free(pmapPointer);
  }
  const systemPalette = loaded.at(-1);
  const targetPanelData = JSON.parse(
    new TextDecoder().decode(await loadBytes('target-panel-data.json')),
  );
  const terrainNames = new Map(
    JSON.parse(new TextDecoder().decode(await loadBytes('terrain-names.json')))
      .map((row) => [row.terrain, hexBytes(row.rawHex)]),
  );
  // The class-name table is shared by party selection and the range editor,
  // but neither view exists on startup. Keep it lazy with resource 236 and the
  // editor so the menu/story path does not request party-setup assets early.
  let nativeClassNamesByRaw = new Map();
  let nativeClassNamesLoadPromise = null;
  const ensureNativeClassNames = () => {
    if (nativeClassNamesByRaw.size > 0) return Promise.resolve(nativeClassNamesByRaw);
    if (nativeClassNamesLoadPromise) return nativeClassNamesLoadPromise;
    nativeClassNamesLoadPromise = loadJsonAsset('party-setup/class-names.json')
      .then((data) => {
        nativeClassNamesByRaw = new Map(
          data.rows.map((row) => [row.classId, hexBytes(row.rawHex)]),
        );
        return nativeClassNamesByRaw;
      })
      .catch((error) => {
        nativeClassNamesLoadPromise = null;
        throw error;
      });
    return nativeClassNamesLoadPromise;
  };
  // Resource 236 opens only when a story opcode requests party selection.
  // Keep its controls and E5 resources out of startup and battle loading.
  let partySetupTemplate = PARTY_SETUP_DEFAULT_TEMPLATE;
  let partySetupLoaded = false;
  let partySetupLoadPromise = null;
  let partySetupDialogFontData = null;
  let partySetupFont = null;
  let partyRosterBytes = null;
  let partySelectedBytes = null;
  let partySlotBytes = new Map();
  let partyMovementContainer = null;
  let partyCardBytes = new Map();
  let partyClassNamesByRaw = new Map();
  let partyEquipmentById = new Map();
  let partyClassMovementById = new Map();
  let partyProgressBrushesByOffset = new Map();
  let partyProgressBrushWidth = 8;
  let partyProgressBrushHeight = 8;
  const partySetupAssetNames = [
    'party-setup/u-select-roster.bin',
    'party-setup/u-select-selected.bin',
    'party-setup/u-select-000.bin',
    'party-setup/u-select-001.bin',
    'party-setup/u-select-002.bin',
    'runtime-game/Unit_mov.e5',
    ...Array.from({ length: 4 }, (_, row) =>
      Array.from({ length: 7 }, (__, column) =>
        `party-setup/u-select-card-${row}-${column}.bin`)).flat(),
  ];
  const ensurePartySetup = () => {
    if (partySetupLoaded) return Promise.resolve();
    if (partySetupLoadPromise) return partySetupLoadPromise;
    partySetupLoadPromise = Promise.all([
      ensureNativeClassNames(),
      loadJsonAsset('party-setup/template.json'),
      loadJsonAsset('party-setup/equipment-attributes.json'),
      loadJsonAsset('party-setup/class-movement.json'),
      loadJsonAsset('party-setup/dialog-gdi-glyphs.json'),
      loadJsonAsset('party-setup/progress-brushes.json'),
      ...partySetupAssetNames.map((name) => loadBytes(name)),
    ]).then(([
      classNames,
      template,
      partyEquipmentAttributes,
      partyClassMovement,
      dialogFontData,
      partyProgressBrushes,
      ...partySetupAssets
    ]) => {
      partySetupTemplate = template;
      partyRosterBytes = partySetupAssets[0];
      partySelectedBytes = partySetupAssets[1];
      partySlotBytes = new Map(
        partySetupAssets.slice(2, 5).map((bytes, index) => [index, bytes]),
      );
      partyMovementContainer = openE5Container(partySetupAssets[5]);
      partyCardBytes = new Map(
        partySetupAssets.slice(6).map((bytes, index) => [index, bytes]),
      );
      partyClassNamesByRaw = classNames;
      partyEquipmentById = new Map(
        partyEquipmentAttributes.map((row) => [row.id, row]),
      );
      partyClassMovementById = new Map(
        partyClassMovement.map((row) => [row.id, row.baseMove]),
      );
      partyProgressBrushesByOffset = new Map(
        Object.entries(partyProgressBrushes.brushes).map(
          ([offset, encoded]) => [Number(offset), base64Bytes(encoded)],
        ),
      );
      partyProgressBrushWidth = partyProgressBrushes.width;
      partyProgressBrushHeight = partyProgressBrushes.height;
      partySetupDialogFontData = dialogFontData;
      partySetupFont = makeGlyphFont(dialogFontData);
      partySetupLoaded = true;
    }).catch((error) => {
      partySetupLoadPromise = null;
      throw error;
    });
    return partySetupLoadPromise;
  };
  const [
    phaseGlyph48,
    phaseGlyph64,
    titleGlyph,
    conditionGlyph32,
    conditionGlyph48,
    conditionGlyph64,
    openingGlyph48,
    battleMapNames,
  ] = await Promise.all([
    loadJsonAsset('map-data/native-battle-phase-glyphs-48.json'),
    loadJsonAsset('map-data/native-battle-phase-glyphs-64.json'),
    loadJsonAsset('map-data/native-battle-title-gdi-glyphs.json'),
    loadJsonAsset('map-data/native-battle-condition-gdi-glyphs-32.json'),
    loadJsonAsset('map-data/native-battle-condition-gdi-glyphs-48.json'),
    loadJsonAsset('map-data/native-battle-condition-gdi-glyphs-64.json'),
    loadJsonAsset('map-data/native-battle-opening-glyphs-48.json'),
    loadJsonAsset('battle-map-names.json'),
  ]);
  const phaseFonts = new Map([
    [phaseGlyph48.dib.height, makeBattlePhaseFont(phaseGlyph48)],
    [phaseGlyph64.dib.height, makeBattlePhaseFont(phaseGlyph64)],
  ]);
  const titleFont = makeBattlePhaseFont(titleGlyph);
  const openingFont = {
    ...makeBattlePhaseFont(openingGlyph48),
    cropTop: openingGlyph48.verticalOffset,
    outputHeight: openingGlyph48.dib.height - openingGlyph48.verticalOffset,
  };
  const conditionFonts = new Map(
    [conditionGlyph32, conditionGlyph48, conditionGlyph64].map((glyphs) => [
      glyphs.dib.height,
      {
        ...makeBattlePhaseFont(glyphs),
        cropTop: glyphs.verticalOffset,
        outputHeight: glyphs.dib.height - glyphs.verticalOffset,
      },
    ]),
  );
  const phaseGbkCodes = makeGbkCodeMap(
    phaseGlyph48, phaseGlyph64, titleGlyph,
  );
  const dialogGbkCodes = makeGbkCodeMap(dialogGlyphs);
  const unusedSaveDescription = encodeBattlePhaseGbkText(
    '未使用保存进度', dialogGbkCodes,
  );
  const battlePhaseTextMaskCache = new Map();
  const battlePhaseTextCache = new Map();
  const battleConditionMaskCache = new Map();
  const battleConditionImageCache = new Map();
  const battleOpeningMaskCache = new Map();
  const battleEntryTitleCache = new Map();
  const battleEntryTitleContainers = {};
  let battleEntryTitle = null;
  let battleEntryTitlePending = false;
  let battlePhaseTransition = null;
  const [
    systemFacePattern,
    disabledStrip, strip, indicatorLeft, indicatorRight, headerPatterns,
    versionInfoClient, versionInfoCaptionActive, versionInfoCaptionInactive,
    environmentActive, environmentInactive, environmentClient,
    environmentCheckboxUnchecked, unitInfoCaptionActive,
    rosterCaptionActive, rosterCaptionInactive, rosterOverviewButton,
    saveLoad, saveSave, saveConfirm, saveNotice,
    saveConfirmClient, saveNoticeClient, itemOverviewWindow,
    terrainOverviewWindow, treasureCatalogWindow, terrainMovement, terrainIcons,
    unitInfoAssets,
  ] =
    await Promise.all([
      loadBytes('system-face-pattern-48x48.bin'),
      loadImageAsset('disabled-strip.png'),
      loadImageAsset('strip.png'),
      loadImageAsset('indicator-350.png'),
      loadImageAsset('indicator-351.png'),
      loadBytes('native-battle-header-patterns.json').then(
        (bytes) => JSON.parse(new TextDecoder().decode(bytes)),
      ),
      loadImageAsset('native-dialog/version-info-client.png'),
      loadImageAsset('native-dialog/version-info-caption-active.png'),
      loadImageAsset('native-dialog/version-info-caption-inactive.png'),
      loadImageAsset('native-dialog/environment-settings-active.png'),
      loadImageAsset('native-dialog/environment-settings-inactive.png'),
      loadImageAsset('native-dialog/environment-settings-client.png'),
      loadImageAsset('native-dialog/environment-checkbox-unchecked.png'),
      loadImageAsset('native-dialog/unit-info-caption-active-285x26.png'),
      loadImageAsset('native-dialog/roster-caption-active.png'),
      loadImageAsset('native-dialog/roster-caption-inactive.png'),
      loadImageAsset('native-dialog/roster-overview-button-68x20.png'),
      loadImageAsset('native-dialog/save-load.png'),
      loadImageAsset('native-dialog/save-save.png'),
      loadImageAsset('native-dialog/save-confirm.png'),
      loadImageAsset('native-dialog/save-notice.png'),
      loadImageAsset('native-dialog/save-confirm-client.png'),
      loadImageAsset('native-dialog/save-notice-client.png'),
      loadImageAsset('native-dialog/325.png'),
      loadImageAsset('native-dialog/335.png'),
      loadImageAsset('native-dialog/333.png'),
      loadJsonAsset('terrain-movement.json'),
      Promise.all(Array.from({ length: 28 }, (_, terrainId) =>
        loadImageAsset(
          `../ui/dll/mapatr/${String(terrainId).padStart(4, '0')}.png`,
        ),
      )),
      Promise.all([
        loadJsonAsset('native-unit-info-group-faces.json'),
        loadJsonAsset('native-unit-info-messages.json'),
        loadJsonAsset('native-progress-brushes.json'),
        loadJsonAsset('class-attack-ranges.json'),
        loadImageAsset('../ui/unit-info/page-background.png'),
        loadImageAsset('../ui/unit-info/movement-background-48x48.png'),
        loadImageAsset('../ui/unit-info/strategy-header.png'),
        Promise.all(Array.from({ length: 5 }, (_, index) =>
          loadImageAsset(`../ui/native-unit-info-tab-strip-${index}.png`))),
        Promise.all(Array.from({ length: 5 }, (_, index) =>
          loadImageAsset(`../ui/unit-info/tab-frame-${index}.png`))),
        Promise.all(Array.from({ length: 6 }, (_, index) =>
          loadImageAsset(`../ui/unit-info/group-face-${index}.png`))),
        Promise.all(Array.from({ length: 3 }, (_, index) =>
          loadImageAsset(`../ui/unit-info/root-group-face-${index}.png`))),
        loadImageAsset('../ui/unit-info/group-face-205-0.png'),
        Promise.all([3, 4].map((index) =>
          loadImageAsset(`../ui/unit-info/static-1446-background-${index}.png`))),
        loadImageAsset('native-dialog/unit-info-button-strip-233x20.png'),
      ]).then(([
        groupFaces, messages, progressBrushes, classAttackRanges,
        pageBackground, movementBackground,
        strategyHeader, tabStrips, tabFrames, groups, rootGroups,
        additionalGroup, staticBackgrounds, buttonStrip,
      ]) => ({
        groupFaces, messages, progressBrushes, pageBackground, movementBackground,
        strategyHeader, tabStrips, tabFrames, groups, rootGroups,
        additionalGroup, staticBackgrounds, buttonStrip,
        attackRanges: new Map(classAttackRanges.map(
          (row) => [row.id, row.range],
        )),
        progressPatternCache: new Map(),
        progressPatternPalette: null,
        pageScroll: new Map(),
      })),
    ]);
  const nativeUiTemplates = JSON.parse(
    new TextDecoder().decode(await loadBytes('native-ui-templates.json')),
  );
  const itemCatalog = JSON.parse(
    new TextDecoder().decode(await loadBytes('item-catalog.json')),
  );
  const treasureCatalog = JSON.parse(
    new TextDecoder().decode(await loadBytes('treasure-catalog.json')),
  );
  const itemDescriptions = nativeItemDescriptionMap(
    new TextDecoder().decode(await loadBytes('imsg.csv')),
  );
  const nativeMenuPopups = await Promise.all(
    [0, 1, 2].map(async (root) => {
      const [normal, hover] = await Promise.all([
        loadImageAsset(`native-menu/appmenu-${root}-normal.png`),
        loadImageAsset(`native-menu/appmenu-${root}-hover.png`),
      ]);
      return { normal, hover };
    }),
  );
  const nativeMenuHoverPatches = nativeMenuPopups.map(
    ({ normal, hover }) => makeNativeMenuHoverPatch(normal, hover),
  );
  const nativeDialogTemplates = new Map(
    nativeUiTemplates.dialogs.map((dialog) => [dialog.resourceId, dialog]),
  );
  const itemIconIndices = new Set(itemCatalog.entries.map(
    (entry) => nativeItemRecordBytes(entry)[0x13] ?? 0xff,
  ));
  for (const entry of treasureCatalog.entries) {
    itemIconIndices.add(entry.iconIndex & 0xff);
  }
  itemIconIndices.add(0x68);
  const itemIcons = new Map();
  await Promise.all([...itemIconIndices].map(async (iconIndex) => {
    if (iconIndex === 0xff) return;
    const fileName = String(iconIndex * 2).padStart(4, '0') + '.png';
    itemIcons.set(iconIndex, await loadImageAsset(
      '../ui/dll/itemicon/' + fileName,
    ));
  }));
  const environmentCheckboxDiff = imagePatchDiff(
    environmentClient, 14, 55, environmentCheckboxUnchecked, 0, 4, 13, 13,
  );
  const environmentRadioDiff = imagePatchDiff(
    environmentClient, 104, 185, environmentClient, 44, 185, 13, 13,
  );
  const portraitPaletteRecords = new Map(
    portraits.palettes.map((row) => [`${row.file}:${row.index}`, row]),
  );
  const portraitPaletteCache = new Map();
  const portraitPaletteForMap = (mapId) => {
    if (!portraitPaletteCache.has(mapId)) {
      const record = portraitPaletteRecords.get(`Spalet.e5:${mapId}`)
        ?? portraitPaletteRecords.get('Pmpalet.e5:0');
      if (!record) throw new Error('Native portrait palette bank is incomplete');
      portraitPaletteCache.set(mapId, base64Bytes(record.nativeBgrBase64));
    }
    return portraitPaletteCache.get(mapId);
  };
  const initialNativeScenePalette = Uint8Array.from(
    palette,
    (value) => value >> 4,
  );
  let activePalette = expandNativeScenePalette(initialNativeScenePalette, systemPalette);
  let activePaletteLookup = buildPaletteLookup(activePalette);
  let activePaletteRevision = 0;
  const strategyRangeFrameCache = new Map();
  let activePortraitPalette = portraitPaletteForMap(0);
  let sceneDerivedAssets = null;
  const resources = new Map();
  [0, 1, 314, 315, 338, 339, 340, 341].forEach((resource, index) => {
    // Indices 0-6 are scene resources plus the name-glyph table. The eight
    // PMAPOBJ banks follow immediately and end before native window palette.
    resources.set(resource, loaded[7 + index]);
  });
  const actorBankCache = new Map();
  const getActorBank = (unit, direction) => {
    const pair = ACTOR_RESOURCES.get(unit);
    if (!pair) return null;
    const selection = nativePmapObjectDirectionBank(direction);
    const resource = pair[selection.secondResource ? 1 : 0];
    if (!actorBankCache.has(resource)) {
      actorBankCache.set(resource, actorFrames(resources.get(resource), activePalette));
    }
    return { frames: actorBankCache.get(resource), mirrored: selection.mirrored };
  };
  let battleMap = null;
  let battleMapId = -1;
  let battleMapRequestedId = -1;
  let battleMapPromise = null;
  let battleCommonPromise = null;
  let battleTerrain = null;
  let smallMap = null;
  let smallMapId = -1;
  let smallMapRequestedId = -1;
  let smallMapPromise = null;
  let nativeScenePalette = initialNativeScenePalette;
  const sceneResourceCache = new Map();
  let sceneBackgroundCanvas = tileMajorCanvas(mmap, 640, 400, activePalette);
  let sceneBackgroundSelection = null;
  let activeSceneBackgroundKey = '';
  let requestedSceneBackgroundKey = '';
  let sceneBackgroundRequestSerial = 0;
  let sceneBackgroundQueue = Promise.resolve();
  const pendingSceneBackgrounds = new Map();
  let mapMetadataPromise = null;
  let actionMenu = null;
  let targetResultFrame = null;
  let attackContainer = null;
  let specialContainer = null;
  let movementContainer = null;
  let itemContainer = null;
  const attackFrameCache = new Map();
  const specialFrameCache = new Map();
  const battleActorBankCache = new Map();
  const battleWeatherFrameCache = new Map();
  const battleWeatherResources = new Map();
  const battleMeffResources = new Map();
  let battleMeffLayouts = [];
  let battleMeffOverlay = null;
  const battleMcallResources = new Map();
  let battleMcallLayouts = [];
  let battleMcallLayoutsPromise = null;
  let battleMcallOverlay = null;
  let battleMcallCanvas = null;
  let battleCanvasIndexMap = null;
  let battleCanvasIndexRevision = -1;
  const portraitCache = new Map();
  const partySetupCanvasCache = new Map();
  const partySetupMovementCache = new Map();
  const partySetupProgressCache = new Map();
  const partySetupCanvas = (key, bytes, width, height, transparentIndex) => {
    if (!partySetupCanvasCache.has(key)) {
      partySetupCanvasCache.set(
        key,
        indexedCanvas(bytes, width, height, activePalette, transparentIndex),
      );
    }
    return partySetupCanvasCache.get(key);
  };
  const partySetupMovementFrame = (record, darkened, battleContext = null) => {
    if (!partyMovementContainer) return null;
    const resource = battleContext
      ? nativeBattleUnitMovementResource(
        record, battleContext.actorSlot, battleContext.actorCategory,
        battleContext.battleMode,
      )
      : partySetupMovementResource(record);
    const key = `${resource}:${darkened ? 1 : 0}`;
    if (partySetupMovementCache.has(key)) return partySetupMovementCache.get(key);
    if (resource >= partyMovementContainer.count) return null;
    const source = readE5Resource(partyMovementContainer, resource);
    const frameOffset = 6 * 48 * 48;
    if (source.length < frameOffset + 48 * 48) return null;
    const pixels = source.slice(frameOffset, frameOffset + 48 * 48);
    if (darkened) {
      for (let pixel = 0; pixel < pixels.length; pixel += 1) {
        const value = pixels[pixel];
        if (value === 0) continue;
        const offset = value * 3;
        pixels[pixel] = activePaletteLookup[
          Math.max(0, activePalette[offset] - 0x60) * 0x100 +
          Math.max(0, activePalette[offset + 1] - 0x60) * 0x10 +
          Math.max(0, activePalette[offset + 2] - 0x60)
        ];
      }
    }
    const canvas = indexedCanvas(pixels, 48, 48, activePalette, 0);
    partySetupMovementCache.set(key, canvas);
    return canvas;
  };
  const partySetupCandidateSprite = (
    record, visiblePosition, darkened, selected,
  ) => {
    if (!record) return null;
    const resource = partySetupMovementResource(record);
    if (resource >= partyMovementContainer.count) return null;
    const source = readE5Resource(partyMovementContainer, resource);
    const frameOffset = 6 * 48 * 48;
    if (source.length < frameOffset + 48 * 48) return null;
    const pixels = source.slice(frameOffset, frameOffset + 48 * 48);
    if (darkened) {
      for (let pixel = 0; pixel < pixels.length; pixel += 1) {
        const value = pixels[pixel];
        if (value === 0) continue;
        const offset = value * 3;
        pixels[pixel] = activePaletteLookup[
          Math.max(0, activePalette[offset] - 0x60) * 0x100 +
          Math.max(0, activePalette[offset + 1] - 0x60) * 0x10 +
          Math.max(0, activePalette[offset + 2] - 0x60)
        ];
      }
    }
    let output = pixels;
    if (selected) {
      const card = partyCardBytes.get(visiblePosition);
      if (!card || card.length < 56 * 64) return null;
      const sourceX = 8 + (visiblePosition % 7) * 56;
      const sourceY = 8 + Math.trunc(visiblePosition / 7) * 72;
      const destination = new Uint8Array(48 * 48);
      for (let y = 0; y < 48; y += 1) {
        const offset = (sourceY + y) * 56 + sourceX;
        destination.set(card.subarray(offset, offset + 48), y * 48);
      }
      output = blendNativeIndexedPixels({
        width: 48,
        height: 48,
        source: pixels,
        destination,
        palette: activePalette,
        lookup: activePaletteLookup,
        opacity: 11,
        invert: false,
        sampleOpacity: 6,
      });
    }
    return indexedCanvas(output, 48, 48, activePalette, selected ? -1 : 0);
  };
  const partySetupProgressBrush = (offset, width, height) => {
    const bytes = partyProgressBrushesByOffset.get(offset);
    if (!bytes || width <= 0 || height <= 0) return null;
    const key = `${offset}:${width}:${height}`;
    if (partySetupProgressCache.has(key)) return partySetupProgressCache.get(key);
    const source = partySetupCanvas(
      `progress-source:${offset}`,
      bytes,
      partyProgressBrushWidth,
      partyProgressBrushHeight,
      -1,
    );
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const painter = canvas.getContext('2d');
    painter.imageSmoothingEnabled = false;
    painter.drawImage(
      source,
      0, 0, source.width, source.height,
      0, 0, width, height,
    );
    partySetupProgressCache.set(key, canvas);
    return canvas;
  };
  const getBattleActorBank = (resource) => {
    if (!movementContainer || resource >= movementContainer.count) return null;
    if (!battleActorBankCache.has(resource)) {
      battleActorBankCache.set(
        resource,
        unitMovementFrames(readE5Resource(movementContainer, resource), activePalette),
      );
    }
    return battleActorBankCache.get(resource);
  };
  const buildSceneDerivedAssets = () => {
    const targetPanelResources = targetPanelData.resources.map((row) => ({
      ...row,
      image: indexedCanvas(
        base64Bytes(row.base64),
        row.width,
        row.height,
        activePalette,
        0,
      ),
    }));
    return {
      panelTile: indexedTile(mark, 0x18dc0, 48, 48, activePalette, 0),
      choiceTile: indexedTile(mark, 0x1abc0, 48, 48, activePalette, 0),
      tailRight: indexedTile(mark, 0x199c0, 16, 16, activePalette, 0),
      tailLeft: indexedTile(mark, 0x198c0, 16, 16, activePalette, 0),
      leftCap: indexedTile(mark, 0x19ac0, 16, 64, activePalette, 0),
      rightCap: indexedTile(mark, 0x19ec0, 16, 64, activePalette, 0),
      dialogueMarkerFacing: indexedTile(mark, 0x840, 24, 24, activePalette, 0),
      dialogueMarkerOther: indexedTile(mark, 0xa80, 24, 24, activePalette, 0),
      battleTextPointerHorizontal: indexedTile(mark, 0x196c0, 16, 16, activePalette, 0),
      battleTextPointerVertical: indexedTile(mark, 0x197c0, 16, 16, activePalette, 0),
      moveHatch: checkerHatch(nativePaletteRgb(activePalette, 0x5a), 0x5a),
      scriptFlashHatch: checkerHatch(nativePaletteRgb(activePalette, 0x28), 0x28),
      attackCursor: indexedTile(mark, 0x0cc0, 48, 48, activePalette, 0),
      hoverCursor: indexedTile(mark, 0x1ec0, 48, 48, activePalette, 0),
      targetPanelResources,
      toolbar: {
        disabledStrip,
        strip,
        indicatorLeft,
        indicatorRight,
        header: patternCanvas(hexBytes(headerPatterns.background.bytesHex), 8, 18, activePalette),
        progressLow: patternCanvas(hexBytes(headerPatterns.simpleProgress.low.bytesHex), 8, 8, activePalette),
        progressMid: patternCanvas(hexBytes(headerPatterns.simpleProgress.mid.bytesHex), 8, 8, activePalette),
        progressHigh: patternCanvas(hexBytes(headerPatterns.simpleProgress.high.bytesHex), 8, 8, activePalette),
      },
    };
  };
  const getSceneDerivedAssets = () => {
    if (!sceneDerivedAssets) sceneDerivedAssets = buildSceneDerivedAssets();
    return sceneDerivedAssets;
  };
  const activateScenePalette = (nativePalette, mapId) => {
    nativeScenePalette = Uint8Array.from(nativePalette);
    activePalette = expandNativeScenePalette(nativePalette, systemPalette);
    activePaletteLookup = buildPaletteLookup(activePalette);
    activePaletteRevision += 1;
    strategyRangeFrameCache.clear();
    if (mapId !== undefined) activePortraitPalette = portraitPaletteForMap(mapId);
    actorBankCache.clear();
    battleActorBankCache.clear();
    battleWeatherFrameCache.clear();
    attackFrameCache.clear();
    specialFrameCache.clear();
    portraitCache.clear();
    partySetupCanvasCache.clear();
    partySetupMovementCache.clear();
    partySetupProgressCache.clear();
    sceneDerivedAssets = null;
  };
  const loadSceneResource = (name) => {
    if (!sceneResourceCache.has(name)) {
      const request = loadBytes(name).catch((error) => {
        sceneResourceCache.delete(name);
        throw error;
      });
      sceneResourceCache.set(name, request);
    }
    return sceneResourceCache.get(name);
  };
  const ensureSceneBackground = (sceneModeValue, sceneByteValue) => {
    const selection = nativeSceneBackgroundSelection(sceneModeValue, sceneByteValue);
    if (!selection) {
      if (requestedSceneBackgroundKey !== '') {
        requestedSceneBackgroundKey = '';
        sceneBackgroundRequestSerial += 1;
      }
      return Promise.resolve(false);
    }
    const key = `${selection.resourceIndex}:${selection.copyMode}`;
    if (requestedSceneBackgroundKey !== key) {
      requestedSceneBackgroundKey = key;
      sceneBackgroundRequestSerial += 1;
    }
    const requestSerial = sceneBackgroundRequestSerial;
    if (activeSceneBackgroundKey === key && sceneBackgroundCanvas) {
      return Promise.resolve(true);
    }
    if (pendingSceneBackgrounds.has(key)) return pendingSceneBackgrounds.get(key);
    const resourceSuffix = String(selection.resourceIndex).padStart(4, '0');
    const request = sceneBackgroundQueue.then(async () => {
      const [source, paletteResource] = await Promise.all([
        loadSceneResource(`Mmap_${resourceSuffix}.bin`),
        loadSceneResource(`Pmpalet_${resourceSuffix}.bin`),
      ]);
      if (source.length !== 640 * 400) {
        throw new RangeError(
          `Native MMAP ${selection.resourceIndex} has length ${source.length}`,
        );
      }
      if (paletteResource.length === 0 || paletteResource.length > 768) {
        throw new RangeError(
          `Native PMPALET ${selection.resourceIndex} has length ${paletteResource.length}`,
        );
      }
      // A newer scene or a battle transition invalidates this transaction. It
      // must not overwrite the palette after the later native scene owns the
      // display, even if its network request finishes last.
      if (requestSerial !== sceneBackgroundRequestSerial) return false;
      // 0x40BC37 owns only the MMAP/PMPALET background transaction. PMAP is
      // selected independently by 0x428857 and must not be inferred from the
      // background key, which has no corresponding Pmap_<sceneByte>.bin file.
      const nextNativePalette = loadNativePersistentScenePalette(
        nativeScenePalette,
        paletteResource,
      );
      activateScenePalette(nextNativePalette);
      const canvas = selection.copyMode === 'linear'
        ? linearCanvas(source, 640, 400, activePalette)
        : tileMajorCanvas(source, 640, 400, activePalette);
      if (requestSerial === sceneBackgroundRequestSerial && requestedSceneBackgroundKey === key) {
        sceneBackgroundCanvas = canvas;
        sceneBackgroundSelection = selection;
        activeSceneBackgroundKey = key;
      }
      return true;
    });
    pendingSceneBackgrounds.set(key, request);
    const finish = () => pendingSceneBackgrounds.delete(key);
    request.then(finish, finish);
    sceneBackgroundQueue = request.catch(() => false);
    return request;
  };
  const loadMapMetadata = () => {
    if (!mapMetadataPromise) {
      mapMetadataPromise = Promise.all([
        loadJsonAsset('map-data/native-terrain-index.json'),
        loadJsonAsset('map-data/scene-palettes.json'),
        loadJsonAsset('map-data/native-palette-resource-lengths.json'),
        loadJsonAsset('map-data/native-windows-system-palette.json'),
      ]).then(([terrains, scenePalettes, paletteLengths, systemPalette]) => ({
        terrains,
        scenePalettes,
        paletteLengths,
        systemPalette,
      })).catch((error) => {
        mapMetadataPromise = null;
        throw error;
      });
    }
    return mapMetadataPromise;
  };
  const ensureBattleCommonResources = () => {
    if (actionMenu) return Promise.resolve(true);
    if (!battleCommonPromise) {
      const actionMenuControls = [
        ['507', 'normal'], ['507', 'disabled'], ['507', 'hover'], ['507', 'pressed'],
        ['508', 'normal'], ['508', 'disabled'], ['508', 'hover'], ['508', 'pressed'],
        ['509', 'normal'], ['509', 'disabled'], ['509', 'hover'], ['509', 'pressed'],
        ['50B', 'normal'], ['50B', 'disabled'], ['50B', 'hover'], ['50B', 'pressed'],
      ];
      battleCommonPromise = Promise.all([
        loadBytes('runtime-game/Unit_mov.e5'),
        loadImageAsset('action-menu/client.png'),
        Promise.all(actionMenuControls.map(([control, state]) =>
          loadImageAsset(`action-menu/control-${control}-${state}.png`))),
        Promise.all([
          loadImageAsset('action-menu/control-2-hover-full.png'),
          loadImageAsset('action-menu/control-2-pressed-full.png'),
        ]),
        loadBytes('runtime-game/Unit_atk.e5'),
        loadBytes('runtime-game/Unit_spc.e5'),
        loadBytes('runtime-game/Item.e5'),
        loadJsonAsset('strategy-menu/effects.json'),
        loadJsonAsset('strategy-menu/details.json'),
        loadJsonAsset('strategy-menu/header-glyphs.json'),
        loadJsonAsset('party-setup/progress-brushes.json'),
        Promise.all(Array.from({ length: 62 }, (_, index) =>
          loadImageAsset(
            `strategy-menu/mgcicon/${String(index).padStart(4, '0')}.png`,
          ))),
        Promise.all(Array.from({ length: 16 }, (_, index) =>
          loadBytes(
            `strategy-detail/Hitarea/resource_${String(index).padStart(4, '0')}.bin`,
          ))),
        Promise.all(Array.from({ length: 10 }, (_, index) =>
          loadBytes(
            `strategy-detail/Effarea/resource_${String(index).padStart(4, '0')}.bin`,
          ))),
        Promise.all(Array.from({ length: 5 }, (_, index) =>
          loadBytes(
            `weather/resource_${String(index).padStart(4, '0')}.bin`,
          ))),
        Promise.all([45, 52, 53, 54, 55, 56].map(async (entry) => [
          entry,
          await loadBytes(
            `meff/resource_${String(entry).padStart(4, '0')}.bin`,
          ),
        ])),
        Promise.all(Array.from({ length: 17 }, (_, index) =>
          loadImageAsset(
            `ui/dll/itemicon/${String((87 + index) * 2).padStart(4, '0')}.png`,
            'assets/',
          ))),
        loadJsonAsset('meff-layouts.json'),
      ]).then(([
        movementBytes, menuClient, menuControls, menuCancel, attackBytes,
        specialBytes, itemBytes, strategyEffects, strategyDetails,
        strategyHeader, strategyProgressData, strategyIcons,
        hitareaBytes, effareaBytes, weatherResources, meffResources,
        itemIcons, meffLayouts,
      ]) => {
        movementContainer = openE5Container(movementBytes);
        attackContainer = openE5Container(attackBytes);
        specialContainer = openE5Container(specialBytes);
        itemContainer = openE5Container(itemBytes);
        weatherResources.forEach((bytes, index) => {
          if (bytes.length !== 4 * 216 * 50) {
            throw new RangeError(`Native Weather ${index} has length ${bytes.length}`);
          }
          battleWeatherResources.set(index, bytes);
        });
        meffResources.forEach(([entry, bytes]) => {
          battleMeffResources.set(entry, bytes);
        });
        battleMeffLayouts = meffLayouts;
        const controls = new Map();
        actionMenuControls.forEach(([control, state], index) => {
          if (!controls.has(control)) controls.set(control, {});
          controls.get(control)[state] = menuControls[index];
        });
        const detailsById = new Map(
          strategyDetails.effects.map((row) => [row.effectId, row]),
        );
        for (const effect of strategyEffects.effects) {
          const detail = detailsById.get(effect.effectId);
          if (!detail || engine._cc_engine_story_battle_set_effect_definition(
            effect.effectId,
            detail.relation,
            effect.cost,
            detail.targetShape,
            detail.effectShape,
          ) === 0) {
            throw new Error(`Unable to load native strategy definition ${effect.effectId}`);
          }
        }
        actionMenu = {
          client: menuClient,
          controls,
          cancelHover: menuCancel[0],
          cancelPressed: menuCancel[1],
          items: {
            icons: new Map(itemIcons.map((image, index) => [(87 + index) * 2, image])),
          },
          strategy: {
            effects: new Map(
              strategyEffects.effects.map((row) => [row.effectId, row]),
            ),
            details: new Map(
              strategyDetails.effects.map((row) => [row.effectId, row]),
            ),
            header: strategyHeader,
            headerCanvases: new Map(),
            progressBrushes: new Map(
              Object.entries(strategyProgressData.brushes).map(([offset, encoded]) => [
                Number(offset),
                indexedCanvas(
                  base64Bytes(encoded),
                  strategyProgressData.width,
                  strategyProgressData.height,
                  activePalette,
                  -1,
                ),
              ]),
            ),
            icons: new Map(
              strategyIcons
                .filter((_, index) => index % 2 === 0)
                .map((image, index) => [index, image]),
            ),
            largeIcons: new Map(
              strategyIcons
                .filter((_, index) => index % 2 === 1)
                .map((image, index) => [index, image]),
            ),
            hitareas: new Map(
              hitareaBytes.map((bytes, index) => [index, bytes]),
            ),
            effareas: new Map(
              effareaBytes.map((bytes, index) => [index, bytes]),
            ),
          },
        };
        return true;
      }).catch((error) => {
        battleCommonPromise = null;
        throw error;
      });
    }
    return battleCommonPromise;
  };
  const ensureBattleMap = (requestedMapId) => {
    const mapId = Math.max(0, Math.trunc(requestedMapId));
    if (battleMap && battleMapId === mapId) return Promise.resolve(true);
    if (battleMapPromise && battleMapRequestedId === mapId) return battleMapPromise;
    battleMapRequestedId = mapId;
    battleMap = null;
    battleMapId = -1;
    battleTerrain = null;
    const request = (async () => {
      const suffix = String(mapId).padStart(2, '0');
      const [metadata, mapBytes] = await Promise.all([
        loadMapMetadata(),
        loadBytes(`maps/battle-${suffix}.png`),
      ]);
      const terrain = metadata.terrains[String(mapId)];
      if (!terrain || terrain.width <= 0 || terrain.height <= 0 ||
          terrain.terrain.value.length !== terrain.width * terrain.height) {
        throw new RangeError(`Native terrain ${mapId} is incomplete`);
      }
      const rawScenePalette = metadata.scenePalettes.scenes[String(mapId)];
      if (!Array.isArray(rawScenePalette)) {
        throw new RangeError(`Native scene palette ${mapId} is missing`);
      }
      const paletteLength = metadata.paletteLengths.spalet[mapId] ?? rawScenePalette.length;
      const persistentNative = Uint8Array.from(nativeScenePalette);
      persistentNative.set(rawScenePalette.slice(0, paletteLength), 0);
      const scenePalette = new Uint8Array(768);
      for (let index = 0; index < 256; index += 1) {
        const source = index * 3;
        scenePalette[source] = persistentNative[source + 1];
        scenePalette[source + 1] = persistentNative[source + 2];
        scenePalette[source + 2] = persistentNative[source];
      }
      for (const entry of metadata.systemPalette.entries) {
        scenePalette[entry.index * 3] = entry.r >> 4;
        scenePalette[entry.index * 3 + 1] = entry.g >> 4;
        scenePalette[entry.index * 3 + 2] = entry.b >> 4;
      }
      const indexed = await decodeNativeIndexedPng(mapBytes);
      const canvas = indexedPngCanvas(indexed, scenePalette);
      const terrainPointer = engine._malloc(terrain.terrain.value.length);
      try {
        engine.HEAPU8.set(terrain.terrain.value, terrainPointer);
        if (engine._cc_engine_story_load_battle_terrain(
          terrainPointer,
          terrain.terrain.value.length,
          terrain.width,
          terrain.height,
        ) === 0) throw new Error(`Unable to load native terrain ${mapId}`);
      } finally {
        engine._free(terrainPointer);
      }
      if (battleMapRequestedId !== mapId) return false;
      activateScenePalette(persistentNative, mapId);
      battleMap = canvas;
      battleMapId = mapId;
      battleTerrain = {
        width: terrain.width,
        height: terrain.height,
        scenePalette,
      };
      return true;
    })();
    battleMapPromise = request;
    const finishBattleMapRequest = () => {
      if (battleMapPromise !== request) return;
      battleMapPromise = null;
      battleMapRequestedId = -1;
    };
    request.then(finishBattleMapRequest, finishBattleMapRequest);
    return request;
  };
  const ensureSmallMap = (requestedMapId) => {
    const mapId = Math.max(0, Math.trunc(requestedMapId));
    if (smallMap && smallMapId === mapId) return Promise.resolve(true);
    if (smallMapPromise && smallMapRequestedId === mapId) return smallMapPromise;
    smallMapRequestedId = mapId;
    smallMap = null;
    smallMapId = -1;
    const request = ensureBattleMap(mapId).then(async () => {
      const suffix = String(mapId).padStart(2, '0');
      const bytes = await loadBytes(`maps/minimap-${suffix}.png`);
      const indexed = await decodeNativeIndexedPng(bytes);
      const expectedWidth = battleTerrain.width * 6;
      const expectedHeight = battleTerrain.height * 6;
      if (indexed.width !== expectedWidth || indexed.height !== expectedHeight) {
        throw new RangeError(
          `Native SmallMap ${mapId} is ${indexed.width}x${indexed.height}; ` +
          `terrain requires ${expectedWidth}x${expectedHeight}`,
        );
      }
      if (smallMapRequestedId !== mapId) return false;
      smallMap = indexedPngCanvas(indexed, battleTerrain.scenePalette);
      smallMapId = mapId;
      return true;
    });
    smallMapPromise = request;
    const finishSmallMapRequest = () => {
      if (smallMapPromise !== request) return;
      smallMapPromise = null;
      smallMapRequestedId = -1;
    };
    request.then(finishSmallMapRequest, finishSmallMapRequest);
    return request;
  };
  const ensureBattleResources = (mapId) => {
    if (battleMap && battleMapId === mapId && actionMenu) return Promise.resolve(true);
    return Promise.all([
      ensureBattleCommonResources(),
      ensureBattleMap(mapId),
    ]).then(() => true);
  };
  const prepareBattleEntryTitle = async (mapId, mapName) => {
    const key = `${mapId & 0xffff}:${mapName}`;
    const cached = battleEntryTitleCache.get(key);
    if (cached) {
      battleEntryTitle = cached;
      return cached;
    }
    if (!battleEntryTitleContainers.promise) {
      battleEntryTitleContainers.promise = Promise.all([
        loadBytes('runtime-game/Logo.e5'),
        loadBytes('runtime-game/Spalet.e5'),
      ]).then(([logoBytes, spaletBytes]) => ({
        logo: openE5Container(logoBytes),
        spalet: openE5Container(spaletBytes),
      }));
    }
    const containers = await battleEntryTitleContainers.promise;
    const indices = readE5Resource(containers.logo, 4);
    const nativePalette = readE5Resource(containers.spalet, mapId & 0xffff);
    if (indices.length !== 640 * 400) {
      throw new RangeError('Native battle-entry LOGO resource is incomplete');
    }
    // Spalet entries are complete BGR triplet banks, not fixed 0x300-byte
    // buffers. Several native maps contain 246 colors (0x2e2 bytes); the
    // display conversion supplies unused trailing entries as zero.
    if (nativePalette.length === 0 || nativePalette.length % 3 !== 0) {
      throw new RangeError('Native battle-entry Spalet resource is incomplete');
    }
    const paletteRgb = nativeLogoDisplayPalette(nativePalette);
    const canvas = document.createElement('canvas');
    // 0x44D427 owns the complete 640x440 startup client. LOGO.e5 entry 4
    // starts at y=0x38, and the remaining 56 native rows below it must not be
    // clipped. The touched toolbar is composed over this surface afterwards.
    canvas.width = 640;
    canvas.height = 440;
    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.fillStyle = '#f0f0f0';
    context.fillRect(0, 0, 640, 440);
    context.drawImage(
      indexedRgbCanvas(indices, 640, 400, paletteRgb),
      0,
      0x38,
    );
    const titleMask = makeBattlePhaseTextMask(
      mapName, 0x40, phaseFonts, titleFont, phaseGbkCodes,
    );
    const titleX = Math.trunc((640 - titleMask.width) / 2);
    const titleY = Math.trunc((0x38 + 440 - titleMask.height) / 2);
    for (const [colorIndex, offset] of [[0x18, 2], [0x15, 1], [0x12, 0]]) {
      const colorOffset = colorIndex * 3;
      const color = `rgb(${paletteRgb[colorOffset]},${paletteRgb[colorOffset + 1]},${paletteRgb[colorOffset + 2]})`;
      context.drawImage(
        battlePhaseMaskCanvas(titleMask, color),
        titleX + offset,
        titleY + offset,
      );
    }
    battleEntryTitleCache.set(key, canvas);
    battleEntryTitle = canvas;
    return canvas;
  };
  const battleWeatherFrame = (displayIndex, frameIndex) => {
    const bytes = battleWeatherResources.get(displayIndex & 0xff);
    if (!bytes) return null;
    const frame = frameIndex & 3;
    const key = `${activePaletteRevision}:${displayIndex}:${frame}`;
    let canvas = battleWeatherFrameCache.get(key);
    if (!canvas) {
      const offset = frame * 216 * 50;
      canvas = indexedCanvas(
        bytes.subarray(offset, offset + 216 * 50),
        216,
        50,
        activePalette,
        -1,
      );
      battleWeatherFrameCache.set(key, canvas);
    }
    return canvas;
  };
  const drawBattleWeather = (context, engine, clientX, clientY) => {
    const displayIndex = engine._cc_engine_story_battle_weather_display_index();
    const frameIndex = engine._cc_engine_story_battle_weather_frame();
    const frame = battleWeatherFrame(displayIndex, frameIndex);
    const x = clientX + 406;
    const y = clientY + 1;
    const outerWidth = 218;
    const outerHeight = 54;
    context.fillStyle = '#f0f0f0';
    context.fillRect(x, y, outerWidth, outerHeight);
    context.fillStyle = '#ffffff';
    context.fillRect(x, y, outerWidth, 1);
    context.fillRect(x + outerWidth - 1, y + 2, 1, 52);
    context.fillRect(x, y + outerHeight - 1, outerWidth, 1);
    context.fillStyle = '#a0a0a0';
    context.fillRect(x, y + 2, outerWidth - 1, 1);
    context.fillRect(x, y + 2, 1, 51);
    if (frame) context.drawImage(frame, x + 1, y + 3);
    context.canvas.dataset.battleWeatherReady = frame ? '1' : '0';
    context.canvas.dataset.battleWeatherIndex = String(displayIndex);
    context.canvas.dataset.battleWeatherFrame = String(frameIndex & 3);
    return frame !== null;
  };
  const canvasPaletteIndices = (context, x, y, width, height) => {
    if (battleCanvasIndexRevision !== activePaletteRevision || !battleCanvasIndexMap) {
      battleCanvasIndexRevision = activePaletteRevision;
      battleCanvasIndexMap = new Map();
      for (let index = 0; index < 256; index += 1) {
        const [red, green, blue] = nativePaletteRgb(activePalette, index);
        battleCanvasIndexMap.set((red << 8) | (green << 4) | blue, index);
      }
    }
    const image = context.getImageData(x, y, width, height);
    const indices = new Uint8Array(width * height);
    for (let pixel = 0; pixel < indices.length; pixel += 1) {
      const offset = pixel * 4;
      const red = image.data[offset] >> 4;
      const green = image.data[offset + 1] >> 4;
      const blue = image.data[offset + 2] >> 4;
      indices[pixel] = battleCanvasIndexMap.get(
        (red << 8) | (green << 4) | blue,
      ) ?? paletteColorIndex([red, green, blue], activePalette);
    }
    return indices;
  };
  const drawBattleMeffOverlay = (context, clientX, clientY) => {
    if (!battleMeffOverlay) return false;
    const { raw, layout, event } = battleMeffOverlay;
    const imageOffset = layout.image_offsets[event.image];
    const pixelCount = layout.width * layout.height;
    if (imageOffset === undefined || imageOffset + pixelCount > raw.length) return false;
    const primary = raw.subarray(imageOffset, imageOffset + pixelCount);
    const left = clientX + Math.trunc((battleViewWidth(engine) - layout.width) / 2 + event.x);
    const top = clientY + battleViewTop(engine) +
      Math.trunc((battleViewHeight(engine) - layout.height) / 2 + event.y);
    const clipLeft = Math.max(clientX, left);
    const clipTop = Math.max(clientY + battleViewTop(engine), top);
    const clipRight = Math.min(clientX + battleViewWidth(engine), left + layout.width);
    const clipBottom = Math.min(
      clientY + battleViewTop(engine) + battleViewHeight(engine),
      top + layout.height,
    );
    const clipWidth = clipRight - clipLeft;
    const clipHeight = clipBottom - clipTop;
    if (clipWidth <= 0 || clipHeight <= 0) return false;

    let output = primary;
    const alternateOffset = layout.palette_offsets[event.palette];
    const alternate = event.palette === 255 || alternateOffset === undefined
      ? undefined
      : raw.subarray(alternateOffset, alternateOffset + 0x300);
    if (event.mask_mode === 0 &&
        (event.mask_or_blend !== 0 || alternate !== undefined)) {
      const destination = canvasPaletteIndices(
        context, clipLeft, clipTop, clipWidth, clipHeight,
      );
      const primaryRegion = new Uint8Array(clipWidth * clipHeight);
      for (let row = 0; row < clipHeight; row += 1) {
        const sourceOffset = (clipTop - top + row) * layout.width +
          clipLeft - left;
        primaryRegion.set(
          primary.subarray(sourceOffset, sourceOffset + clipWidth),
          row * clipWidth,
        );
      }
      output = blendNativeIndexedPixels({
        width: clipWidth,
        height: clipHeight,
        source: primaryRegion,
        destination,
        palette: alternate ?? activePalette,
        destinationPalette: activePalette,
        lookup: activePaletteLookup,
        opacity: 4,
        sampleOpacity: event.mask_or_blend,
      });
    } else if (event.mask_mode !== 0) {
      return false;
    } else {
      const cropped = new Uint8Array(clipWidth * clipHeight);
      for (let row = 0; row < clipHeight; row += 1) {
        const sourceOffset = (clipTop - top + row) * layout.width +
          clipLeft - left;
        cropped.set(primary.subarray(sourceOffset, sourceOffset + clipWidth), row * clipWidth);
      }
      output = cropped;
    }
    context.drawImage(
      indexedCanvas(output, clipWidth, clipHeight, activePalette, -1),
      clipLeft,
      clipTop,
    );
    context.canvas.dataset.battleMeffEntry = String(layout.entry & 0xffff);
    context.canvas.dataset.battleMeffFrame = String(event.image);
    return true;
  };
  const waitForPlaybackDuration = (milliseconds) => new Promise((resolve) => {
    const started = nativePlaybackNowMs();
    const tick = () => {
      if (nativePlaybackNowMs() - started >= milliseconds) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const playBattleMeffClipAtViewportCenter = async (entry, onSound) => {
    const layout = battleMeffLayouts.find((row) => row.entry === (entry & 0xffff));
    const raw = battleMeffResources.get(entry & 0xffff);
    if (!layout || !raw) return false;
    try {
      for (const event of layout.timeline) {
        battleMeffOverlay = { raw, layout, event };
        if (onSound) onSound(layout.extra & 0xff);
        await waitForPlaybackDuration(layout.interval);
      }
      return true;
    } finally {
      battleMeffOverlay = null;
    }
  };
  const ensureBattleMcallLayouts = () => {
    if (battleMcallLayouts.length !== 0) {
      return Promise.resolve(battleMcallLayouts);
    }
    if (battleMcallLayoutsPromise === null) {
      battleMcallLayoutsPromise = loadJsonAsset('mcall-layouts.json')
        .then((layouts) => {
          battleMcallLayouts = layouts;
          return layouts;
        })
        .catch((error) => {
          battleMcallLayoutsPromise = null;
          throw error;
        });
    }
    return battleMcallLayoutsPromise;
  };
  const prepareBattleMcall = async (index) => {
    if (!Number.isInteger(index) || index < 0 || index > 8) return false;
    const layouts = await ensureBattleMcallLayouts();
    const fileName = `Mcall${String(index).padStart(2, '0')}.e5`;
    if (!layouts.some((layout) => layout.file === fileName)) return false;
    if (!battleMcallResources.has(index)) {
      const bytes = await loadBytes(`mcall/${fileName}`);
      battleMcallResources.set(index, bytes);
    }
    return true;
  };
  const drawBattleMcallOverlay = (context, clientX, clientY) => {
    if (!battleMcallOverlay) return false;
    const { raw, layout, event, centerX, centerY, frameIndex } = battleMcallOverlay;
    battleMcallCanvas = context.canvas;
    const imageOffset = layout.image_offsets[event.image];
    const pixelCount = layout.width * layout.height;
    if (imageOffset === undefined || imageOffset + pixelCount > raw.length) {
      return false;
    }
    const left = clientX + Math.trunc(centerX - layout.width / 2 + event.x);
    const top = clientY + Math.trunc(centerY - layout.height / 2 + event.y);
    const clipLeft = Math.max(clientX, left);
    const clipTop = Math.max(clientY + battleViewTop(engine), top);
    const clipRight = Math.min(
      clientX + battleViewWidth(engine),
      left + layout.width,
    );
    const clipBottom = Math.min(
      clientY + battleViewTop(engine) + battleViewHeight(engine),
      top + layout.height,
    );
    const clipWidth = clipRight - clipLeft;
    const clipHeight = clipBottom - clipTop;
    if (clipWidth <= 0 || clipHeight <= 0) return false;

    const alternateOffset = layout.palette_offsets[event.palette];
    const alternate = event.palette === 255 || alternateOffset === undefined ||
      alternateOffset + 0x300 > raw.length
      ? undefined
      : raw.subarray(alternateOffset, alternateOffset + 0x300);
    const primary = raw.subarray(imageOffset, imageOffset + pixelCount);
    const destinationRegion = canvasPaletteIndices(
      context, clipLeft, clipTop, clipWidth, clipHeight,
    );
    const destination = new Uint8Array(pixelCount);
    for (let row = 0; row < clipHeight; row += 1) {
      const destinationOffset =
        (clipTop - top + row) * layout.width + clipLeft - left;
      destination.set(
        destinationRegion.subarray(row * clipWidth, (row + 1) * clipWidth),
        destinationOffset,
      );
    }

    let output = primary;
    if (event.mask_mode === 0) {
      if (event.mask_or_blend !== 0 || alternate !== undefined) {
        output = blendNativeIndexedPixels({
          width: layout.width,
          height: layout.height,
          source: primary,
          destination,
          palette: alternate ?? activePalette,
          destinationPalette: activePalette,
          lookup: activePaletteLookup,
          opacity: 4,
          sampleOpacity: event.mask_or_blend,
        });
      }
    } else {
      const maskOffset = layout.mask_offsets[event.mask_or_blend];
      if (maskOffset === undefined || maskOffset + pixelCount > raw.length) {
        return false;
      }
      output = blendNativeMaskedIndexedPixels({
        width: layout.width,
        height: layout.height,
        source: primary,
        mask: raw.subarray(maskOffset, maskOffset + pixelCount),
        destination,
        palette: alternate ?? activePalette,
        destinationPalette: activePalette,
        lookup: activePaletteLookup,
        opacity: event.strength,
      });
    }

    const visible = new Uint8Array(clipWidth * clipHeight);
    let visiblePixels = 0;
    for (let row = 0; row < clipHeight; row += 1) {
      const offset = (clipTop - top + row) * layout.width + clipLeft - left;
      visible.set(output.subarray(offset, offset + clipWidth), row * clipWidth);
    }
    for (let pixel = 0; pixel < visible.length; pixel += 1) {
      if (visible[pixel] !== 0) visiblePixels += 1;
    }
    context.drawImage(
      indexedCanvas(visible, clipWidth, clipHeight, activePalette, -1),
      clipLeft,
      clipTop,
    );
    context.canvas.dataset.battleMcallIndex = layout.file.slice(5, 7).replace(/^0/, '');
    context.canvas.dataset.battleMcallFrame = String(event.image);
    context.canvas.dataset.battleMcallFrames = String(frameIndex + 1);
    context.canvas.dataset.battleMcallActive = '1';
    context.canvas.dataset.battleMcallPixels = String(visiblePixels);
    return true;
  };
  const waitForPlaybackDeadline = (deadlineMs) => new Promise((resolve) => {
    const tick = () => {
      if (nativePlaybackNowMs() >= deadlineMs) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const playBattleMcallRequest = async (request, onSound) => {
    const index = request.index;
    if (!Number.isInteger(index) || index < 0 || index > 8) return false;
    if (request.kind === 1) return prepareBattleMcall(index);
    if (request.kind !== 2) return false;
    await ensureBattleMcallLayouts();
    const raw = battleMcallResources.get(index);
    const fileName = `Mcall${String(index).padStart(2, '0')}.e5`;
    const layout = battleMcallLayouts.find((row) => row.file === fileName);
    if (!raw || !layout) return false;
    const centerX = request.x * BATTLE_TILE -
      engine._cc_engine_story_battle_camera_x() + BATTLE_TILE / 2;
    const centerY = battleViewTop(engine) + request.y * BATTLE_TILE -
      engine._cc_engine_story_battle_camera_y() + BATTLE_TILE / 2;
    let previousTick = Math.trunc(nativePlaybackNowMs() / 50);
    try {
      for (let frameIndex = 0; frameIndex < layout.timeline.length; frameIndex += 1) {
        const event = layout.timeline[frameIndex];
        battleMcallOverlay = {
          raw, layout, event, centerX, centerY, frameIndex,
        };
        if (
          ((frameIndex === 0 && event.control !== 2) || event.control === 3) &&
          onSound
        ) {
          onSound(layout.extra & 0xff);
        }
        const ticks = Math.max(1, Math.trunc(layout.interval / 50));
        previousTick += ticks;
        await waitForPlaybackDeadline(previousTick * 50);
      }
      // 0x421879 waits four additional native ticks after 0x403014 returns.
      previousTick += 4;
      await waitForPlaybackDeadline(previousTick * 50);
      return true;
    } finally {
      battleMcallOverlay = null;
      if (battleMcallCanvas) battleMcallCanvas.dataset.battleMcallActive = '0';
    }
  };
  const strategyRangeFrame = (kind, index) => {
    const source = kind === 'hit'
      ? actionMenu?.strategy?.hitareas
      : actionMenu?.strategy?.effareas;
    const raw = source?.get(index);
    if (!raw) return null;
    const key = `${activePaletteRevision}:${kind}:${index}`;
    let canvas = strategyRangeFrameCache.get(key);
    if (!canvas) {
      canvas = indexedCanvas(raw, 64, 64, activePalette, -1);
      strategyRangeFrameCache.set(key, canvas);
    }
    return canvas;
  };
  const scrollUnitInfoPage = (direction) => {
    if (direction === 0 || engine._cc_engine_native_dialog_resource() !== 166 ||
        engine._cc_engine_unit_info_page() !== 2) {
      return false;
    }
    const slot = engine._cc_engine_unit_info_actor_slot();
    const count = engine._cc_engine_unit_info_strategy_count(slot);
    const maximum = Math.max(0, count - 12);
    const state = unitInfoAssets.pageScroll;
    const current = state.get(200) ?? 0;
    state.set(200, Math.min(maximum, Math.max(0, current + Math.sign(direction))));
    return true;
  };
  if (engine._cc_engine_story_scene_ready()) {
    await ensureSceneBackground(
      engine._cc_engine_story_scene_mode(),
      engine._cc_engine_story_pmap_resource(),
    );
  }
  return {
    get palette() {
      return activePalette;
    },
    get nativeScenePalette() {
      return nativeScenePalette;
    },
    scrollUnitInfoPage,
    nativeDialogs: {
      versionInfoClient,
      versionInfoCaptionActive,
      versionInfoCaptionInactive,
      environmentActive,
      environmentInactive,
      environmentClient,
      environmentCheckboxUnchecked,
      unitInfoCaptionActive,
      rosterCaptionActive,
      rosterCaptionInactive,
      rosterOverviewButton,
      environmentCheckboxDiff,
      environmentRadioDiff,
      saveLoad,
      saveSave,
      saveConfirm,
      saveNotice,
      saveConfirmClient,
      saveNoticeClient,
      itemOverviewWindow,
      terrainOverviewWindow,
      treasureCatalogWindow,
      terrainMovement,
      terrainIcons,
      terrainNames,
      itemCatalog,
      itemDescriptions,
      treasureCatalog,
      itemIcons,
      saveListPattern: systemFacePattern,
      saveListSurfaces: new Map(),
      unusedSaveDescription,
      dialogGbkCodes,
      templates: nativeDialogTemplates,
      unitInfo: unitInfoAssets,
    },
    nativeMenu: {
      popups: nativeMenuPopups,
      hoverPatches: nativeMenuHoverPatches,
    },
    get background() {
      return sceneBackgroundCanvas;
    },
    get backgroundSelection() {
      return sceneBackgroundSelection ? { ...sceneBackgroundSelection } : null;
    },
    ensureSceneBackground,
    get battleMap() {
      return battleMap;
    },
    get battleMapId() {
      return battleMapId;
    },
    get battleTerrain() {
      return battleTerrain;
    },
    get smallMap() {
      return smallMap;
    },
    get smallMapId() {
      return smallMapId;
    },
    get battleMapNames() {
      return battleMapNames;
    },
    nativePaletteColor(index) {
      return nativePaletteRgb(activePalette, index);
    },
    strategyRangeFrame,
    ensureSmallMap,
    get battlePhaseTransition() {
      return battlePhaseTransition;
    },
    get battleEntryTitle() {
      return battleEntryTitle;
    },
    get battleEntryTitlePending() {
      return battleEntryTitlePending;
    },
    get battlePhaseTextCache() {
      return battlePhaseTextCache;
    },
    battlePhaseTextMask(text, height) {
      const key = `${height}:${text}`;
      let mask = battlePhaseTextMaskCache.get(key);
      if (!mask) {
        mask = makeBattlePhaseTextMask(
          text, height, phaseFonts, titleFont, phaseGbkCodes,
        );
        battlePhaseTextMaskCache.set(key, mask);
      }
      return mask;
    },
    battlePhaseGbkMask(bytes, height) {
      const key = `${height}:gbk:${Array.from(bytes).join(',')}`;
      let mask = battlePhaseTextMaskCache.get(key);
      if (!mask) {
        mask = makeRawBattlePhaseTextMask(
          bytes, height, phaseFonts, titleFont,
        );
        battlePhaseTextMaskCache.set(key, mask);
      }
      return mask;
    },
    battleConditionMask(bytes, height) {
      const key = `${height}:gbk:${Array.from(bytes).join(',')}`;
      let mask = battleConditionMaskCache.get(key);
      if (!mask) {
        const font = conditionFonts.get(height);
        if (!font) throw new RangeError(`Unsupported victory-panel height ${height}`);
        mask = makeRawGlyphTextMask(bytes, font);
        mask.cacheKey = key;
        battleConditionMaskCache.set(key, mask);
      }
      return mask;
    },
    battleConditionImage(mask, color) {
      const key = `${mask.cacheKey}:${color}`;
      let image = battleConditionImageCache.get(key);
      if (!image) {
        image = battlePhaseMaskCanvas(mask, color);
        battleConditionImageCache.set(key, image);
      }
      return image;
    },
    setBattlePhaseTransition(value) {
      battlePhaseTransition = value;
    },
    setBattleEntryTitle(value) {
      battleEntryTitle = value;
    },
    setBattleEntryTitlePending(value) {
      battleEntryTitlePending = Boolean(value);
    },
    drawBattleOpeningBanner(context, engine, clientX, clientY) {
      if (!engine._cc_engine_story_battle_opening_active()) return false;
      const pointer = engine._cc_engine_story_battle_opening_text();
      const size = engine._cc_engine_story_battle_opening_text_size();
      const raw = engine.HEAPU8.slice(pointer, pointer + size);
      const viewX = clientX;
      const viewY = clientY + battleViewTop(engine);
      context.save();
      context.beginPath();
      context.rect(viewX, viewY, battleViewWidth(engine), battleViewHeight(engine));
      context.clip();
      // 0x451CEA installs the native alternating 0x1F overlay before the
      // paired edge columns and final top-to-bottom rows reveal the view.
      const overlay = nativePaletteRgb(activePalette, 0x1f);
      context.fillStyle = battleConditionPattern(context, overlay);
      context.fillRect(viewX, viewY, battleViewWidth(engine), battleViewHeight(engine));

      // 0x41ECF8 advances the shared client rectangle by 2 then 1 pixels for
      // the 0x18/0x15 passes. The final 0x41E9B4 bitmap starts at (3,3).
      const cacheKey = `opening:${Array.from(raw).join(',')}`;
      let mask = battleOpeningMaskCache.get(cacheKey);
      if (!mask) {
        mask = makeRawGlyphTextMask(raw, openingFont);
        mask.cacheKey = cacheKey;
        battleOpeningMaskCache.set(cacheKey, mask);
      }
      const x = viewX + Math.trunc((battleViewWidth(engine) - mask.width) / 2);
      const y = viewY + Math.trunc((battleViewHeight(engine) - mask.height) / 2);
      for (const [paletteIndex, offset] of [[0x18, 2], [0x15, 3], [0x12, 3]]) {
        const rgb = nativePaletteRgb(activePalette, paletteIndex);
        context.drawImage(
          this.battleConditionImage(mask, `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`),
          x + offset,
          y + offset,
        );
      }
      context.restore();
      return true;
    },
    drawBattleNotice(context, engine, clientX, clientY) {
      if (engine._cc_engine_story_battle_notice_active() === 0) return false;
      const pointer = engine._cc_engine_story_battle_notice_text();
      const size = engine._cc_engine_story_battle_notice_text_size();
      const raw = engine.HEAPU8.slice(pointer, pointer + size);

      // 0x42F433 derives the surface from the half-rounded byte length. The
      // panel is always one 0x30-pixel tile high; the small initial offset
      // centres the remainder of the native 3-column grouping.
      const characters = Math.ceil(size / 2);
      const remainder = characters % 3;
      const groups = Math.max(
        2,
        Math.trunc(characters / 3) + (remainder === 2 ? 2 : 1),
      );
      const textOffset = remainder === 0 ? 0x18 : remainder === 1 ? 0x10 : 0x20;
      const panelWidth = groups * 0x30;
      const originY = clientY + battleViewTop(engine);
      const panelX = clientX + Math.trunc((battleViewWidth(engine) - panelWidth) / 2);
      const panelY = originY + Math.trunc(battleViewHeight(engine) / 2 - 0x30);
      drawPanel(context, this, panelX, panelY, panelWidth, 0x30);

      const font = conditionFonts.get(32);
      const rgb = nativePaletteRgb(activePalette, 0xac);
      drawGlyphBytes(
        context, font, raw, panelX + textOffset, panelY + 0x10,
        `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`,
        Math.max(0, panelWidth - textOffset), 8, 32,
      );
      return true;
    },
    drawDuel(context, engine, clientX, clientY) {
      if (engine._cc_engine_story_duel_active() === 0) return false;
      ensureDuelLogoResource();
      // 0x4495F8 reads viewport +0x14/+0x18 through 0x455E44/0x455E6B.
      // Those fields are tile counts, so the native 624x384 controller is
      // centred inside mapWidth*48 and mapHeight*48, not a fixed 640x400.
      const viewWidth = Math.max(0, engine._cc_engine_story_battle_width() * BATTLE_TILE) || 640;
      const viewHeight = Math.max(0, engine._cc_engine_story_battle_height() * BATTLE_TILE) || 400;
      const left = clientX + Math.trunc(viewWidth / 2) - 0x138;
      const top = clientY + battleViewTop(engine) + Math.trunc(viewHeight / 2) - 0x88;
      const right = left + 0x270;
      const bottom = top + 0x180;
      const phase = engine._cc_engine_story_duel_phase();
      const remaining = engine._cc_engine_story_duel_remaining_ms();
      const openingElapsed = phase === 1 ? Math.max(0, 0x7d * 50 - remaining) : 0x7d * 50;
      const showLeft = phase >= 2 || openingElapsed >= 10 * 50;
      const showCenter = phase >= 2 || openingElapsed >= (10 + 0x14) * 50;
      const showRight = phase >= 2 || openingElapsed >= (10 + 0x14 + 0x14) * 50;
      const logo = phase >= 2 ? duelLogoCanvasFor(activePalette) : null;

      context.save();
      context.beginPath();
      context.rect(left, top, 0x270, 0x180);
      context.clip();
      if (logo) context.drawImage(logo, left, top);
      drawDuelBorder(context, activePalette, left, top, right, bottom, phase >= 2);

      const textPanelRects = [];
      for (let side = 0; side < 2; side += 1) {
        const shown = side === 0 ? showLeft : showRight;
        if (!shown) continue;
        const portraitIndex = engine._cc_engine_story_duel_portrait(side);
        const face = this.faces.get(portraitIndex);
        if (face) {
          if (!portraitCache.has(portraitIndex)) {
            portraitCache.set(
              portraitIndex, portraitCanvas(face, activePortraitPalette),
            );
          }
          context.drawImage(
            portraitCache.get(portraitIndex),
            left + (side === 0 ? 0x18 : 0x218),
            top + (side === 0 ? 0x18 : 0x118),
            0x40,
            0x50,
          );
        }
        const name = duelNameBytes(engine, side);
        const nameWidth = Math.max(0x40, name.length * 0x20);
        const plateX = side === 0 ? left + 0x78 : left + 0x1f8 - nameWidth;
        const plateY = side === 0 ? top + 0x20 : top + 0x120;
        // 0x443773's mode-zero branch invokes 0x41ECF8 four times with the
        // exact native palette/inset pairs. These are text outline passes, not
        // rectangular border strokes.
        const nameLayers = side === 0 ? DUEL_NAME_LAYERS : DUEL_NAME_LAYERS_RIGHT;
        for (const [paletteIndex, inset] of nameLayers) {
          const nameRgb = nativePaletteRgb(activePalette, paletteIndex);
          drawGlyphBytes(
            context, this.nameFont, name,
            plateX + inset, plateY + inset,
            `rgb(${nameRgb[0]},${nameRgb[1]},${nameRgb[2]})`,
            Math.max(0, nameWidth - inset * 2),
            this.nameFont.cellWidth, 16, 4,
          );
        }

        const pointer = engine._cc_engine_story_duel_text(side);
        const size = engine._cc_engine_story_duel_text_size(side);
        const raw = engine.HEAPU8.slice(pointer, pointer + size);
        // 0x4431AF uses fixed pane origins from 0x4495F8, independent of
        // the measured name rectangle: +0x78/+0x20 on the left and
        // +0xB8/+0x120 on the right. Its 0x130-wide frame leaves a 0x120
        // text area after the leading 0x10 pixel strip.
        const textBaseX = left + (side === 0 ? 0x78 : 0xb8);
        const textBaseY = top + (side === 0 ? 0x20 : 0x120);
        const textX = textBaseX + 0x10;
        const textY = textBaseY + 5;
        // The non-empty branch of 0x4431AF paints the 0x120x0x40 windowed
        // surface between the two 0x10x0x40 MARK.E5 caps. The small tail is
        // the matching 0x198C0/0x199C0 resource at +0x18 from the pane top.
        if (raw.length !== 0) {
          textPanelRects.push(
            `${textBaseX - left},${textBaseY - top},0x120,0x40`,
          );
          drawPanel(context, this, textBaseX + 0x10, textBaseY, 0x120, 0x40);
          context.drawImage(this.leftCap, textBaseX, textBaseY);
          context.drawImage(this.rightCap, textBaseX + 0x130, textBaseY);
          context.drawImage(
            side === 0 ? this.tailLeft : this.tailRight,
            side === 0 ? textBaseX - 0x10 : textBaseX + 0x140,
            textBaseY + 0x18,
          );
        }
        const paragraphStart = Math.max(
          0, engine._cc_engine_story_duel_text_paragraph_start(side),
        );
        const visibleLength = Math.max(
          0, engine._cc_engine_story_duel_text_visible_length(side),
        );
        const visibleEnd = Math.min(raw.length, paragraphStart + visibleLength);
        const visible = raw.subarray(paragraphStart, visibleEnd);
        const textRgb = nativePaletteRgb(activePalette, 0x1f);
        if (visible.length !== 0) {
          drawGlyphBytes(
            context, this.dialogFont, visible, textX, textY,
            `rgb(${textRgb[0]},${textRgb[1]},${textRgb[2]})`,
            0x120, this.dialogFont.cellWidth, 20,
          );
        }
      }

      if (showCenter) {
        // 0x443534 draws DAT_0048E0EC (VS) through the native -64x32 font:
        // palette 0x1F/0x18/0x15 at offsets 3/2/1, then a palette-0x12 pass.
        const centerX = left + Math.trunc(0x270 / 2) - 0x20;
        const centerY = top + Math.trunc(0x180 / 2) - 0x20;
        const centerText = asciiBytes('VS');
        for (const [paletteIndex, inset] of [[0x1f, 3], [0x18, 2], [0x15, 1]]) {
          const color = nativePaletteRgb(activePalette, paletteIndex);
          drawGlyphBytes(
            context, this.nameFont, centerText,
            centerX + inset, centerY + inset,
            `rgb(${color[0]},${color[1]},${color[2]})`,
            0x40 - inset, this.nameFont.cellWidth, 16, 4,
          );
        }
        const finalColor = nativePaletteRgb(activePalette, 0x12);
        drawGlyphBytes(
          context, this.nameFont, centerText, centerX, centerY,
          `rgb(${finalColor[0]},${finalColor[1]},${finalColor[2]})`,
          0x40, this.nameFont.cellWidth, 16, 4,
        );
      }
      context.restore();
      context.canvas.dataset.storyDuelWindow = [
        left - clientX, top - clientY - battleViewTop(engine), 0x270, 0x180,
      ].join(',');
      context.canvas.dataset.storyDuelPhase = String(phase);
      context.canvas.dataset.storyDuelLogo = logo ? '1' : duelLogoIndices === null ? 'pending' : '0';
      context.canvas.dataset.storyDuelStages = [
        showLeft ? 1 : 0, showCenter ? 1 : 0, showRight ? 1 : 0, logo ? 1 : 0,
      ].join('');
      context.canvas.dataset.storyDuelPortraits = [
        `${0x18},${0x18}`, `${0x218},${0x118}`,
      ].join(';');
      context.canvas.dataset.storyDuelNameLayers = [
        DUEL_NAME_LAYERS.map(([paletteIndex, inset]) => `${paletteIndex}:${inset}`).join(','),
        DUEL_NAME_LAYERS_RIGHT.map(([paletteIndex, inset]) => `${paletteIndex}:${inset}`).join(','),
      ].join(';');
      context.canvas.dataset.storyDuelCenter = '31:3,24:2,21:1,18:0:VS';
      context.canvas.dataset.storyDuelTextPages = [
        `${engine._cc_engine_story_duel_text_paragraph_start(0)}:${engine._cc_engine_story_duel_text_visible_length(0)}`,
        `${engine._cc_engine_story_duel_text_paragraph_start(1)}:${engine._cc_engine_story_duel_text_visible_length(1)}`,
      ].join(';');
      context.canvas.dataset.storyDuelTextPanels = textPanelRects.join(';');
      return true;
    },
    drawChapterBanner(context, engine, clientX, clientY) {
      if (!engine._cc_engine_story_chapter_banner_active()) return false;
      const phase = engine._cc_engine_story_chapter_banner_phase();
      let text;
      if (phase === 0) {
        text = engine.UTF8ToString(engine._cc_engine_story_chapter_banner_label());
      } else {
        const pointer = engine._cc_engine_story_chapter_banner_text();
        const size = engine._cc_engine_story_chapter_banner_text_size();
        text = new TextDecoder('gbk').decode(
          engine.HEAPU8.subarray(pointer, pointer + size),
        );
      }
      if (!text) return false;
      const mask = makeBattlePhaseTextMask(
        text, 0x40, phaseFonts, titleFont, phaseGbkCodes,
      );
      const x = clientX + Math.trunc((battleViewWidth(engine) - mask.width) / 2);
      const y = clientY + battleViewTop(engine) +
        Math.trunc((battleViewHeight(engine) - mask.height) / 2);
      // 0x40B940 draws the same 64-pixel mask with native palette entries
      // 0x18/0x15/0x12 at offsets 2/1/0. NativePaletteRgb retains the exact
      // Pmpalet order instead of approximating the banner colours in CSS.
      for (const [paletteIndex, offset] of [[0x18, 2], [0x15, 1], [0x12, 0]]) {
        const color = nativePaletteRgb(activePalette, paletteIndex);
        context.drawImage(
          battlePhaseMaskCanvas(
            mask, `rgb(${color[0]},${color[1]},${color[2]})`,
          ),
          x + offset,
          y + offset,
        );
      }
      return true;
    },
    drawBattleCondition(context, engine, clientX, clientY) {
      if (!engine._cc_engine_story_battle_condition_visible()) return false;
      const viewX = clientX;
      const viewY = clientY + battleViewTop(engine);
      context.save();
      context.beginPath();
      context.rect(viewX, viewY, battleViewWidth(engine), battleViewHeight(engine));
      context.clip();
      // 0x451CEA installs the 48x48 alternating 0x1F mask used by the native
      // victory-condition panel before the battlefield strips are redrawn.
      const overlay = nativePaletteRgb(activePalette, 0x1f);
      context.fillStyle = battleConditionPattern(context, overlay);
      context.fillRect(viewX, viewY, battleViewWidth(engine), battleViewHeight(engine));

      const rowCount = engine._cc_engine_story_battle_condition_row_count();
      for (let index = 0; index < rowCount; index += 1) {
        const pointer = engine._cc_engine_story_battle_condition_row_text(index);
        const size = engine._cc_engine_story_battle_condition_row_text_size(index);
        const raw = engine.HEAPU8.slice(pointer, pointer + size);
        const height = engine._cc_engine_story_battle_condition_row_height(index);
        const role = engine._cc_engine_story_battle_condition_row_role(index);
        const colors = role === 0
          ? [0x2a, 0x28, 0x12]
          : role === 1
            ? [0x18, 0x15, 0x12]
            : [0x1f, 0x18, 0x12];
        const rowX = engine._cc_engine_story_battle_condition_row_x(index);
        const rowY = engine._cc_engine_story_battle_condition_row_y(index);
        const mask = this.battleConditionMask(raw, height);
        const x = clientX + rowX;
        // 0x41E9B4 vertically centers the measured native text bitmap in the
        // font-sized rectangle. The captured atlas contains the full font
        // cell, so battleConditionMask removes its leading rows first.
        const y = viewY + rowY + Math.trunc((height - mask.height) / 2);
        for (let layer = 0; layer < 3; layer += 1) {
          const rgb = nativePaletteRgb(activePalette, colors[layer]);
          const color = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
          const offset = 2 - layer;
          context.drawImage(
            this.battleConditionImage(mask, color),
            x + offset,
            y + offset,
          );
        }
      }
      context.restore();
      return true;
    },
    prepareBattleEntryTitle,
    ensureBattleCommonResources,
    drawBattleWeather,
    drawBattleMeffOverlay,
    drawBattleMcallOverlay,
    playBattleMcallRequest,
    playBattleMeffClipAtViewportCenter,
    get actionMenu() {
      return actionMenu;
    },
    ensureBattleResources,
    get panelTile() {
      return getSceneDerivedAssets().panelTile;
    },
    get choiceTile() {
      return getSceneDerivedAssets().choiceTile;
    },
    get tailRight() {
      return getSceneDerivedAssets().tailRight;
    },
    get tailLeft() {
      return getSceneDerivedAssets().tailLeft;
    },
    get leftCap() {
      return getSceneDerivedAssets().leftCap;
    },
    get rightCap() {
      return getSceneDerivedAssets().rightCap;
    },
    get dialogueMarkerFacing() {
      return getSceneDerivedAssets().dialogueMarkerFacing;
    },
    get dialogueMarkerOther() {
      return getSceneDerivedAssets().dialogueMarkerOther;
    },
    get battleTextPointerHorizontal() {
      return getSceneDerivedAssets().battleTextPointerHorizontal;
    },
    get battleTextPointerVertical() {
      return getSceneDerivedAssets().battleTextPointerVertical;
    },
    faces: new Map(portraits.faces.map((face) => [face.index, face])),
    get portraitPalette() {
      return activePortraitPalette;
    },
    portraitCache,
    dialogFont: makeGlyphFont(dialogGlyphs),
    nameFont: makeGlyphFont(nameGlyphs),
    get nativeClassNames() {
      return nativeClassNamesByRaw;
    },
    ensureNativeClassNames,
    partySetup: {
      ensure: ensurePartySetup,
      ready() {
        return partySetupLoaded;
      },
      get template() {
        return partySetupTemplate;
      },
      get font() {
        return partySetupFont;
      },
      get classNames() {
        return partyClassNamesByRaw;
      },
      get equipment() {
        return partyEquipmentById;
      },
      get classMovement() {
        return partyClassMovementById;
      },
      roster() {
        return partySetupCanvas('roster', partyRosterBytes, 400, 296, -1);
      },
      selected() {
        return partySetupCanvas('selected', partySelectedBytes, 400, 128, -1);
      },
      slotBackground(index) {
        const bytes = partySlotBytes.get(index);
        return bytes ? partySetupCanvas(`slot:${index}`, bytes, 50, 50, 0) : null;
      },
      card(visiblePosition) {
        const bytes = partyCardBytes.get(visiblePosition);
        return bytes ? partySetupCanvas(`card:${visiblePosition}`, bytes, 56, 64, -1) : null;
      },
      candidateRecord(engine, candidate) {
        return partySetupCandidateRecord(engine, candidate);
      },
      movementFrame(record, darkened) {
        return record ? partySetupMovementFrame(record, darkened) : null;
      },
      unitMovementResource(engine, unitId, actorSlot) {
        const record = partySetupCharacterRecord(engine, unitId);
        return nativeBattleUnitMovementResource(
          record,
          actorSlot,
          actorSlot >= 0
            ? engine._cc_engine_story_battle_actor_native_byte(actorSlot, 5)
            : -1,
          engine._cc_engine_story_scene_mode() === 3,
        );
      },
      unitMovementFrame(engine, unitId, darkened, actorSlot = -1) {
        const record = partySetupCharacterRecord(engine, unitId);
        return partySetupMovementFrame(record, darkened, {
          actorSlot,
          actorCategory: actorSlot >= 0
            ? engine._cc_engine_story_battle_actor_native_byte(actorSlot, 5)
            : -1,
          battleMode: engine._cc_engine_story_scene_mode() === 3,
        });
      },
      candidateSprite(record, visiblePosition, darkened, selected) {
        return partySetupCandidateSprite(
          record, visiblePosition, darkened, selected,
        );
      },
      portrait(index) {
        const face = portraits.faces.find((row) => row.index === index);
        if (!face) return null;
        if (!portraitCache.has(index)) {
          portraitCache.set(index, portraitCanvas(face, activePortraitPalette));
        }
        return portraitCache.get(index);
      },
      progressBrush(offset, width, height) {
        return partySetupProgressBrush(offset, width, height);
      },
      metrics(record) {
        return partySetupMetrics(record, partyEquipmentById, partyClassMovementById);
      },
    },
    targetPanel: {
      characters: new Map(targetPanelData.characters.map((row) => [row.id, hexBytes(row.raw)])),
      classes: new Map(targetPanelData.classes.map((row) => [row.classId, hexBytes(row.raw)])),
      terrains: terrainNames,
      get resources() {
        return getSceneDerivedAssets().targetPanelResources;
      },
    },
    get targetResultFrame() {
      return targetResultFrame;
    },
    set targetResultFrame(value) {
      targetResultFrame = value;
    },
    getActorBank,
    getBattleActorBank,
    getBattleAttackFrame(resource, bank, frame, flashStages) {
      if (!attackContainer) return null;
      const key = `${resource}:${bank}:${frame}:${flashStages.join(',')}`;
      if (!attackFrameCache.has(key)) {
        const raw = readE5Resource(attackContainer, resource);
        const offset = ((bank & 3) * 4 + (frame & 3)) * 64 * 64;
        const canvas = indexedSpriteCanvas(
          raw, offset, 64, 64, activePalette, activePaletteLookup, flashStages, false,
        );
        if (!canvas) return null;
        attackFrameCache.set(key, canvas);
      }
      return attackFrameCache.get(key);
    },
    getBattleSpecialFrame(resource, frame, flashStages, critical) {
      if (!specialContainer) return null;
      const key = `${resource}:${frame}:${flashStages.join(',')}:${critical ? 1 : 0}`;
      if (!specialFrameCache.has(key)) {
        const raw = readE5Resource(specialContainer, resource);
        const canvas = indexedSpriteCanvas(
          raw, frame * BATTLE_TILE * BATTLE_TILE,
          BATTLE_TILE, BATTLE_TILE, activePalette, activePaletteLookup,
          flashStages, critical,
        );
        if (!canvas) return null;
        specialFrameCache.set(key, canvas);
      }
      return specialFrameCache.get(key);
    },
    getBattleSpecialPixels(resource) {
      return specialContainer ? readE5Resource(specialContainer, resource) : null;
    },
    getBattleRewardItemIcon(itemId) {
      if (!itemContainer) return null;
      const key = `reward-icon:${itemId}`;
      if (!battleActorBankCache.has(key)) {
        const pixels = readE5Resource(itemContainer, itemId);
        if (pixels.length !== 32 * 32) return null;
        battleActorBankCache.set(
          key,
          indexedCanvas(pixels, 32, 32, activePalette, 0),
        );
      }
      return battleActorBankCache.get(key);
    },
    get paletteLookup() {
      return activePaletteLookup;
    },
    get moveHatch() {
      return getSceneDerivedAssets().moveHatch;
    },
    get scriptFlashHatch() {
      return getSceneDerivedAssets().scriptFlashHatch;
    },
    get attackCursor() {
      return getSceneDerivedAssets().attackCursor;
    },
    get hoverCursor() {
      return getSceneDerivedAssets().hoverCursor;
    },
    get toolbar() {
      return getSceneDerivedAssets().toolbar;
    },
  };
}

function drawBattlePhaseText(
  context, scene, label, x, y, height, color, offset,
) {
  const cacheKey = `${label}:${height}:${color}`;
  let mask = scene.battlePhaseTextCache?.get(cacheKey);
  if (!mask) {
    const textMask = scene.battlePhaseTextMask(label, height);
    mask = battlePhaseMaskCanvas(textMask, color);
    scene.battlePhaseTextCache?.set(cacheKey, mask);
  }
  context.drawImage(mask, x + offset, y + offset);
  return mask;
}

function battlePhaseHatch(context, color) {
  let pattern = BATTLE_PHASE_HATCH_CACHE.get(color);
  if (pattern) return pattern;
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 2;
  const patternContext = canvas.getContext('2d');
  patternContext.fillStyle = color;
  patternContext.fillRect(0, 0, 1, 1);
  patternContext.fillRect(1, 1, 1, 1);
  pattern = context.createPattern(canvas, 'repeat');
  BATTLE_PHASE_HATCH_CACHE.set(color, pattern);
  return pattern;
}

function drawBattlePhaseTransition(
  context, engine, scene, clientX, clientY,
) {
  const transition = scene.battlePhaseTransition;
  if (!transition || transition.revealed.size === 0) return;
  let first = transition.columns;
  let last = -1;
  for (const column of transition.revealed) {
    first = Math.min(first, column);
    last = Math.max(last, column);
  }
  if (last < first) return;
  const left = clientX + first * BATTLE_TILE;
  const width = (last - first + 1) * BATTLE_TILE;
  context.save();
  context.beginPath();
  context.rect(left, clientY + battleViewTop(engine), width, transition.rows * BATTLE_TILE);
  context.clip();
  if (!transition.clearing) {
    context.fillStyle = battlePhaseHatch(
      context,
      paletteColor(scene, transition.hatchColor),
    );
    context.fillRect(left, clientY + battleViewTop(engine), width, transition.rows * BATTLE_TILE);
  }
  if (transition.showPhaseText) {
    const phaseLabel = transition.side === 1 ? '敌方行动' : '我方行动';
    const phaseHeight = transition.phaseTextSize ?? 48;
    const clientHeight = transition.clientHeight ?? battleViewHeight(engine);
    const phaseX = (battleViewWidth(engine) - scene.battlePhaseTextMask(
      phaseLabel, phaseHeight,
    ).width) / 2;
    // 0x41E9B4 centers the phase mask in the complete client rectangle.
    const phaseY = (clientHeight - phaseHeight) / 2;
    const phaseLayers = transition.side === 1
      ? [[0x3a, 2], [0x35, 1], [0x12, 0]]
      : [[0x2a, 2], [0x24, 1], [0x12, 0]];
    for (const [colorIndex, offset] of phaseLayers) {
      drawBattlePhaseText(
        context, scene, phaseLabel,
        clientX + phaseX, clientY + phaseY,
        phaseHeight, paletteColor(scene, colorIndex), offset,
      );
    }
    if (transition.showTurnText) {
      const turnLabel = transition.finalTurn
        ? '最终回合'
        : `第${String(transition.round & 0xff).padStart(2, ' ')}回合`;
      // 0x44AC28 advances the native client rect top by 0x10 + 2*fontHeight
      // before centering the turn label in the remaining full-client rect.
      const turnTop = 0x10 + phaseHeight * 2;
      const turnMask = scene.battlePhaseTextMask(turnLabel, phaseHeight);
      const turnX = (battleViewWidth(engine) - turnMask.width) / 2;
      const turnY = (turnTop + clientHeight - phaseHeight) / 2;
      for (const [colorIndex, offset] of [[0x1f, 2], [0x18, 1], [0x12, 0]]) {
        drawBattlePhaseText(
          context, scene, turnLabel,
          clientX + turnX, clientY + turnY,
          phaseHeight, paletteColor(scene, colorIndex), offset,
        );
      }
    }
  }
  context.restore();
  context.canvas.dataset.battlePhaseTransition = transition.clearing
    ? 'clear'
    : transition.showPhaseText ? 'hold' : 'reveal';
  context.canvas.dataset.battlePhaseTransitionColumns = String(
    transition.revealed.size,
  );
  context.canvas.dataset.battlePhaseTransitionSide = String(transition.side);
}

function fillPattern(context, pattern, x, y, width, height) {
  const brush = context.createPattern(pattern, 'repeat');
  brush.setTransform(new DOMMatrix().translate(x, y));
  context.fillStyle = brush;
  context.fillRect(x, y, width, height);
}

function drawBattleGbkText(
  context, scene, bytes, height, areaX, areaY, areaWidth, areaHeight,
  layers,
) {
  const textMask = scene.battlePhaseGbkMask(bytes, height);
  const x = areaX + Math.trunc((areaWidth - textMask.width) / 2);
  const y = areaY + Math.trunc((areaHeight - textMask.height) / 2);
  for (const [colorIndex, offset] of layers) {
    const key = `gbk:${height}:${colorIndex}:${Array.from(bytes).join(',')}`;
    let image = scene.battlePhaseTextCache?.get(key);
    if (!image) {
      image = battlePhaseMaskCanvas(textMask, paletteColor(scene, colorIndex));
      scene.battlePhaseTextCache?.set(key, image);
    }
    context.drawImage(image, x + offset, y + offset);
  }
}

function nativeRewardAmountBytes(amount) {
  const digits = String(amount >>> 0).padStart(5, ' ');
  return Uint8Array.from([
    ...NATIVE_REWARD_AMOUNT_GBK,
    0x20, 0x20, 0x20,
    ...asciiBytes(digits),
  ]);
}

function rewardItemNameBytes(engine, itemId) {
  const bytes = [];
  for (let offset = 0; offset < 0x15; offset += 1) {
    const value = engine._cc_engine_story_item_definition_byte(itemId, offset);
    if (value === 0) break;
    bytes.push(value);
  }
  return Uint8Array.from(bytes);
}

function drawBattleRewardItemCard(
  context, engine, scene, clientX, clientY, itemId, top,
) {
  const half = Math.trunc(battleViewWidth(engine) / 2);
  const left = half - 0x78;
  const right = half + 0x78;
  const originY = clientY + battleViewTop(engine);
  for (let tile = 0; tile < 5; tile += 1) {
    context.drawImage(scene.panelTile, clientX + left + tile * 0x30, originY + top);
  }
  for (let edge = 0; edge < 3; edge += 1) {
    context.fillStyle = paletteColor(scene, edge * 2 + 0x83);
    context.fillRect(clientX + left + edge, originY + top + edge + 0x30,
      240 - edge * 2, 1);
    context.fillRect(clientX + right + edge, originY + top + edge,
      1, 0x32 - edge);
  }
  context.fillStyle = paletteColor(scene, 0x80);
  context.fillRect(clientX + left, originY + top - 1, 240, 1);
  context.fillRect(clientX + half - 0x79, originY + top - 1, 1, 0x31);
  const icon = scene.getBattleRewardItemIcon(itemId);
  if (icon) context.drawImage(icon, clientX + half - 0x68, originY + top + 8);
  const name = rewardItemNameBytes(engine, itemId);
  drawGlyphBytes(
    context, scene.nameFont, name,
    clientX + (Math.trunc(left / 8) + 10) * 8,
    originY + top + 0x10,
    'rgb(4,172,0)', 0x118, 8, 16,
  );
}

function drawBattleVictoryReward(context, engine, scene, clientX, clientY) {
  if (engine._cc_engine_story_victory_reward_visible() === 0) return false;
  const elapsed = engine._cc_engine_story_victory_reward_elapsed_ms();
  const duration = engine._cc_engine_story_victory_reward_duration_ms();
  const fullCampaign = engine._cc_engine_story_victory_reward_allow_drops() !== 0;
  const amount = engine._cc_engine_story_victory_reward_money();
  const itemIds = [0, 1, 2]
    .map((index) => engine._cc_engine_story_victory_reward_item_id(index))
    .filter((itemId) => itemId !== 0xff);
  const originY = clientY + battleViewTop(engine);
  const revealDuration = 220;
  const restoreDuration = 140;
  const stageElapsed = Math.max(0, elapsed - revealDuration);
  const restoreStarted = elapsed >= Math.max(0, duration - restoreDuration);

  context.save();
  context.beginPath();
  context.rect(clientX, originY, battleViewWidth(engine), battleViewHeight(engine));
  context.clip();
  context.imageSmoothingEnabled = false;

  if (elapsed < revealDuration) {
    const revealedColumns = Math.min(
      13, Math.ceil((elapsed / revealDuration) * 13),
    );
    context.fillStyle = battlePhaseHatch(context, paletteColor(scene, 0x1f));
    for (let column = 0; column < 13; column += 1) {
      let visible = column < revealedColumns;
      if (visible && revealedColumns < 13) {
        visible = column < Math.ceil(revealedColumns / 2) ||
          column >= 13 - Math.floor(revealedColumns / 2);
      }
      if (!visible) {
        context.fillRect(
          clientX + column * BATTLE_TILE, originY, BATTLE_TILE, battleViewHeight(engine),
        );
      }
    }
  }

  if (elapsed >= revealDuration) {
    const title = fullCampaign ? NATIVE_CAMPAIGN_END_GBK : NATIVE_BATTLE_END_GBK;
    drawBattleGbkText(
      context, scene, title, 48, clientX, originY,
      battleViewWidth(engine), battleViewHeight(engine),
      [[0x18, 2], [0x15, 1], [0x12, 0]],
    );
    if (stageElapsed >= 1000) {
      drawBattleGbkText(
        context, scene, nativeRewardAmountBytes(amount), 48,
        clientX, originY + 192, battleViewWidth(engine), battleViewHeight(engine) - 192,
        [[0xad, 2], [0x25, 1], [0x43, 0]],
      );
    }
  }

  if (!fullCampaign && itemIds.length > 0 && stageElapsed >= 5000) {
    drawBattleGbkText(
      context, scene, NATIVE_WAR_REWARDS_GBK, 48,
      clientX, originY, battleViewWidth(engine), 208,
      [[0x3a, 2], [0x37, 1], [0x12, 0]],
    );
    const firstTop = itemIds.length < 3 ? 248 : 152;
    const shown = Math.max(0, Math.min(
      itemIds.length, Math.floor((stageElapsed - 6000) / 1000) + 1,
    ));
    for (let index = 0; index < shown; index += 1) {
      drawBattleRewardItemCard(
        context, engine, scene, clientX, clientY, itemIds[index],
        firstTop + index * 0x60,
      );
    }
  }

  if (restoreStarted) {
    const rows = 8;
    const restoredRows = Math.min(
      rows, Math.floor(((elapsed - (duration - restoreDuration)) / restoreDuration) * rows),
    );
    context.fillStyle = battlePhaseHatch(context, paletteColor(scene, 0x1f));
    if (restoredRows < rows) {
      context.fillRect(
        clientX, originY, battleViewWidth(engine),
        (rows - restoredRows) * BATTLE_TILE,
      );
    }
  }
  context.restore();
  context.canvas.dataset.battleVictoryReward = '1';
  context.canvas.dataset.battleVictoryRewardElapsed = String(elapsed);
  context.canvas.dataset.battleVictoryRewardDuration = String(duration);
  context.canvas.dataset.battleVictoryRewardItems = itemIds.join(',');
  return true;
}

function drawStoryHeaderLabel(context, scene, engine, x, y, width, pointer, length) {
  if (!pointer || length <= 0) return;
  const bytes = readString(engine, pointer, length);
  const cellWidth = scene.nameFont.cellWidth;
  const units = nativeTextDisplayUnits(bytes);
  // 0x47650F/0x476612 use ((surfaceWidth / 8) - textUnits) >> 1 and a
  // one-pixel top offset. The captured 16px native GDI font is not a browser
  // font and the story surfaces have no outline.
  const textX = ((Math.trunc(width / 8) - units) >> 1) * cellWidth;
  context.save();
  context.beginPath();
  context.rect(x, y, width, 17);
  context.clip();
  drawGlyphBytes(
    context, scene.nameFont, bytes, x + textX, y + 1, '#f0f0f0',
    width, cellWidth, 16,
  );
  context.restore();
}

function drawStoryToolbar(context, engine, scene, x, y) {
  const toolbar = scene.toolbar;
  const toolbarWidth = engine._cc_engine_client_width();
  context.fillStyle = '#f0f0f0';
  context.fillRect(x, y, toolbarWidth, 40);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x, y, toolbarWidth, 1);
  context.fillStyle = '#ffffff';
  context.fillRect(x, y + 1, toolbarWidth, 1);
  context.fillRect(x, y + 4, 1, 1);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x + 270, y + 4, 1, 18);
  context.fillRect(x + 271, y + 4, 160, 1);
  context.fillRect(x + 447, y + 4, 1, 18);
  context.fillRect(x + 448, y + 4, 176, 1);
  context.fillStyle = '#ffffff';
  context.fillRect(x, y + 4, 1, 32);
  context.fillStyle = '#e3e3e3';
  context.fillRect(x + 1, y + 5, 1, 31);

  const buttonX = [3, 34, 65, 96, 135, 166, 197, 228];
  const disabled = engine._cc_engine_story_dialogue_visible() !== 0;
  const strip = disabled ? toolbar.disabledStrip : toolbar.strip;
  context.fillStyle = '#e3e3e3';
  for (const startX of buttonX) {
    context.fillRect(x + startX - 2, y + 5, 29, 1);
    context.fillRect(x + startX - 2, y + 5, 1, 31);
  }
  context.fillStyle = '#ffffff';
  for (const startX of buttonX) {
    context.fillRect(x + startX - 2, y + 4, 29, 1);
  }
  context.fillStyle = '#696969';
  for (const startX of buttonX) {
    context.fillRect(x + startX + 27, y + 4, 1, 1);
  }
  context.fillStyle = '#ffffff';
  context.fillRect(x + 132, y + 4, 1, 1);
  for (const edgeX of [31, 62, 93, 163, 194, 225, 431, 624]) {
    context.fillRect(x + edgeX, y + 4, 1, 1);
  }
  for (const startX of buttonX) {
    context.fillStyle = '#a0a0a0';
    context.fillRect(x + startX + 26, y + 5, 1, 32);
    context.fillStyle = '#696969';
    context.fillRect(x + startX + 27, y + 5, 1, 32);
    context.fillStyle = '#ffffff';
    context.fillRect(x + startX + 28, y + 5, 1, 32);
  }
  for (let index = 0; index < buttonX.length; index += 1) {
    if (disabled) {
      context.drawImage(strip, index * 25, 0, 25, 29, x + buttonX[index], y + 7, 25, 29);
    } else {
      context.drawImage(strip, index * 24, 0, 24, 28, x + buttonX[index] + 3, y + 7, 24, 28);
    }
  }
  context.fillStyle = '#a0a0a0';
  for (const lineX of [1, 32, 63, 94, 133, 164, 195, 226]) {
    context.fillRect(x + lineX, y + 36, 29, 1);
  }
  context.fillStyle = '#696969';
  context.fillRect(x, y + 37, 124, 1);
  context.fillRect(x + 132, y + 37, 124, 1);
  context.fillStyle = '#f0f0f0';
  context.fillRect(x + 124, y + 5, 1, 32);
  context.fillRect(x + 256, y + 5, 1, 32);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 132, y + 5, 1, 32);
  context.fillRect(x, y + 36, 1, 1);

  fillPattern(context, toolbar.header, x + 271, y + 5, 160, 17);
  fillPattern(context, toolbar.header, x + 448, y + 5, 176, 17);
  drawStoryHeaderLabel(
    context, scene, engine, x + 271, y + 5, 160,
    engine._cc_engine_story_header_title(),
    engine._cc_engine_story_header_title_size(),
  );
  drawStoryHeaderLabel(
    context, scene, engine, x + 448, y + 5, 176,
    engine._cc_engine_story_header_location(),
    engine._cc_engine_story_header_location_size(),
  );
  context.fillStyle = '#a0a0a0';
  context.fillRect(x + 270, y + 5, 1, 17);
  context.fillRect(x + 447, y + 5, 1, 17);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 431, y + 5, 1, 17);
  context.fillRect(x + 624, y + 5, 1, 17);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 271, y + 22, 160, 1);
  context.fillRect(x + 448, y + 22, 176, 1);
  context.fillRect(x + 270, y + 22, 1, 1);
  context.fillRect(x + 431, y + 22, 1, 1);
  context.fillRect(x + 447, y + 22, 1, 1);
  context.fillRect(x + 624, y + 22, 1, 1);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x + 342, y + 27, 202, 1);
  context.fillRect(x + 342, y + 27, 1, 10);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 543, y + 27, 1, 10);
  context.fillRect(x + 342, y + 36, 202, 1);
  const gaugePixels = Math.max(1, Math.trunc(engine._cc_engine_story_gauge() * 2));
  fillPattern(context, toolbar.progressLow, x + 343, y + 28, Math.min(gaugePixels, 200), 8);
  if (gaugePixels < 200) {
    fillPattern(
      context,
      toolbar.progressHigh,
      x + 343 + gaugePixels,
      y + 28,
      200 - gaugePixels,
      8,
    );
  }
  context.drawImage(toolbar.indicatorLeft, x + 322, y + 24);
  context.drawImage(toolbar.indicatorRight, x + 546, y + 24);
}

function drawPanel(context, scene, x, y, width = 432, height = 96, tile = scene.panelTile) {
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  for (let tileY = 0; tileY < height; tileY += 48) {
    for (let tileX = 0; tileX < width; tileX += 48) {
      context.drawImage(tile, x + tileX, y + tileY);
    }
  }
  context.restore();
}

function duelNameBytes(engine, side) {
  const unit = engine._cc_engine_story_duel_unit(side);
  const bytes = [];
  for (let offset = 8; offset < 0x48 && bytes.length < 15; offset += 1) {
    const value = engine._cc_engine_story_character_byte(unit, offset) & 0xff;
    if (value === 0) break;
    if (value < 0x30 || value > 0x39) bytes.push(value);
  }
  return Uint8Array.from(bytes);
}

function drawDuelBorder(context, palette, left, top, right, bottom, bright = false) {
  for (let index = 0; index < 12; index += 1) {
    const rgb = nativePaletteRgb(palette, (bright ? 0x1f : 0x19) - Math.trunc(index / 2));
    context.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    context.fillRect(left, bottom - 0x0c + index, right - left, 1);
    context.fillRect(right - 0x0c + index, top, 1, bottom - top);
  }
  for (let index = 0; index < 8; index += 1) {
    const paletteIndex = index < 3
      ? 0x13
      : index < 5 ? index + 0x11 : bright ? (index - 5) * 3 + 0x16 : index + 0x11;
    const rgb = nativePaletteRgb(palette, paletteIndex);
    context.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    const shorten = index >= 4 ? (index - 4) * 3 : 0;
    context.fillRect(left + index, top + index, right - left - shorten, 1);
    context.fillRect(left + index, top + index, 1, bottom - top - shorten);
  }
}

function activeDialogueMarker(engine) {
  if (engine._cc_engine_story_dialogue_character_active() === 0) return null;
  const unit = engine._cc_engine_story_dialogue_character_unit();
  if (unit < 0 || unit >= 0x200) return null;
  const identity = (unit | 0x1000) & 0xffff;
  for (let index = 0; index < engine._cc_engine_story_map_effect_count(); index += 1) {
    if (engine._cc_engine_story_map_effect_active(index) === 0 ||
        (engine._cc_engine_story_map_effect_identity(index) & 0xffff) !== identity) {
      continue;
    }
    const facing = engine._cc_engine_story_map_effect_facing(index) & 0xffff;
    const effectType = facing <= 1 ? 1 : facing <= 3 ? 3 : -1;
    if (effectType < 0) return null;
    const screenX = engine._cc_engine_story_map_effect_screen_x(index);
    const screenY = engine._cc_engine_story_map_effect_screen_y(index);
    return {
      effectType,
      x: screenX + (effectType === 1 ? 0x28 : -0x10),
      y: screenY - 0x10,
      resourceOffset: effectType === 1 ? 0x840 : 0xa80,
    };
  }
  return null;
}

function battleDialogueLayout(engine, paneRight) {
  const unit = engine._cc_engine_story_dialogue_character_unit();
  let slot = -1;
  let actorX = 0;
  let actorY = 0;
  for (let index = 0; index < engine._cc_engine_story_battle_actor_count(); index += 1) {
    if (engine._cc_engine_story_battle_actor_status(index) !== 2 ||
        engine._cc_engine_story_battle_actor_unit(index) !== unit) {
      continue;
    }
    slot = index;
    actorX = engine._cc_engine_story_battle_actor_x(index);
    actorY = engine._cc_engine_story_battle_actor_y(index);
    break;
  }
  if (slot < 0) return null;

  // 0x42CB6D's live actor branch subtracts the native camera cell at view
  // +0x04/+0x08, then translates the result by the battlefield client origin
  // at +0x3C/+0x40. In the browser that client origin is the game client at
  // (0, battleViewTop(engine)), not the camera itself.
  const columns = engine._cc_engine_story_battle_width() & 0xff;
  const rows = engine._cc_engine_story_battle_height() & 0xff;
  const halfColumns = Math.trunc(columns / 2) & 0xff;
  const halfRows = Math.trunc(rows / 2) & 0xff;
  const worldWidth = engine._cc_engine_story_battle_width() * 0x30;
  const cameraX = engine._cc_engine_story_battle_camera_x();
  const cameraY = engine._cc_engine_story_battle_camera_y();
  const deltaX = (actorX - (Math.trunc(cameraX / 0x30) & 0xff)) & 0xff;
  const deltaY = (actorY - (Math.trunc(cameraY / 0x30) & 0xff)) & 0xff;
  let panelX;
  let panelY;
  let captureX;
  let captureY;
  let orientation;
  if (deltaX < 2 || columns - 2 <= deltaX) {
    if (deltaX < 2) {
      captureX = (deltaX + 1) * 0x30;
      panelX = captureX + 0x10;
      orientation = 3;
    } else {
      panelX = deltaX * 0x30 - 0x1c0;
      captureX = deltaX * 0x30 - 0x10;
      orientation = 1;
    }
    panelY = deltaY < halfRows
      ? deltaY * 0x30 + 8
      : (deltaY + 1) * 0x30 - 0x68;
    captureY = deltaY * 0x30 + 0x10;
  } else {
    if (deltaX * 0x30 < 200) {
      panelX = (deltaX - 1) * 0x30 + 8;
    } else if ((deltaX + 1) * 0x30 + 200 < worldWidth) {
      panelX = deltaX * 0x30 - 0xb8;
    } else {
      panelX = (columns - 1) * 0x30 - 0x1b8;
    }
    captureX = deltaX * 0x30 + 0x10;
    if (deltaY < halfRows) {
      captureY = (deltaY + 1) * 0x30;
      panelY = captureY + 0x10;
      orientation = 0;
    } else {
      panelY = deltaY * 0x30 - 0x70;
      captureY = deltaY * 0x30 - 0x10;
      orientation = 2;
    }
  }
  return {
    slot,
    panelX,
    panelY: panelY + battleViewTop(engine),
    captureX,
    captureY: captureY + battleViewTop(engine),
    horizontal: paneRight ? 0 : 0x50,
    orientation,
  };
}

function drawBattleTextPointer(context, scene, orientation, x, y) {
  const vertical = orientation === 0 || orientation === 2;
  const source = vertical ? scene.battleTextPointerVertical : scene.battleTextPointerHorizontal;
  context.save();
  context.imageSmoothingEnabled = false;
  if (orientation === 0) {
    context.translate(x, y + 16);
    context.scale(1, -1);
  } else if (orientation === 1) {
    context.translate(x + 16, y);
    context.scale(-1, 1);
  } else {
    context.translate(x, y);
  }
  context.drawImage(source, 0, 0);
  context.restore();
}

function drawBattleDialogue(context, engine, scene, clientX, clientY, paneRight,
                            text, paragraphStart, visibleEnd) {
  const layout = battleDialogueLayout(engine, paneRight);
  if (!layout) return false;
  const panelX = clientX + layout.panelX;
  const panelY = clientY + layout.panelY;
  const horizontal = layout.horizontal;
  drawPanel(context, scene, panelX, panelY, 0x1b0, 0x60);
  drawBattleTextPointer(
    context, scene, layout.orientation,
    clientX + layout.captureX, clientY + layout.captureY,
  );

  const portraitIndex = engine._cc_engine_story_dialogue_portrait();
  const face = scene.faces.get(portraitIndex);
  if (face) {
    if (!scene.portraitCache.has(portraitIndex)) {
      scene.portraitCache.set(portraitIndex, portraitCanvas(face, scene.portraitPalette));
    }
    context.drawImage(
      scene.portraitCache.get(portraitIndex),
      panelX + horizontal + 0x168,
      panelY + 8,
    );
  }

  const speaker = readString(
    engine,
    engine._cc_engine_story_dialogue_speaker(),
    engine._cc_engine_story_dialogue_speaker_size(),
  );
  const speakerRgb = nativePaletteRgb(scene.palette, 0x3a);
  drawGlyphBytes(
    context, scene.nameFont, speaker,
    panelX + horizontal + 0x10, panelY + 6,
    `rgb(${speakerRgb[0]},${speakerRgb[1]},${speakerRgb[2]})`,
    0x150, 8, 16,
  );

  const surface = nativePaletteRgb(scene.palette, 0x12);
  context.fillStyle = `rgb(${surface[0]},${surface[1]},${surface[2]})`;
  context.fillRect(panelX + horizontal + 0x20, panelY + 0x1a, 0x120, 0x40);
  context.drawImage(
    horizontal === 0 ? scene.tailRight : scene.tailLeft,
    panelX + horizontal + 0x150, panelY + 0x3c,
  );
  context.drawImage(scene.leftCap, panelX + horizontal + 0x10, panelY + 0x1a);
  context.drawImage(scene.rightCap, panelX + horizontal + 0x140, panelY + 0x1a);

  const body = nativePaletteRgb(scene.palette, 0x1f);
  if (visibleEnd > paragraphStart) {
    drawGlyphBytes(
      context, scene.nameFont, text.subarray(paragraphStart, visibleEnd),
      panelX + horizontal + 0x20, panelY + 0x1e,
      `rgb(${body[0]},${body[1]},${body[2]})`,
      0x120, 8, 0x14,
    );
  }
  context.canvas.dataset.storyDialogueLayout = 'battle-text';
  context.canvas.dataset.storyDialoguePanel =
    `${layout.panelX},${layout.panelY},0x1b0,0x60`;
  context.canvas.dataset.storyDialoguePointer =
    `${layout.captureX},${layout.captureY},${layout.orientation}`;
  context.canvas.dataset.storyDialogueNameOrigin =
    `${panelX + horizontal + 0x10},${panelY + 6}`;
  context.canvas.dataset.storyDialogueTextOrigin =
    `${panelX + horizontal + 0x20},${panelY + 0x1e}`;
  delete context.canvas.dataset.storyDialogueMarker;
  return true;
}

function drawDialogue(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_story_dialogue_visible()) {
    delete context.canvas.dataset.storyDialogueMarker;
    delete context.canvas.dataset.storyDialogueLayout;
    delete context.canvas.dataset.storyDialoguePanel;
    delete context.canvas.dataset.storyDialoguePointer;
    return;
  }
  const paneRight = engine._cc_engine_story_dialogue_pane_right() !== 0;
  const panelX = clientX + engine._cc_engine_story_dialogue_x();
  const panelY = clientY + engine._cc_engine_story_dialogue_y();
  const characterActive = engine._cc_engine_story_dialogue_character_active() !== 0;
  const panelWidth = engine._cc_engine_story_dialogue_width();
  const panelHeight = engine._cc_engine_story_dialogue_height();
  const text = readString(
    engine,
    engine._cc_engine_story_dialogue_text(),
    engine._cc_engine_story_dialogue_text_size(),
  );
  const paragraphStart = Math.max(
    0, engine._cc_engine_story_dialogue_text_paragraph_start(),
  );
  const visibleLength = Math.max(
    0, engine._cc_engine_story_dialogue_text_visible_length(),
  );
  const visibleEnd = Math.min(text.length, paragraphStart + visibleLength);
  if (!characterActive) {
    drawPanel(context, scene, panelX, panelY, panelWidth, panelHeight);
    const color = nativePaletteRgb(scene.palette, 0xac);
    context.canvas.dataset.storyDialogueTextOrigin =
      `${panelX + 0x18},${panelY + 0x14}`;
    if (visibleEnd > paragraphStart) {
      drawGlyphBytes(
        context, scene.nameFont, text.subarray(paragraphStart, visibleEnd),
        panelX + 0x18, panelY + 0x14,
        `rgb(${color[0]},${color[1]},${color[2]})`, 0x120, 8, 0x1e,
      );
    }
    context.canvas.dataset.storyDialogueTextPages =
      `${paragraphStart}:${visibleLength}:${engine._cc_engine_story_dialogue_text_complete()}`;
    return;
  }
  if (engine._cc_engine_story_dialogue_battle_text() !== 0 &&
      drawBattleDialogue(
        context, engine, scene, clientX, clientY, paneRight,
        text, paragraphStart, visibleEnd,
      )) {
    return;
  }
  const contentOffset = paneRight ? 0 : 0x50;
  delete context.canvas.dataset.storyDialogueLayout;
  delete context.canvas.dataset.storyDialoguePanel;
  delete context.canvas.dataset.storyDialoguePointer;
  const marker = activeDialogueMarker(engine);
  if (marker) {
    context.drawImage(
      marker.effectType === 1 ? scene.dialogueMarkerFacing : scene.dialogueMarkerOther,
      clientX + marker.x,
      clientY + marker.y,
    );
    context.canvas.dataset.storyDialogueMarker =
      `${marker.effectType},${marker.x},${marker.y},${marker.resourceOffset}`;
  } else {
    delete context.canvas.dataset.storyDialogueMarker;
  }
  drawPanel(context, scene, panelX, panelY, panelWidth, panelHeight);
  const portraitIndex = engine._cc_engine_story_dialogue_portrait();
  const face = scene.faces.get(portraitIndex);
  if (face) {
    if (!scene.portraitCache.has(portraitIndex)) {
      scene.portraitCache.set(portraitIndex, portraitCanvas(face, scene.portraitPalette));
    }
    context.drawImage(scene.portraitCache.get(portraitIndex), panelX + (paneRight ? 360 : 8), panelY + 8);
  }
  const surface = nativePaletteRgb(scene.palette, 0x12);
  context.fillStyle = `rgb(${surface[0]},${surface[1]},${surface[2]})`;
  context.fillRect(panelX + contentOffset + 32, panelY + 26, 288, 64);
  context.drawImage(scene.leftCap, panelX + contentOffset + 16, panelY + 26);
  context.drawImage(scene.rightCap, panelX + contentOffset + 320, panelY + 26);
  context.drawImage(
    // 0x42D5F1 selects MARK.E5 + 0x199C0 for the right pane and 0x198C0 for
    // the left pane before applying the orientation-dependent destination.
    paneRight ? scene.tailRight : scene.tailLeft,
    panelX + (paneRight ? 336 : 80),
    panelY + 60,
  );
  const speaker = readString(
    engine,
    engine._cc_engine_story_dialogue_speaker(),
    engine._cc_engine_story_dialogue_speaker_size(),
  );
  const speakerRgb = nativePaletteRgb(scene.palette, 0x3a);
  drawGlyphBytes(
    context, scene.nameFont, speaker, panelX + contentOffset + 16, panelY + 6,
    `rgb(${speakerRgb[0]},${speakerRgb[1]},${speakerRgb[2]})`, 288, 8, 16,
  );
  const body = nativePaletteRgb(scene.palette, 0x1f);
  const bodyColor = `rgb(${body[0]},${body[1]},${body[2]})`;
  context.canvas.dataset.storyDialogueNameOrigin =
    `${panelX + contentOffset + 16},${panelY + 6}`;
  context.canvas.dataset.storyDialogueTextOrigin =
    `${panelX + contentOffset + 32},${panelY + 0x1e}`;
  if (visibleEnd > paragraphStart) {
    drawGlyphBytes(
      context, scene.nameFont, text.subarray(paragraphStart, visibleEnd),
      panelX + contentOffset + 32, panelY + 0x1e,
      bodyColor, 288, 8, 20,
    );
  }
  context.canvas.dataset.storyDialogueTextPages =
    `${paragraphStart}:${visibleLength}:${engine._cc_engine_story_dialogue_text_complete()}`;
}

function drawChoice(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_story_choice_visible()) return;
  const panelX = clientX + (engine._cc_engine_client_width() >> 1) - 0xd8;
  const panelY = clientY + (engine._cc_engine_client_height() >> 1) - 0x30;
  // 0x42DE12 passes ((centerX - 0x68) >> 3) to 0x42C8B0. That routine
  // converts the cell coordinate back with input.x * 8, so the first glyph is
  // at the aligned text-surface origin and receives no extra eight-pixel inset.
  const textX = ((panelX + 0x70) >> 3) << 3;
  const textY = panelY + 0x1e;
  const rowY = panelY + 0x1d;
  drawPanel(context, scene, panelX, panelY, 432, 96, scene.choiceTile);

  const portraitIndex = engine._cc_engine_story_choice_portrait();
  const face = scene.faces.get(portraitIndex);
  if (face) {
    const revealStage = engine._cc_engine_story_choice_reveal_stage();
    context.canvas.dataset.choiceRevealStage = String(revealStage);
    if (revealStage > 0) {
      const x = panelX + 8;
      const y = panelY + 8;
      const background = context.getImageData(x, y, 64, 80).data;
      const destination = new Uint8Array(64 * 80);
      for (let pixel = 0; pixel < destination.length; pixel += 1) {
        const offset = pixel * 4;
        destination[pixel] = paletteColorIndex([
          background[offset + 2] >> 4,
          background[offset] >> 4,
          background[offset + 1] >> 4,
        ], scene.palette);
      }
      const blended = blendNativeIndexedPixels({
        width: 64,
        height: 80,
        source: base64Bytes(face.pixelsBase64),
        destination,
        palette: scene.palette,
        destinationPalette: scene.palette,
        lookup: scene.paletteLookup,
        opacity: revealStage,
        invert: true,
      });
      const frame = document.createElement('canvas');
      frame.width = 64;
      frame.height = 80;
      const frameContext = frame.getContext('2d');
      const image = frameContext.createImageData(64, 80);
      for (let pixel = 0; pixel < blended.length; pixel += 1) {
        const [red, green, blue] = nativePaletteRgb(scene.palette, blended[pixel]);
        const offset = pixel * 4;
        image.data[offset] = red;
        image.data[offset + 1] = green;
        image.data[offset + 2] = blue;
        image.data[offset + 3] = 255;
      }
      frameContext.putImageData(image, 0, 0);
      context.drawImage(frame, x, y);
    } else {
      if (!scene.portraitCache.has(portraitIndex)) {
        scene.portraitCache.set(portraitIndex, portraitCanvas(face, scene.portraitPalette));
      }
      context.drawImage(scene.portraitCache.get(portraitIndex), panelX + 8, panelY + 8);
    }
  }

  // 0x42DE12 passes palette index 0x12 to 0x41E6A3 for the 0x120x0x40 text
  // surface.
  const surface = nativePaletteRgb(scene.palette, 0x12);
  context.fillStyle = `rgb(${surface[0]},${surface[1]},${surface[2]})`;
  context.fillRect(panelX + 0x70, panelY + 0x1a, 0x120, 0x40);
  context.drawImage(scene.leftCap, panelX + 0x60, panelY + 0x1a);
  context.drawImage(scene.rightCap, panelX + 0x190, panelY + 0x1a);
  // The 0x42DE12 choice panel always uses MARK.E5 + 0x198C0 at this location.
  // That resource belongs to the duel renderer as well; 0x199C0 is reserved
  // for the active 0x42D5F1/0x42CB6D dialogue-pane selector.
  context.drawImage(scene.tailLeft, panelX + 0x50, panelY + 0x3c);

  const hovered = engine._cc_engine_story_choice_hovered();
  const pressed = engine._cc_engine_story_choice_pressed();
  const count = engine._cc_engine_story_choice_count();
  const normal = nativePaletteRgb(scene.palette, 0x1f);
  const active = nativePaletteRgb(scene.palette, 0x12);
  const hover = nativePaletteRgb(scene.palette, 0x3a);
  const pressedSurface = nativePaletteRgb(scene.palette, 0x28);
  for (let index = 0; index < count; index += 1) {
    if (index === hovered || index === pressed) {
      const color = index === pressed ? pressedSurface : hover;
      context.fillStyle = `rgb(${color[0]},${color[1]},${color[2]})`;
      context.fillRect(textX, rowY + index * 0x14, 0x120, 0x12);
    }
    const pointer = engine._cc_engine_story_choice_text(index);
    const length = engine._cc_engine_story_choice_text_size(index);
    const bytes = readString(engine, pointer, length);
    // 0x42E42B(param=0) turns the normal 0x12/0x1F row into 0x3A/0x12.
    // The click path runs it again with param=1, producing 0x28/0x12.
    const color = index === hovered || index === pressed ? active : normal;
    drawGlyphBytes(
      context,
      scene.nameFont,
      bytes,
      textX,
      textY + index * 0x14,
      `rgb(${color[0]},${color[1]},${color[2]})`,
      0x110,
      8,
      18,
    );
  }
}

function battleIdleFrame(direction, phase) {
  const group = direction === 0 ? 1 : direction === 1 || direction === 3 ? 2 : 0;
  return group * 2 + (phase & 1);
}

function scriptActorFlashHidesSlot(engine, slot) {
  if (engine._cc_engine_story_script_actor_flash_active() === 0) return false;
  return engine._cc_engine_story_script_actor_flash_slot() === slot &&
    engine._cc_engine_story_script_actor_flash_visible() === 0;
}

function drawScriptBattleRectangleFlash(context, engine, scene, clientX, clientY, camera) {
  if (engine._cc_engine_story_script_rectangle_flash_active() === 0) {
    delete context.canvas.dataset.battleScriptRectangleFlash;
    delete context.canvas.dataset.battleScriptRectangleFlashVisible;
    return;
  }
  const x0 = engine._cc_engine_story_script_rectangle_flash_x0();
  const y0 = engine._cc_engine_story_script_rectangle_flash_y0();
  const x1 = engine._cc_engine_story_script_rectangle_flash_x1();
  const y1 = engine._cc_engine_story_script_rectangle_flash_y1();
  const visible = engine._cc_engine_story_script_rectangle_flash_visible();
  context.canvas.dataset.battleScriptRectangleFlash = `${x0},${y0},${x1},${y1}`;
  context.canvas.dataset.battleScriptRectangleFlashVisible = String(visible);
  if (visible === 0) return;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      context.drawImage(
        scene.scriptFlashHatch,
        clientX + x * BATTLE_TILE - camera.x,
        clientY + battleViewTop(engine) + y * BATTLE_TILE - camera.y,
      );
    }
  }
}

function drawBattlefield(context, engine, scene, clientX, clientY, storyActorIds) {
  const camera = {
    x: engine._cc_engine_story_battle_camera_x(),
    y: engine._cc_engine_story_battle_camera_y(),
  };
  context.save();
  context.beginPath();
  context.rect(
    clientX, clientY + battleViewTop(engine),
    battleViewWidth(engine), battleViewHeight(engine),
  );
  context.clip();
  if (scene.battleMap) {
    context.drawImage(
      scene.battleMap,
      clientX - camera.x,
      clientY + battleViewTop(engine) - camera.y,
      scene.battleMap.width,
      scene.battleMap.height,
    );
  } else {
    context.fillStyle = '#000';
    context.fillRect(
      clientX, clientY + battleViewTop(engine),
      battleViewWidth(engine), battleViewHeight(engine),
    );
  }

  const battlePhase = engine._cc_engine_story_battle_phase();
  const rewardVisible = engine._cc_engine_story_victory_reward_visible() !== 0;
  const battleWidth = engine._cc_engine_story_battle_width();
  const battleHeight = engine._cc_engine_story_battle_height();
  const battleMapWidth = scene.battleMap?.width ?? battleWidth * BATTLE_TILE;
  const battleMapHeight = scene.battleMap?.height ?? battleHeight * BATTLE_TILE;
  const strategyTargetActive =
    engine._cc_engine_story_battle_strategy_target_active() !== 0;
  const itemTargetActive =
    engine._cc_engine_story_battle_item_menu_target_active() !== 0;
  if (!rewardVisible && (strategyTargetActive || itemTargetActive)) {
    for (let y = 0; y < battleHeight; y += 1) {
      for (let x = 0; x < battleWidth; x += 1) {
        const index = y * battleWidth + x;
        const target = strategyTargetActive
          ? engine._cc_engine_story_battle_strategy_target_cell(index)
          : engine._cc_engine_story_battle_item_menu_target_cell(index);
        if (target === 0) continue;
        context.drawImage(
          scene.scriptFlashHatch,
          clientX + x * BATTLE_TILE - camera.x,
          clientY + battleViewTop(engine) + y * BATTLE_TILE - camera.y,
        );
      }
    }
  }
  if (!rewardVisible && battlePhase === 1) {
    for (let y = 0; y < battleHeight; y += 1) {
      for (let x = 0; x < battleWidth; x += 1) {
        const index = y * battleWidth + x;
        const drawX = clientX + x * BATTLE_TILE - camera.x;
        const drawY = clientY + battleViewTop(engine) + y * BATTLE_TILE - camera.y;
        if (engine._cc_engine_story_battle_move_cell(index) !== 0) {
          context.drawImage(scene.moveHatch, drawX, drawY);
        }
      }
    }
  }
  if (!rewardVisible && (battlePhase === 1 || battlePhase === 4)) {
    for (let y = 0; y < battleHeight; y += 1) {
      for (let x = 0; x < battleWidth; x += 1) {
        const index = y * battleWidth + x;
        if (engine._cc_engine_story_battle_attack_cell(index) === 0) continue;
        const drawX = clientX + x * BATTLE_TILE - camera.x;
        const drawY = clientY + battleViewTop(engine) + y * BATTLE_TILE - camera.y;
        context.drawImage(scene.attackCursor, drawX, drawY);
      }
    }
  }
  const hoverX = engine._cc_engine_story_battle_hover_x();
  const hoverY = engine._cc_engine_story_battle_hover_y();
  if (!rewardVisible && hoverX >= 0 && hoverY >= 0 &&
      hoverX < battleWidth && hoverY < battleHeight) {
    context.drawImage(
      scene.hoverCursor,
      clientX + hoverX * BATTLE_TILE - camera.x,
      clientY + battleViewTop(engine) + hoverY * BATTLE_TILE - camera.y,
    );
  }
  context.restore();

  const actors = [];
  const attackPhase = battlePhase === 5;
  const removalPhase = battlePhase === 7;
  const attackSelected = engine._cc_engine_story_battle_attack_attacker();
  const attackTarget = engine._cc_engine_story_battle_attack_target();
  const removalTarget = removalPhase
    ? engine._cc_engine_story_battle_removal_slot()
    : -1;
  const actorFlashHidden = [];
  for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
    if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
    if (engine._cc_engine_story_battle_actor_visibility_state(slot) === 0) continue;
    if (scriptActorFlashHidesSlot(engine, slot)) {
      actorFlashHidden.push(slot);
      continue;
    }
    if (attackPhase && (slot === attackSelected || slot === attackTarget)) continue;
    if (removalPhase && slot === removalTarget) continue;
    const unit = engine._cc_engine_story_battle_actor_unit(slot);
    if (storyActorIds.has(unit)) continue;
    const drawX = engine._cc_engine_story_battle_actor_draw_x(slot);
    const drawY = engine._cc_engine_story_battle_actor_draw_y(slot);
    if (drawX < 0 || drawY < 0 || drawX >= battleMapWidth ||
        drawY >= battleMapHeight) continue;
    const resource = engine._cc_engine_story_battle_actor_resource(slot);
    const frames = scene.getBattleActorBank(resource);
    if (!frames) continue;
    actors.push({
      slot,
      x: drawX - camera.x,
      y: drawY - camera.y,
      depth: drawY,
      direction: engine._cc_engine_story_battle_actor_direction(slot),
      flags: engine._cc_engine_story_battle_actor_flags(slot),
      frame: engine._cc_engine_story_battle_actor_frame(slot),
      frames,
    });
  }
  if (actorFlashHidden.length > 0) {
    context.canvas.dataset.battleScriptActorFlashHidden = actorFlashHidden.join(',');
  } else {
    delete context.canvas.dataset.battleScriptActorFlashHidden;
  }
  actors.sort((left, right) => left.depth - right.depth);
  return actors;
}

function drawMirroredImage(context, image, x, y, width, height) {
  context.save();
  context.translate(x + width, y);
  context.scale(-1, 1);
  context.drawImage(image, 0, 0, width, height);
  context.restore();
}

function battleAttackFlashStages(engine, role) {
  const count = engine[`_cc_engine_story_battle_attack_${role}_flash_count`]();
  if (count <= 0) return [];
  return Array.from(
    { length: count },
    (_, index) => engine[`_cc_engine_story_battle_attack_${role}_flash`](index),
  );
}

function battleRemovalFlashStages(engine, index) {
  const count = engine._cc_engine_story_battle_removal_frame_flash_count(index);
  if (count <= 0) return [];
  return Array.from(
    { length: count },
    (_, flash) => engine._cc_engine_story_battle_removal_frame_flash(index, flash),
  );
}

function drawBattleIdleActor(context, engine, scene, slot, clientX, clientY, cameraX, cameraY) {
  if (scriptActorFlashHidesSlot(engine, slot)) return false;
  const resource = engine._cc_engine_story_battle_actor_resource(slot);
  const frames = scene.getBattleActorBank(resource);
  if (!frames) return false;
  const direction = engine._cc_engine_story_battle_actor_direction(slot);
  const frame = battleIdleFrame(direction, Math.trunc(nativePlaybackNowMs() / 250));
  const image = frames[frame];
  if (!image) return false;
  const x = clientX + engine._cc_engine_story_battle_actor_x(slot) * BATTLE_TILE - cameraX;
  const y = clientY + battleViewTop(engine) +
    engine._cc_engine_story_battle_actor_y(slot) * BATTLE_TILE - cameraY;
  const flags = engine._cc_engine_story_battle_actor_flags(slot);
  if ((flags & 8) !== 0 && [4, 5, 8].includes(frame)) {
    drawMirroredImage(context, image, x, y, BATTLE_TILE, BATTLE_TILE);
  } else {
    context.drawImage(image, x, y);
  }
  return true;
}

function drawBattleAttackPresentation(context, engine, scene, clientX, clientY) {
  const phase = engine._cc_engine_story_battle_phase();
  if (phase !== 5) {
    context.canvas.dataset.battleAttackStep = '-1';
    context.canvas.dataset.battleAttackFrameReady = '0';
    return;
  }
  const attackerSlot = engine._cc_engine_story_battle_attack_attacker();
  const defenderSlot = engine._cc_engine_story_battle_attack_target();
  if (attackerSlot < 0 || defenderSlot < 0) return;
  const cameraX = engine._cc_engine_story_battle_camera_x();
  const cameraY = engine._cc_engine_story_battle_camera_y();
  const attackerDirection = engine._cc_engine_story_battle_actor_direction(attackerSlot) & 3;
  const defenderDirection = engine._cc_engine_story_battle_attack_defender_direction() & 3;
  const defenderVisual = engine._cc_engine_story_battle_attack_defender_visual();
  const attackerVisual = engine._cc_engine_story_battle_attack_attacker_visual();
  context.save();
  context.beginPath();
  context.rect(
    clientX, clientY + battleViewTop(engine),
    battleViewWidth(engine), battleViewHeight(engine),
  );
  context.clip();
  context.imageSmoothingEnabled = false;
  let frameReady = 0;

  if (defenderVisual === 1) {
    frameReady |= drawBattleIdleActor(
      context, engine, scene, defenderSlot, clientX, clientY, cameraX, cameraY,
    ) ? 1 : 0;
  } else if (defenderVisual === 2) {
    const resource = engine._cc_engine_story_battle_actor_resource(defenderSlot);
    const frame = engine._cc_engine_story_battle_attack_defender_frame();
    const image = scene.getBattleSpecialFrame(
      resource,
      frame,
      battleAttackFlashStages(engine, 'defender'),
      engine._cc_engine_story_battle_attack_defender_critical_color() !== 0,
    );
    if (image) {
      const x = clientX + engine._cc_engine_story_battle_actor_x(defenderSlot) * BATTLE_TILE - cameraX +
        engine._cc_engine_story_battle_attack_defender_offset_x();
      const y = clientY + battleViewTop(engine) +
        engine._cc_engine_story_battle_actor_y(defenderSlot) * BATTLE_TILE - cameraY +
        engine._cc_engine_story_battle_attack_defender_offset_y();
      if (defenderDirection === 1) {
        drawMirroredImage(context, image, x, y, BATTLE_TILE, BATTLE_TILE);
      } else {
        context.drawImage(image, x, y);
      }
      frameReady |= 2;
    }
  }

  if (attackerVisual === 1) {
    frameReady |= drawBattleIdleActor(
      context, engine, scene, attackerSlot, clientX, clientY, cameraX, cameraY,
    ) ? 4 : 0;
  } else if (attackerVisual === 2) {
    const resource = engine._cc_engine_story_battle_actor_resource(attackerSlot);
    const frames = scene.getBattleActorBank(resource);
    const frame = engine._cc_engine_story_battle_attack_attacker_frame();
    if (frames?.[frame]) {
      const x = clientX + engine._cc_engine_story_battle_actor_x(attackerSlot) * BATTLE_TILE - cameraX;
      const y = clientY + battleViewTop(engine) +
        engine._cc_engine_story_battle_actor_y(attackerSlot) * BATTLE_TILE - cameraY;
      context.drawImage(frames[frame], x, y);
      frameReady |= 4;
    }
  } else if (attackerVisual === 3) {
    const resource = engine._cc_engine_story_battle_actor_resource(attackerSlot);
    const bank = [1, 2, 0, 2][attackerDirection];
    const image = scene.getBattleAttackFrame(
      resource,
      bank,
      engine._cc_engine_story_battle_attack_attacker_frame(),
      battleAttackFlashStages(engine, 'attacker'),
    );
    if (image) {
      const x = clientX + engine._cc_engine_story_battle_actor_x(attackerSlot) * BATTLE_TILE - cameraX - 8;
      const y = clientY + battleViewTop(engine) +
        engine._cc_engine_story_battle_actor_y(attackerSlot) * BATTLE_TILE - cameraY - 8;
      if (attackerDirection === 1) {
        drawMirroredImage(context, image, x, y, 64, 64);
      } else {
        context.drawImage(image, x, y);
      }
      frameReady |= 4;
    }
  }
  context.restore();
  context.canvas.dataset.battleAttackStep = String(
    engine._cc_engine_story_battle_attack_step(),
  );
  context.canvas.dataset.battleAttackFrameReady = String(frameReady);
}

function drawBattleRemovalFade(
  context, engine, scene, raw, frameIndex, destinationX, destinationY,
) {
  const { palette, paletteLookup: lookup } = scene;
  const background = context.getImageData(
    destinationX, destinationY, BATTLE_TILE, BATTLE_TILE,
  ).data;
  const destination = new Uint8Array(BATTLE_TILE * BATTLE_TILE);
  for (let pixel = 0; pixel < destination.length; pixel += 1) {
    const offset = pixel * 4;
    destination[pixel] = paletteColorIndex([
      background[offset + 2] >> 4,
      background[offset] >> 4,
      background[offset + 1] >> 4,
    ], palette);
  }
  const source = raw.subarray(
    frameIndex * BATTLE_TILE * BATTLE_TILE,
    (frameIndex + 1) * BATTLE_TILE * BATTLE_TILE,
  );
  const opacity = engine._cc_engine_story_battle_removal_frame_opacity(frameIndex) & 0xff;
  const output = blendNativeIndexedPixels({
    width: BATTLE_TILE,
    height: BATTLE_TILE,
    source,
    destination,
    palette,
    lookup,
    opacity,
    invert: true,
  });
  const canvas = document.createElement('canvas');
  canvas.width = BATTLE_TILE;
  canvas.height = BATTLE_TILE;
  const frameContext = canvas.getContext('2d');
  const image = frameContext.createImageData(BATTLE_TILE, BATTLE_TILE);
  for (let pixel = 0; pixel < output.length; pixel += 1) {
    const index = output[pixel];
    const offset = pixel * 4;
    const [red, green, blue] = nativePaletteRgb(palette, index);
    image.data[offset] = red;
    image.data[offset + 1] = green;
    image.data[offset + 2] = blue;
    image.data[offset + 3] = 255;
  }
  frameContext.putImageData(image, 0, 0);
  context.drawImage(canvas, destinationX, destinationY);
}

function drawBattleRemoval(context, engine, scene, clientX, clientY) {
  const phase = engine._cc_engine_story_battle_phase();
  const slot = engine._cc_engine_story_battle_removal_slot();
  if (phase !== 7 || slot < 0) {
    context.canvas.dataset.battleRemovalFrame = '-1';
    context.canvas.dataset.battleRemovalReady = '0';
    return;
  }
  const timelineIndex = engine._cc_engine_story_battle_removal_frame_offset();
  const kind = engine._cc_engine_story_battle_removal_frame_kind(timelineIndex);
  if (kind < 0 || kind === 0) {
    context.canvas.dataset.battleRemovalFrame = String(timelineIndex);
    context.canvas.dataset.battleRemovalReady = '0';
    return;
  }
  const resource = engine._cc_engine_story_battle_actor_resource(slot);
  const cameraX = engine._cc_engine_story_battle_camera_x();
  const cameraY = engine._cc_engine_story_battle_camera_y();
  const x = clientX + engine._cc_engine_story_battle_actor_x(slot) * BATTLE_TILE - cameraX;
  const y = clientY + battleViewTop(engine) +
    engine._cc_engine_story_battle_actor_y(slot) * BATTLE_TILE - cameraY;
  context.save();
  context.beginPath();
  context.rect(
    clientX, clientY + battleViewTop(engine),
    battleViewWidth(engine), battleViewHeight(engine),
  );
  context.clip();
  context.imageSmoothingEnabled = false;
  let ready = 0;
  if (kind === 1) {
    ready = drawBattleIdleActor(
      context, engine, scene, slot, clientX, clientY, cameraX, cameraY,
    ) ? 1 : 0;
  } else if (kind === 2) {
    const frames = scene.getBattleActorBank(resource);
    const frame = engine._cc_engine_story_battle_removal_frame_number(timelineIndex);
    if (frames?.[frame]) {
      context.drawImage(frames[frame], x, y);
      ready = 1;
    }
  } else {
    const raw = scene.getBattleSpecialPixels(resource);
    const frame = engine._cc_engine_story_battle_removal_frame_number(timelineIndex);
    if (kind === 5 && raw) {
      drawBattleRemovalFade(context, engine, scene, raw, frame, x, y);
      ready = 1;
    } else {
      const image = scene.getBattleSpecialFrame(
        resource,
        frame,
        battleRemovalFlashStages(engine, timelineIndex),
        false,
      );
      if (image) {
        const height = engine._cc_engine_story_battle_removal_frame_height(timelineIndex);
        context.drawImage(
          image, 0, 0, BATTLE_TILE, height, x, y, BATTLE_TILE, height,
        );
        ready = 1;
      }
    }
  }
  context.restore();
  context.canvas.dataset.battleRemovalFrame = String(timelineIndex);
  context.canvas.dataset.battleRemovalReady = String(ready);
}

function drawBattleActionMenu(context, engine, scene, clientX, clientY) {
  if (engine._cc_engine_story_battle_action_menu_visible() === 0 || !scene.actionMenu) return;
  const x = clientX + engine._cc_engine_story_battle_action_menu_x();
  const y = clientY + engine._cc_engine_story_battle_action_menu_y();
  const hovered = engine._cc_engine_story_battle_action_menu_hovered();
  const pressed = engine._cc_engine_story_battle_action_menu_pressed();
  context.save();
  context.imageSmoothingEnabled = false;
  // Native borderless dialog frame: 89x122 outer, 83x116 client at (3,3).
  context.fillStyle = '#e3e3e3';
  context.fillRect(x, y, 89, 122);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, 87, 120);
  context.fillStyle = '#f0f0f0';
  context.fillRect(x + 2, y + 2, 85, 118);
  context.fillStyle = '#696969';
  context.fillRect(x + 88, y + 1, 1, 120);
  context.fillStyle = '#7f7f7f';
  context.fillRect(x + 1, y + 121, 87, 1);
  context.drawImage(scene.actionMenu.client, x + 3, y + 3);
  const controls = [
    [0x507, '507', 2], [0x508, '508', 23],
    [0x509, '509', 44], [0x50b, '50B', 69],
  ];
  for (const [control, key, top] of controls) {
    const enabled = engine._cc_engine_story_battle_action_menu_enabled(control) !== 0;
    let state = 'normal';
    if (!enabled) state = 'disabled';
    else if (pressed === control) state = 'pressed';
    else if (hovered === control) state = 'hover';
    const source = scene.actionMenu.controls.get(key)?.[state];
    if (source) context.drawImage(source, 0, 0, 83, 21, x + 3, y + 3 + top, 83, 21);
  }
  if (hovered === 2 || pressed === 2) {
    const full = pressed === 2
      ? scene.actionMenu.cancelPressed
      : scene.actionMenu.cancelHover;
    if (full) context.drawImage(full, 0, 95, 83, 21, x + 3, y + 98, 83, 21);
  }
  context.restore();
}

function strategyHeaderGlyph(scene, header) {
  const assets = scene.actionMenu.strategy;
  if (assets.headerCanvases.has(header.label)) {
    return assets.headerCanvases.get(header.label);
  }
  const bytes = hexBytes(header.maskHex);
  const canvas = document.createElement('canvas');
  canvas.width = header.width;
  canvas.height = header.height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(header.width, header.height);
  for (let y = 0; y < header.height; y += 1) {
    for (let x = 0; x < header.width; x += 1) {
      const source = y * header.rowBytes + (x >> 3);
      if ((bytes[source] & (0x80 >> (x & 7))) === 0) continue;
      const target = (y * header.width + x) * 4;
      image.data[target] = 0;
      image.data[target + 1] = 0;
      image.data[target + 2] = 0;
      image.data[target + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  assets.headerCanvases.set(header.label, canvas);
  return canvas;
}

function drawStrategyMenuButton(context, x, y, width, height, label, hovered, pressed) {
  context.fillStyle = '#ffffff';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x, y, width - 1, 1);
  context.fillRect(x, y, 1, height - 1);
  context.fillStyle = '#696969';
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillRect(x + width - 2, y + 1, 1, height - 2);
  context.fillStyle = hovered ? '#e3e3e3' : '#f0f0f0';
  context.fillRect(x + 1, y + 1, width - 3, height - 3);
  if (pressed) {
    context.fillStyle = 'rgba(0,0,0,0.08)';
    context.fillRect(x + 1, y + 1, width - 3, height - 3);
  }
  return { x, y, width, height, label };
}

function drawBattleStrategyMenu(context, engine, scene, clientX, clientY) {
  if (engine._cc_engine_story_battle_strategy_menu_visible() === 0) return;
  const strategy = scene.actionMenu?.strategy;
  if (!strategy) return;
  const x = clientX + engine._cc_engine_story_battle_strategy_menu_x();
  const y = clientY + engine._cc_engine_story_battle_strategy_menu_y();
  const width = engine._cc_engine_story_battle_strategy_menu_width();
  const height = engine._cc_engine_story_battle_strategy_menu_height();
  const listWidth = engine._cc_engine_story_battle_strategy_menu_list_width();
  const listHeight = engine._cc_engine_story_battle_strategy_menu_list_height();
  const listX = x + 3 + engine._cc_engine_story_battle_strategy_menu_list_x();
  const listY = y + 3 + engine._cc_engine_story_battle_strategy_menu_list_y();
  const selected = engine._cc_engine_story_battle_strategy_menu_selected_row();
  const hovered = engine._cc_engine_story_battle_strategy_menu_hovered_row();
  const scroll = engine._cc_engine_story_battle_strategy_menu_scroll_row();
  const count = engine._cc_engine_story_battle_strategy_menu_count();
  const mp = engine._cc_engine_story_battle_strategy_menu_mp();
  const maxMp = engine._cc_engine_story_battle_strategy_menu_max_mp();
  context.save();
  context.imageSmoothingEnabled = false;
  // Resource 282 uses the native borderless dialog frame. 0x465FF9 changes
  // the window and client dimensions, while the measured 3px non-client inset
  // remains constant.
  context.fillStyle = '#e3e3e3';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, width - 2, height - 2);
  context.fillStyle = '#696969';
  context.fillRect(x + width - 1, y + 1, 1, height - 1);
  context.fillRect(x + 1, y + height - 1, width - 1, 1);
  fillNativePattern(
    context, saveListSurface(scene, 'dialogFace'),
    x + 3, y + 3, width - 6, height - 6, 3, 3,
  );
  context.fillStyle = '#ffffff';
  context.fillRect(x + 3, y + 3, width - 6, 1);
  context.fillRect(x + 3, y + 3, 1, height - 6);

  const columnWidths = [106, 92, 37];
  const columnX = [
    listX + 1,
    listX + 1 + columnWidths[0],
    listX + 1 + columnWidths[0] + columnWidths[1],
  ];
  fillNativePattern(
    context, saveListSurface(scene, 'normalEven'),
    listX, listY, listWidth - 1, listHeight - 1, listX + 1, listY + 1,
  );
  context.fillStyle = '#696969';
  context.fillRect(listX, listY, listWidth - 1, 1);
  context.fillRect(listX, listY, 1, listHeight - 1);
  context.fillStyle = '#ffffff';
  context.fillRect(listX + listWidth - 1, listY, 1, listHeight - 1);
  context.fillRect(listX, listY + listHeight - 1, listWidth, 1);

  const header = strategy.header;
  for (const column of header.columns) {
    context.drawImage(
      strategyHeaderGlyph(scene, column),
      x + 3 + column.left,
      y + 3 + header.top,
    );
  }
  context.fillStyle = '#a0a0a0';
  context.fillRect(listX + 1, listY + 18, listWidth - 3, 1);
  context.fillStyle = '#696969';
  context.fillRect(listX + 1, listY + 19, listWidth - 3, 1);
  for (let column = 1; column < 3; column += 1) {
    context.fillStyle = '#c0c0c0';
    context.fillRect(columnX[column], listY + 18, 1, listHeight - 21);
    context.fillStyle = '#ffffff';
    context.fillRect(columnX[column] + 1, listY + 18, 1, listHeight - 21);
  }
  const rowHeight = 17;
  const visibleRows = Math.min(count, Math.floor((listHeight - 18) / rowHeight));
  const dialogCellWidth = scene.dialogFont.cellWidth;
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const row = scroll + visible;
    const effectId = engine._cc_engine_story_battle_strategy_menu_effect_id(row);
    const effect = strategy.effects.get(effectId);
    if (!effect) continue;
    const rowTop = listY + 18 + visible * rowHeight;
    const costEnabled = effect.cost <= mp;
    const isSelected = row === selected;
    const surface = isSelected
      ? costEnabled
        ? saveListSurface(scene, 'selected')
        : saveListSurface(scene, 'strategyUnavailable')
      : saveListSurface(scene, 'normalEven');
    fillNativePattern(
      context, surface, listX + 1, rowTop, listWidth - 3, rowHeight,
      listX + 1, rowTop,
    );
    context.fillStyle = '#ffffff';
    context.fillRect(listX + 1, rowTop, listWidth - 3, 1);
    const color = isSelected && costEnabled
      ? '#ffffff'
      : costEnabled ? (row % 2 === 0 ? '#202020' : '#000000') : '#909090';
    context.save();
    context.beginPath();
    context.rect(listX + 1, rowTop, listWidth - 3, rowHeight);
    context.clip();
    const icon = strategy.icons.get(effect.iconIndex);
    if (icon) context.drawImage(icon, listX + 2, rowTop);
    const name = encodeNativeGbkText(effect.name);
    drawGlyphBytes(
      context, scene.dialogFont, name, listX + 18, rowTop,
      color, columnWidths[0] - 18, dialogCellWidth, rowHeight,
    );
    const effectText = encodeNativeGbkText(effect.effectText);
    const effectWidth = nativeTextDisplayUnits(effectText) * dialogCellWidth;
    drawGlyphBytes(
      context, scene.dialogFont, effectText,
      columnX[1] + Math.trunc((columnWidths[1] - effectWidth) / 2),
      rowTop, color, columnWidths[1], dialogCellWidth, rowHeight,
    );
    const cost = encodeNativeGbkText(String(effect.cost));
    const costWidth = nativeTextDisplayUnits(cost) * dialogCellWidth;
    drawGlyphBytes(
      context, scene.dialogFont, cost,
      columnX[2] + columnWidths[2] - costWidth - 4, rowTop,
      costEnabled ? color : '#800000', columnWidths[2], dialogCellWidth, rowHeight,
    );
    context.restore();
  }

  const nameRect = [5, 3, 42, 12];
  const mpLabelRect = [57, 3, 15, 12];
  const mpValueRect = [75, 3, 86, 12];
  const selectedActor = engine._cc_engine_story_battle_strategy_menu_actor_slot();
  if (selectedActor >= 0) {
    const unit = engine._cc_engine_story_battle_actor_unit(selectedActor);
    const nameBytes = scene.targetPanel.characters.get(unit) ?? hexBytes('');
    drawGlyphBytes(
      context, scene.nameFont, nameBytes,
      x + 3 + nameRect[0], y + 3 + nameRect[1],
      '#000000', nameRect[2], scene.nameFont.cellWidth, 16,
    );
  }
  drawGlyphBytes(
    context, scene.dialogFont, encodeNativeGbkText('MP'),
    x + 3 + mpLabelRect[0], y + 3 + mpLabelRect[1],
    '#000000', mpLabelRect[2], dialogCellWidth, 12,
  );
  const mpX = x + 3 + mpValueRect[0];
  const mpY = y + 3 + mpValueRect[1];
  const mpWidth = mpValueRect[2];
  const mpHeight = mpValueRect[3];
  context.fillStyle = '#a0a0a0';
  context.fillRect(mpX, mpY, mpWidth, 1);
  context.fillRect(mpX, mpY, 1, mpHeight);
  context.fillStyle = '#696969';
  context.fillRect(mpX + 1, mpY + mpHeight - 1, mpWidth - 1, 1);
  context.fillRect(mpX + mpWidth - 1, mpY + 1, 1, mpHeight - 1);
  context.fillStyle = '#ffffff';
  context.fillRect(mpX + 1, mpY + 1, mpWidth - 2, mpHeight - 2);
  const percent = maxMp <= 0 ? 0 : Math.min(1, mp / maxMp);
  const fillWidth = Math.max(0, Math.trunc((mpWidth - 4) * percent));
  const mpBrush = strategy.progressBrushes.get(0x40);
  if (fillWidth > 0 && mpBrush) {
    context.drawImage(
      mpBrush,
      0, 0, 8, 8, mpX + 2, mpY + 2, fillWidth, mpHeight - 4,
    );
  }
  const mpText = encodeNativeGbkText(`${mp}/${maxMp}`);
  const mpTextWidth = nativeTextDisplayUnits(mpText) * dialogCellWidth;
  drawGlyphBytes(
    context, scene.dialogFont, mpText,
    mpX + mpWidth - mpTextWidth - 4, mpY + 1,
    '#000000', mpWidth - 4, dialogCellWidth, 12,
  );
  const cancelX = x + 3 + engine._cc_engine_story_battle_strategy_menu_cancel_x();
  const cancelY = y + 3 + engine._cc_engine_story_battle_strategy_menu_cancel_y();
  const cancelHovered = engine._cc_engine_story_battle_strategy_menu_cancel_hovered() !== 0;
  const cancelPressed = engine._cc_engine_story_battle_strategy_menu_cancel_pressed() !== 0;
  drawStrategyMenuButton(context, cancelX, cancelY, 75, 21, '', cancelHovered, cancelPressed);
  const cancelText = encodeNativeGbkText('\u53d6\u6d88');
  const cancelTextWidth = nativeTextDisplayUnits(cancelText) * dialogCellWidth;
  drawGlyphBytes(
    context, scene.dialogFont, cancelText,
    cancelX + Math.trunc((75 - cancelTextWidth) / 2), cancelY + 2,
    '#000000', 75, dialogCellWidth, 17,
  );
  context.restore();
}

const ITEM_EFFECT_LABELS = new Map([
  [63, '\u6062\u590dHP'],
  [64, '\u6062\u590dMP'],
  [65, '\u6cbb\u7597\u6df7\u4e71'],
  [66, '\u6cbb\u7597\u4e2d\u6bd2'],
  [67, '\u6cbb\u7597\u9ebb\u75f9'],
  [68, '\u6cbb\u7597\u7981\u5492'],
  [69, '\u6062\u590d\u72b6\u6001'],
  [70, '\u6b66\u529b\u4e0a\u5347'],
  [71, '\u667a\u529b\u4e0a\u5347'],
  [72, '\u7edf\u7387\u529b\u4e0a\u5347'],
  [73, '\u654f\u6377\u4e0a\u5347'],
  [74, '\u8fd0\u6c14\u4e0a\u5347'],
  [75, '\u7b49\u7ea7\u4e0a\u5347'],
  [76, '\u5175\u79cd\u4e0a\u5347'],
]);

function drawBattleItemMenu(context, engine, scene, clientX, clientY) {
  if (engine._cc_engine_story_battle_item_menu_visible() === 0) return;
  const items = scene.actionMenu?.items;
  if (!items) return;
  const x = clientX + engine._cc_engine_story_battle_item_menu_x();
  const y = clientY + engine._cc_engine_story_battle_item_menu_y();
  const width = engine._cc_engine_story_battle_item_menu_width();
  const height = engine._cc_engine_story_battle_item_menu_height();
  const listX = x + 3 + engine._cc_engine_story_battle_item_menu_list_x();
  const listY = y + 3 + engine._cc_engine_story_battle_item_menu_list_y();
  const listWidth = engine._cc_engine_story_battle_item_menu_list_width();
  const listHeight = engine._cc_engine_story_battle_item_menu_list_height();
  const count = engine._cc_engine_story_battle_item_menu_count();
  const selected = engine._cc_engine_story_battle_item_menu_selected_row();
  const scroll = engine._cc_engine_story_battle_item_menu_scroll_row();

  context.save();
  context.imageSmoothingEnabled = false;
  context.fillStyle = '#e3e3e3';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, width - 2, height - 2);
  fillNativePattern(
    context, saveListSurface(scene, 'dialogFace'),
    x + 3, y + 3, width - 6, height - 6, 3, 3,
  );
  context.fillStyle = '#000000';
  context.fillRect(x + 3, y + 3, width - 6, 1);
  context.fillRect(x + 3, y + 3, 1, height - 6);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 3, y + height - 3, width - 6, 1);
  context.fillRect(x + width - 3, y + 3, 1, height - 6);

  context.save();
  context.beginPath();
  context.rect(x + 3, y + 3, width - 6, height - 6);
  context.clip();
  fillNativePattern(
    context, saveListSurface(scene, 'normalEven'),
    listX, listY, listWidth, listHeight, listX, listY,
  );
  context.fillStyle = '#a0a0a0';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, listHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY + listHeight - 1, listWidth, 1);
  context.fillRect(listX + listWidth - 1, listY, 1, listHeight);

  const clientXList = listX + 2;
  const clientYList = listY + 2;
  const clientWidth = 237;
  const headerHeight = 16;
  const rowHeight = 17;
  const columnWidths = [123, 78, 36];
  const columnLeft = [
    clientXList,
    clientXList + columnWidths[0],
    clientXList + columnWidths[0] + columnWidths[1],
  ];
  const dialogCellWidth = scene.dialogFont.cellWidth;
  fillNativePattern(
    context, saveListSurface(scene, 'normalEven'),
    clientXList, clientYList, clientWidth, headerHeight, clientXList, clientYList,
  );
  const headers = [
    ['\u540d\u79f0', 'left'],
    ['\u529f\u6548', 'center'],
    ['\u5e93\u5b58', 'right'],
  ];
  for (let index = 0; index < headers.length; index += 1) {
    const bytes = encodeNativeGbkText(headers[index][0]);
    const textWidth = nativeTextDisplayUnits(bytes) * dialogCellWidth;
    const left = headers[index][1] === 'center'
      ? columnLeft[index] + Math.trunc((columnWidths[index] - textWidth) / 2)
      : headers[index][1] === 'right'
        ? columnLeft[index] + columnWidths[index] - textWidth
        : columnLeft[index];
    drawGlyphBytes(
      context, scene.dialogFont, bytes, left, clientYList,
      '#000000', columnWidths[index], dialogCellWidth, headerHeight,
    );
    if (index > 0) {
      context.fillStyle = '#737373';
      context.fillRect(columnLeft[index] - 1, clientYList, 1, headerHeight);
      context.fillStyle = '#e3e3e3';
      context.fillRect(columnLeft[index], clientYList, 1, headerHeight);
    }
  }

  const contentY = clientYList + headerHeight;
  const listClientHeight = listHeight - 4;
  const visibleRows = Math.min(
    Math.max(0, count - scroll),
    Math.max(0, Math.ceil((listClientHeight - headerHeight) / rowHeight)),
  );
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const row = scroll + visible;
    const rowTop = contentY + visible * rowHeight;
    const isSelected = row === selected;
    const surface = isSelected
      ? saveListSurface(scene, 'selected')
      : saveListSurface(scene, 'normalEven');
    fillNativePattern(
      context, surface, clientXList, rowTop, clientWidth, rowHeight,
      clientXList, clientY + row * rowHeight,
    );
    const color = isSelected
      ? '#ffffff'
      : row % 2 === 0 ? '#202020' : '#000000';
    const icon = items.icons.get(engine._cc_engine_story_battle_item_menu_row_icon(row));
    if (icon) context.drawImage(icon, columnLeft[0] + 1, rowTop, 16, 16);
    const namePointer = engine._cc_engine_story_battle_item_menu_row_name(row);
    const nameLength = engine._cc_engine_story_battle_item_menu_row_name_size(row);
    drawGlyphBytes(
      context, scene.dialogFont, readString(engine, namePointer, nameLength),
      columnLeft[0] + 17, rowTop, color,
      columnWidths[0] - 22, dialogCellWidth, rowHeight,
    );
    const effect = encodeNativeGbkText(
      ITEM_EFFECT_LABELS.get(engine._cc_engine_story_battle_item_menu_row_category(row)) ?? '--',
    );
    const effectWidth = nativeTextDisplayUnits(effect) * dialogCellWidth;
    drawGlyphBytes(
      context, scene.dialogFont, effect,
      columnLeft[1] + Math.trunc((columnWidths[1] - effectWidth) / 2),
      rowTop, color, columnWidths[1], dialogCellWidth, rowHeight,
    );
    const stock = encodeNativeGbkText(
      String(engine._cc_engine_story_battle_item_menu_row_stock(row)),
    );
    const stockWidth = nativeTextDisplayUnits(stock) * dialogCellWidth;
    drawGlyphBytes(
      context, scene.dialogFont, stock,
      columnLeft[2] + columnWidths[2] - stockWidth - 5,
      rowTop, color, columnWidths[2], dialogCellWidth, rowHeight,
    );
  }
  context.restore();

  const cancelX = x + 3 + engine._cc_engine_story_battle_item_menu_cancel_x();
  const cancelY = y + 3 + engine._cc_engine_story_battle_item_menu_cancel_y();
  if (listY + listHeight < cancelY) {
    drawStrategyMenuButton(
      context, cancelX, cancelY, 75, 21, '',
      engine._cc_engine_story_battle_item_menu_cancel_hovered() !== 0,
      engine._cc_engine_story_battle_item_menu_cancel_pressed() !== 0,
    );
    const cancelText = encodeNativeGbkText('\u53d6\u6d88');
    const cancelTextWidth = nativeTextDisplayUnits(cancelText) * dialogCellWidth;
    drawGlyphBytes(
      context, scene.dialogFont, cancelText,
      cancelX + Math.trunc((75 - cancelTextWidth) / 2), cancelY + 2,
      '#000000', 75, dialogCellWidth, 17,
    );
  }
  context.restore();
}

function nativeWrappedGlyphLines(text, cellWidth, maxWidth) {
  const source = text instanceof Uint8Array
    ? text
    : encodeNativeGbkText(String(text ?? ''));
  const maximumCells = Math.max(1, Math.floor(maxWidth / cellWidth));
  const lines = [];
  let line = [];
  let cells = 0;
  for (let index = 0; index < source.length; index += 1) {
    const first = source[index];
    const length = first >= 0x81 && index + 1 < source.length ? 2 : 1;
    if (first === 0x0a) {
      lines.push(Uint8Array.from(line));
      line = [];
      cells = 0;
      continue;
    }
    const width = length === 2 ? 2 : 1;
    if (cells > 0 && cells + width > maximumCells) {
      lines.push(Uint8Array.from(line));
      line = [];
      cells = 0;
    }
    for (let part = 0; part < length; part += 1) line.push(source[index + part]);
    index += length - 1;
    cells += width;
  }
  if (line.length > 0 || lines.length === 0) lines.push(Uint8Array.from(line));
  return lines;
}

function drawBattleStrategyDetail(context, engine, scene, clientX, clientY) {
  if (engine._cc_engine_story_battle_strategy_detail_visible() === 0) return;
  const effectId = engine._cc_engine_story_battle_strategy_detail_effect_id();
  const strategy = scene.actionMenu?.strategy;
  const effect = strategy?.effects.get(effectId);
  const detail = strategy?.details.get(effectId);
  if (!strategy || !effect || !detail) return;
  const x = clientX + engine._cc_engine_story_battle_strategy_detail_x();
  const y = clientY + engine._cc_engine_story_battle_strategy_detail_y();
  const template = scene.nativeDialogs.templates.get(285);
  if (!template) return;
  const [clientXOffset, clientYOffset] =
    template.nativeClientOriginPixels ?? [3, 3];
  const [windowWidth, windowHeight] = template.nativeWindowPixels ?? [269, 222];
  const [clientWidth, clientHeight] = template.nativeClientPixels ?? [263, 216];
  const cellWidth = scene.dialogFont.cellWidth;
  const controls = new Map(template.controls.map((control) => [control.id, control]));
  const drawText = (text, rect, align = 'left') => {
    const bytes = encodeNativeGbkText(text);
    const textWidth = nativeTextDisplayUnits(bytes) * cellWidth;
    const textX = align === 'center'
      ? x + clientXOffset + rect[0] + Math.trunc((rect[2] - textWidth) / 2)
      : align === 'right'
        ? x + clientXOffset + rect[0] + rect[2] - textWidth
        : x + clientXOffset + rect[0];
    drawGlyphBytes(
      context, scene.dialogFont, bytes, textX,
      y + clientYOffset + rect[1], '#000000',
      rect[2], cellWidth, rect[3],
    );
  };

  context.save();
  context.imageSmoothingEnabled = false;
  context.fillStyle = '#e3e3e3';
  context.fillRect(x, y, windowWidth, windowHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, windowWidth - 2, windowHeight - 2);
  const face = saveListSurface(scene, 'dialogFace');
  fillNativePattern(
    context, face, x + 2, y + 2, windowWidth - 4, windowHeight - 4, 0, 0,
  );
  context.fillStyle = '#696969';
  context.fillRect(x + windowWidth - 1, y + 1, 1, windowHeight - 2);
  context.fillStyle = '#7f7f7f';
  context.fillRect(x + 1, y + windowHeight - 1, windowWidth - 2, 1);
  fillNativePattern(
    context, face, x + clientXOffset, y + clientYOffset,
    clientWidth, clientHeight, 0, 0,
  );
  context.fillStyle = '#a0a0a0';
  context.fillRect(x + clientXOffset, y + clientYOffset, clientWidth, 1);
  context.fillRect(x + clientXOffset, y + clientYOffset, 1, clientHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(
    x + clientXOffset, y + clientYOffset + clientHeight - 1, clientWidth, 1,
  );
  context.fillRect(
    x + clientXOffset + clientWidth - 1, y + clientYOffset, 1, clientHeight,
  );

  const drawGroupBox = (rect, label) => {
    const left = x + clientXOffset + rect[0];
    const top = y + clientYOffset + rect[1];
    const right = left + Math.max(0, rect[2] - 2);
    const bottom = top + Math.max(6, rect[3] - 2);
    context.fillStyle = '#a0a0a0';
    context.fillRect(left, top + 6, 7, 1);
    context.fillRect(left, top + 6, 1, Math.max(0, bottom - top - 5));
    context.fillRect(right, top + 6, 1, Math.max(0, bottom - top - 5));
    context.fillRect(left, bottom, Math.max(0, right - left + 1), 1);
    context.fillStyle = '#ffffff';
    context.fillRect(left, top + rect[3] - 1, rect[2], 1);
    const labelBytes = encodeNativeGbkText(label);
    const labelWidth = nativeTextDisplayUnits(labelBytes) * cellWidth;
    const labelRight = left + 9 + Math.ceil(labelWidth) + 2;
    context.fillRect(left + 1, top + 7, rect[2] - 3, 1);
    context.fillRect(left + 1, top + 7, 1, rect[3] - 9);
    context.fillRect(left + rect[2] - 1, top + 7, 1, rect[3] - 9);
    context.fillStyle = '#a0a0a0';
    context.fillRect(labelRight, top + 6, Math.max(0, right - labelRight + 1), 1);
    drawGlyphBytes(
      context, scene.dialogFont, labelBytes, left + 9, top,
      '#000000', labelWidth + 2, cellWidth, 12,
    );
  };

  drawText('效果', [15, 57, 42, 12]);
  drawText(':', [62, 57, 12, 12]);
  drawText('消耗ＭＰ', [15, 75, 50, 12]);
  drawText(':', [62, 74, 12, 12]);
  drawGroupBox([189, 6, 68, 87], '可能范围');
  drawGroupBox([189, 99, 68, 87], '影响范围');
  const textRect = (id, fallback) => controls.get(id)?.nativeRectPixels ?? fallback;
  for (const control of template.controls) {
    const rect = control.nativeRectPixels;
    const staticClass = control.windowClass === 'Static' ||
      (typeof control.windowClass === 'object' &&
        control.windowClass?.ordinal === 130);
    if (!rect || !staticClass ||
        ((control.style ?? 0) & 0x00800000) === 0) {
      continue;
    }
    const left = x + clientXOffset + rect[0];
    const top = y + clientYOffset + rect[1];
    const type = (control.style ?? 0) & 0xf;
    context.fillStyle = '#a0a0a0';
    context.fillRect(left, top, rect[2], 1);
    context.fillRect(left, top, 1, rect[3]);
    if (type === 0) context.fillStyle = '#f0f0f0';
    context.fillRect(left + rect[2] - 1, top + 1, 1, rect[3] - 1);
    context.fillRect(left + 1, top + rect[3] - 1, rect[2] - 1, 1);
  }
  drawText(effect.name, textRect(1314, [59, 18, 96, 12]), 'center');
  drawText(effect.effectText, textRect(1023, [72, 57, 53, 12]), 'center');
  drawText(String(effect.cost), textRect(1010, [107, 75, 18, 12]), 'right');

  const descriptionRect = textRect(1317, [6, 102, 177, 84]);
  const lineHeight = 12;
  nativeWrappedGlyphLines(detail.description, cellWidth, descriptionRect[2] - 2)
    .slice(0, Math.floor(descriptionRect[3] / lineHeight))
    .forEach((line, index) => {
      drawGlyphBytes(
        context, scene.dialogFont, line,
        x + clientXOffset + descriptionRect[0] + 1,
        y + clientYOffset + descriptionRect[1] + index * lineHeight,
        '#000000', descriptionRect[2] - 2, cellWidth, lineHeight,
      );
    });

  const largeIcon = strategy.largeIcons.get(detail.iconIndex);
  const iconRect = textRect(1318, [18, 9, 30, 30]);
  if (largeIcon) {
    context.drawImage(
      largeIcon,
      x + clientXOffset + iconRect[0] +
        Math.trunc((iconRect[2] - 30) / 2),
      y + clientYOffset + iconRect[1] +
        Math.trunc((iconRect[3] - 30) / 2),
      30, 30,
    );
  }
  const hitareaIndex = (detail.targetShape & 0xff) === 0xff
    ? 0x10
    : detail.targetShape & 0xff;
  const effareaIndex = (detail.effectShape & 0xff) === 0xff
    ? 1
    : detail.effectShape & 0xff;
  const hitarea = scene.strategyRangeFrame('hit', hitareaIndex);
  const effarea = scene.strategyRangeFrame('effect', effareaIndex);
  const hitRect = textRect(1319, [197, 21, 54, 65]);
  const effectRect = textRect(1320, [197, 114, 54, 65]);
  if (hitarea) {
    context.drawImage(
      hitarea, x + clientXOffset + hitRect[0], y + clientYOffset + hitRect[1],
      hitRect[2], hitRect[3],
    );
  }
  if (effarea) {
    context.drawImage(
      effarea, x + clientXOffset + effectRect[0],
      y + clientYOffset + effectRect[1], effectRect[2], effectRect[3],
    );
  }

  const confirmHovered =
    engine._cc_engine_story_battle_strategy_detail_confirm_hovered() !== 0;
  const confirmPressed =
    engine._cc_engine_story_battle_strategy_detail_confirm_pressed() !== 0;
  const confirmRect = textRect(2, [189, 191, 68, 20]);
  const confirmX = x + clientXOffset + confirmRect[0];
  const confirmY = y + clientYOffset + confirmRect[1];
  drawStrategyMenuButton(
    context, confirmX, confirmY, confirmRect[2], confirmRect[3], '',
    confirmHovered, confirmPressed,
  );
  const confirmText = encodeNativeGbkText('确认');
  const confirmWidth = nativeTextDisplayUnits(confirmText) * cellWidth;
  drawGlyphBytes(
    context, scene.dialogFont, confirmText,
    confirmX + Math.trunc((confirmRect[2] - confirmWidth) / 2), confirmY + 2,
    '#000000', confirmRect[2], cellWidth, confirmRect[3] - 3,
  );
  context.restore();
}

function paletteColor(scene, index, fallback = '#000000') {
  if (!scene.palette || index * 3 + 2 >= scene.palette.length) return fallback;
  const [red, green, blue] = nativePaletteRgb(scene.palette, index);
  return `rgb(${red},${green},${blue})`;
}

function nativeSceneTextColor(scene, index, fallback = '#000000') {
  if (!scene.palette || index * 3 + 2 >= scene.palette.length) return fallback;
  return `rgb(${scene.palette[index * 3] * 0x10},${scene.palette[index * 3 + 1] * 0x10},${scene.palette[index * 3 + 2] * 0x10})`;
}

function targetPanelResource(scene, selector) {
  return scene.targetPanel.resources.find((row) => 'kind' in selector
    ? row.kind === selector.kind
    : row.itemSlot === selector.itemSlot);
}

function targetPanelBar(scene, kind) {
  return scene.targetPanel.resources.find((row) => row.barKind === kind);
}

function drawTargetPanelBar(context, scene, kind, x, y, width) {
  const row = targetPanelBar(scene, kind);
  if (!row || width <= 0) return;
  for (let offset = 0; offset < width; offset += row.width) {
    context.drawImage(row.image, x + offset, y);
  }
}

function drawTargetPanelIcon(context, scene, selector, x, y) {
  const row = targetPanelResource(scene, selector);
  if (row) context.drawImage(row.image, x, y);
}

function darkenedTargetFrame(context, scene, key, x, y, width, height) {
  if (scene.targetResultFrame?.key === key) return scene.targetResultFrame.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const frameContext = canvas.getContext('2d');
  frameContext.drawImage(context.canvas, x, y, width, height, 0, 0, width, height);
  const image = frameContext.getImageData(0, 0, width, height);
  for (let offset = 0; offset < image.data.length; offset += 4) {
    const color = [
      image.data[offset + 2] >> 4,
      image.data[offset] >> 4,
      image.data[offset + 1] >> 4,
    ];
    const index = paletteColorIndex(color, scene.palette);
    const paletteOffset = index * 3;
    const darkened = scene.paletteLookup[
      Math.max(0, (scene.palette[paletteOffset] >> 4) - 4) * 0x100 +
      Math.max(0, (scene.palette[paletteOffset + 1] >> 4) - 4) * 0x10 +
      Math.max(0, (scene.palette[paletteOffset + 2] >> 4) - 4)
    ] ?? 0;
    const [red, green, blue] = nativePaletteRgb(scene.palette, darkened);
    image.data[offset] = red;
    image.data[offset + 1] = green;
    image.data[offset + 2] = blue;
  }
  frameContext.putImageData(image, 0, 0);
  scene.targetResultFrame = { key, canvas };
  return canvas;
}

const NATIVE_TARGET_PANEL_TICK_MS = 50;

/**
 * 0x450984/0x450036 presentation schedule. The original draws a static row,
 * rolls the three values for five ticks, waits four ticks in the detailed
 * branch, then rolls the equipment row for four ticks and performs the final
 * four/eight-tick hold.
 */
function nativeTargetPanelTimeline(options, detail, started) {
  const finalWaitTicks = Math.max(4, options.finalWaitTicks ?? (detail ? 8 : 4));
  const itemGrowth0 = options.equipmentGrowth?.[0] ?? 0;
  const itemGrowth1 = options.equipmentGrowth?.[1] ?? 0;
  const hasItemGrowth = detail && (itemGrowth0 !== 0 || itemGrowth1 !== 0);
  const itemStartTick = detail ? 10 : 6;
  const itemEndTick = itemStartTick + (hasItemGrowth ? 4 : 0);
  const endTick = itemEndTick + finalWaitTicks;
  const tick = Math.max(
    0,
    Math.floor((nativePlaybackNowMs() - started) / NATIVE_TARGET_PANEL_TICK_MS),
  );
  let phase = 'static';
  let valueFrame = 0;
  let itemFrame = 0;
  if (tick >= 1 && tick <= 5) {
    phase = 'values';
    valueFrame = tick - 1;
  } else if (detail && tick >= 6 && tick < itemStartTick) {
    phase = 'detail-hold';
    valueFrame = 4;
  } else if (hasItemGrowth && tick >= itemStartTick && tick < itemEndTick) {
    phase = 'items';
    valueFrame = 4;
    itemFrame = tick - itemStartTick;
  } else if (tick >= itemEndTick) {
    phase = 'final-hold';
    valueFrame = 4;
    itemFrame = hasItemGrowth ? 4 : 0;
  }
  return {
    tick,
    phase,
    valueFrame,
    itemFrame,
    hasItemGrowth,
    durationMs: endTick * NATIVE_TARGET_PANEL_TICK_MS,
  };
}

function nativeTargetPanelValue(currentValue, change, frame) {
  return currentValue - change + Math.trunc(change / 4) * (4 - frame);
}

function nativeTargetPanelItemValue(
  startValue, growthValue, timeline, phase,
) {
  if (startValue < 0 || startValue === 0xff) return '--';
  if (phase === 'static') return String(startValue);
  if (!timeline.hasItemGrowth) return String(startValue);
  const frame = phase === 'items' ? 3 - timeline.itemFrame : 0;
  return String(startValue + growthValue - Math.trunc(growthValue / 4) * frame);
}

function nativeProjectBattleViewportCoordinate(
  sourceX, sourceY, width, height, objectX, objectY, objectId,
  cameraX, cameraY, viewWidth, viewHeight,
) {
  const cameraCellX = Math.trunc(cameraX / BATTLE_TILE);
  const cameraCellY = Math.trunc(cameraY / BATTLE_TILE);
  let x = ((sourceX & 0xff) - cameraCellX) & 0xff;
  let y = (((sourceY & 0xff) - cameraCellY) & 0xff);
  const oldX = x;
  const oldY = y;
  const halfWidth = Math.trunc(viewWidth / 0x60) & 0xff;
  const halfHeight = Math.trunc(viewHeight / 0x60) & 0xff;
  const step = (width & 0xff) > 0x7f ? (width & 0xff) - 0x100 : width & 0xff;
  if ((objectId & 0xff) === 0xff) {
    x = (x + (x < halfWidth ? 1 : -step)) & 0xff;
    y = (y + (y < halfHeight ? 0 : -(height - 1))) & 0xff;
    return [x, y];
  }

  const targetX = ((objectX & 0xff) - cameraCellX) & 0xff;
  const targetY = ((objectY & 0xff) - cameraCellY) & 0xff;
  x = (x + (oldX < halfWidth ? 1 : -step)) & 0xff;
  y = (y + (oldY < halfHeight ? 0 : -(height - 1))) & 0xff;
  if (
    x <= targetX && targetX < x + width &&
    y <= targetY && targetY < y + height
  ) {
    if (oldX < halfWidth && width <= oldX) {
      x = (x - (step + 1)) & 0xff;
    } else if (
      halfWidth <= oldX &&
      width < Math.trunc(viewWidth / BATTLE_TILE) - oldX
    ) {
      x = (x + step + 1) & 0xff;
    }
    coordinateLoop: for (;;) {
      while (true) {
        if (
          targetX < x || x + width <= targetX ||
          targetY < y || y + height <= targetY
        ) break coordinateLoop;
        if (halfHeight <= oldY) break;
        y = (y + 1) & 0xff;
        if (Math.trunc(viewHeight / BATTLE_TILE) <= y + height) {
          break coordinateLoop;
        }
      }
      y = (y - 1) & 0xff;
      if (y === 0) break;
    }
  }
  return [x, y];
}

function drawBattleResourcePanel(context, engine, scene, clientX, clientY, options) {
  const {
    slot: targetSlot, hpDamage, mpDamage, panelKey, defaultInfo = false,
    objectSelector = targetSlot, statusGain = 0,
    equipmentGrowth = [0, 0], finalWaitTicks,
    hpBefore = null, mpBefore = null, levelBefore = null,
    maxHpBefore = null, maxMpBefore = null,
    unitExperienceBefore = null,
    equipment0ExperienceBefore = null,
    equipment1ExperienceBefore = null,
  } = options;
  const targetX = engine._cc_engine_story_battle_actor_x(targetSlot);
  const targetY = engine._cc_engine_story_battle_actor_y(targetSlot);
  const cameraX = engine._cc_engine_story_battle_camera_x();
  const cameraY = engine._cc_engine_story_battle_camera_y();
  const detail = engine._cc_engine_story_battle_actor_render_mode(targetSlot) === 0;
  const frameHeight = defaultInfo ? 2 : detail ? 3 : 2;
  let start = scene.battleTargetPanelStarted;
  if (!start || scene.battleTargetPanelKey !== panelKey) {
    start = nativePlaybackNowMs();
    scene.battleTargetPanelStarted = start;
    scene.battleTargetPanelSlot = targetSlot;
    scene.battleTargetPanelKey = panelKey;
  }
  const timeline = defaultInfo
    ? { phase: 'static', tick: 0, valueFrame: 0, itemFrame: 0,
        hasItemGrowth: false, durationMs: Number.POSITIVE_INFINITY }
    : nativeTargetPanelTimeline({
        equipmentGrowth, finalWaitTicks,
      }, detail, start);
  const framePhase = timeline.phase === 'static' ? 0 : timeline.tick & 1;
  const [frameCellX, frameCellY] = nativeProjectBattleViewportCoordinate(
    targetX, targetY, 4, frameHeight,
    targetX, targetY, objectSelector,
    cameraX, cameraY,
    battleViewWidth(engine), battleViewHeight(engine),
  );
  const frameX = clientX + frameCellX * BATTLE_TILE;
  const frameY = clientY + battleViewTop(engine) + frameCellY * BATTLE_TILE;
  const frameWidth = 4 * BATTLE_TILE;
  const framePixelHeight = frameHeight * BATTLE_TILE;
  const key = `${panelKey}:${frameCellX}:${frameCellY}:${frameHeight}:${framePhase}`;
  const frame = darkenedTargetFrame(
    context, scene, key, frameX, frameY, frameWidth, framePixelHeight,
  );
  context.drawImage(frame, frameX, frameY);

  context.save();
  context.imageSmoothingEnabled = false;
  for (let edge = 0; edge < 3; edge += 1) {
    context.fillStyle = paletteColor(scene, 0x1d + edge);
    context.fillRect(frameX + frameWidth - 3 + edge, frameY, 1, framePixelHeight);
    context.fillRect(frameX, frameY + framePixelHeight - 3 + edge, frameWidth, 1);
  }
  context.fillStyle = paletteColor(scene, 0x18);
  context.fillRect(frameX, frameY, frameWidth, 1);
  context.fillRect(frameX, frameY, 1, framePixelHeight);

  const textX = frameX + 8;
  const panelX = frameX + 0x30;
  const foreground = paletteColor(scene, 0x12);
  const shadow = paletteColor(scene, 0x1f);
  const unitId = engine._cc_engine_story_battle_actor_unit(targetSlot);
  const classId = engine._cc_engine_story_battle_actor_class(targetSlot);
  const currentLevel = engine._cc_engine_story_battle_actor_level(targetSlot);
  const level = levelBefore ?? currentLevel;
  const hp = engine._cc_engine_story_battle_actor_hp(targetSlot);
  const currentMaxHp = engine._cc_engine_story_battle_actor_max_hp(targetSlot);
  const maxHp = maxHpBefore ?? currentMaxHp;
  const mp = engine._cc_engine_story_battle_actor_mp(targetSlot);
  const currentMaxMp = engine._cc_engine_story_battle_actor_max_mp(targetSlot);
  const maxMp = maxMpBefore ?? currentMaxMp;
  // 0x406650 returns character +0x2D. Despite the old port naming this a
  // status flag, 0x45119F uses it for the detailed panel's third gauge.
  const currentStatus = engine._cc_engine_story_battle_actor_experience(targetSlot);
  const status = unitExperienceBefore ?? currentStatus;
  const name = scene.targetPanel.characters.get(unitId) ?? hexBytes('');
  const className = scene.targetPanel.classes.get(classId) ?? hexBytes('');
  const drawText = (bytes, x, y, color = foreground, shadowColor = shadow) => {
    if (shadowColor !== null) {
      for (const [offsetX, offsetY] of [
        [-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1],
      ]) {
        drawGlyphBytes(
          context, scene.nameFont, bytes, x + offsetX, y + offsetY,
          shadowColor, 0x120, 8, 16,
        );
      }
    }
    drawGlyphBytes(context, scene.nameFont, bytes, x, y, color, 0x120, 8, 16);
  };
  // 0x44FC4B returns the outer panel cell. 0x450036 uses that cell's top
  // edge directly for the detailed header, while 0x450984 first advances by
  // 8 pixels for its compact header. The gauge and icon rows below use the
  // same absolute offsets as their native drawing calls; adding panelY here
  // shifted every row down and made the rows overlap the frame edges.
  const headerY = defaultInfo ? frameY + 4 : detail ? frameY : frameY + 8;
  if (defaultInfo) {
    const renderMode = engine._cc_engine_story_battle_actor_render_mode(targetSlot);
    const flags = engine._cc_engine_story_battle_actor_flags(targetSlot);
    const nameGreen = renderMode === 0 && (flags & 2) !== 0 ? 0x18 : 0x12;
    const nameOutline = renderMode === 0
      ? 0x2a
      : renderMode === 1 ? 0xad : 0xac;
    drawText(
      name, textX, headerY,
      paletteColor(scene, nameGreen), paletteColor(scene, nameOutline),
    );
    drawText(
      className,
      textX + 9 * 8,
      headerY,
      foreground,
      null,
    );
    drawText(
      asciiBytes(` Lv${String(level).padStart(2, ' ')}`),
      textX + 9 * 8 + className.length * 8,
      headerY,
      foreground,
      null,
    );
  } else {
    const renderMode = engine._cc_engine_story_battle_actor_render_mode(targetSlot);
    const nameOutline = renderMode === 0
      ? 0x2a
      : renderMode === 1 ? 0xad : 0xac;
    drawText(name, textX, headerY, foreground, paletteColor(scene, nameOutline));
    drawText(asciiBytes(`Lv${level}`), textX + 9 * 8, headerY);
    drawText(className, textX + 14 * 8, headerY);
  }

  const hpChange = hpBefore === null ? hpDamage : hpBefore - hp;
  const mpChange = mpBefore === null ? mpDamage : mpBefore - mp;
  const displayHp = timeline.phase === 'static'
    ? (hpBefore ?? hp - hpDamage)
    : nativeTargetPanelValue(hpBefore ?? hp, hpChange, timeline.valueFrame);
  const displayMp = timeline.phase === 'static'
    ? (mpBefore ?? mp - mpDamage)
    : nativeTargetPanelValue(mpBefore ?? mp, mpChange, timeline.valueFrame);
  const displayStatus = timeline.phase === 'static'
    ? status
    : nativeTargetPanelValue(status, statusGain, timeline.valueFrame);
  const firstBarY = defaultInfo
    ? frameY + 0x20 : frameY + (detail ? 0x20 : 0x28);
  const barStep = 0x18;
  const bars = [
    { kind: 0, y: firstBarY, textY: defaultInfo ? frameY + 0x18 : firstBarY,
      value: displayHp, max: maxHp },
    { kind: 1, y: firstBarY + barStep,
      textY: defaultInfo ? frameY + 0x30 : firstBarY + barStep,
      value: displayMp, max: maxMp },
    ...(detail && !defaultInfo
      ? [{ kind: 2, y: firstBarY + barStep * 2,
          textY: firstBarY + barStep * 2, value: displayStatus, max: 100 }]
      : []),
  ];
  for (let index = 0; index < bars.length; index += 1) {
    drawTargetPanelIcon(
      context,
      scene,
      { kind: index },
      textX + 8,
      defaultInfo ? bars[index].y - 8 : firstBarY + index * barStep,
    );
  }
  for (const bar of bars) {
    context.fillStyle = shadow;
    context.fillRect(panelX, bar.y, 0x80, 8);
    const percent = bar.max === 0 ? 0 : Math.trunc(Math.trunc(bar.value * 100 / bar.max) * 0x80 / 100);
    drawTargetPanelBar(context, scene, bar.kind, panelX, bar.y, Math.max(0, Math.min(0x80, percent)));
    const textY = bar.textY ?? bar.y;
    drawText(asciiBytes(String(bar.value)), panelX + 0x38 - String(bar.value).length * 8, textY);
    drawText(hexBytes('2f'), panelX + 0x40, textY);
    drawText(asciiBytes(String(bar.max)), panelX + 0x68 - String(bar.max).length * 8, textY);
  }
  let itemDisplay0 = null;
  let itemDisplay1 = null;
  if (detail && !defaultInfo) {
    const itemY = frameY + 0x70;
    const first = engine._cc_engine_story_battle_actor_equipment(targetSlot, 0);
    const second = engine._cc_engine_story_battle_actor_equipment(targetSlot, 1);
    if (first !== 0xff) {
      drawTargetPanelIcon(context, scene, { itemSlot: 0 }, textX + 0x10, itemY);
      const experience = equipment0ExperienceBefore ??
        engine._cc_engine_story_battle_actor_equipment_experience(targetSlot, 0);
      itemDisplay0 = nativeTargetPanelItemValue(
        experience, equipmentGrowth[0] ?? 0, timeline, timeline.phase,
      );
      drawText(
        asciiBytes(itemDisplay0),
        textX + 6 * 8, itemY + 8, foreground, null,
      );
    }
    if (second !== 0xff) {
      drawTargetPanelIcon(context, scene, { itemSlot: 1 }, textX + 0x68, itemY);
      const experience = equipment1ExperienceBefore ??
        engine._cc_engine_story_battle_actor_equipment_experience(targetSlot, 1);
      itemDisplay1 = nativeTargetPanelItemValue(
        experience, equipmentGrowth[1] ?? 0, timeline, timeline.phase,
      );
      drawText(
        asciiBytes(itemDisplay1),
        textX + 0x11 * 8, itemY + 8, foreground, null,
      );
    }
  }
  if (defaultInfo) {
    const footerY = frameY + 0x4b;
    const renderMode = engine._cc_engine_story_battle_actor_render_mode(targetSlot);
    if (renderMode === 0) {
      drawText(asciiBytes('Exp'), textX + 8, footerY, foreground, null);
      const experience = engine._cc_engine_story_battle_actor_experience(targetSlot);
      drawText(
        asciiBytes(
          experience < 0 || experience === 0xff
            ? 'MAX'
            : String(experience).padStart(3, ' '),
        ),
        textX + 48,
        footerY,
        foreground,
        null,
      );
    } else {
      const affiliation = engine._cc_engine_story_battle_actor_affiliation(targetSlot);
      drawText(
        affiliation < 0x23 ? hexBytes('d3d1befc') : hexBytes('b5d0befc'),
        textX + 8,
        footerY,
        paletteColor(scene, affiliation < 0x23 ? 0x24 : 0x35),
        null,
      );
    }
    const terrain = engine._cc_engine_story_battle_actor_terrain(targetSlot);
    drawText(
      scene.targetPanel.terrains.get(terrain) ?? asciiBytes(String(terrain)),
      textX + 88,
      footerY,
      paletteColor(scene, 0x53),
      null,
    );
    const adaptation = engine._cc_engine_story_battle_actor_terrain_adaptation(targetSlot);
    drawText(
      asciiBytes(`${String(adaptation * 10).padStart(4, ' ')}%`),
      textX + 88 + (scene.targetPanel.terrains.get(terrain)?.length ?? String(terrain).length) * 8,
      footerY,
      foreground,
      null,
    );
  }
  context.restore();
  context.canvas.dataset.battleResourcePanel = panelKey;
  context.canvas.dataset.battleTargetSlot = String(targetSlot);
  context.canvas.dataset.battleResourcePanelCell = `${frameCellX},${frameCellY}`;
  context.canvas.dataset.battleResourcePanelFrameY = String(frameY);
  context.canvas.dataset.battleResourcePanelHeaderOffsetY = String(headerY - frameY);
  context.canvas.dataset.battleResourcePanelFirstBarOffsetY = String(firstBarY - frameY);
  context.canvas.dataset.battleResourcePanelSecondBarOffsetY = String(firstBarY + barStep - frameY);
  context.canvas.dataset.battleResourcePanelThirdBarOffsetY = String(
    detail && !defaultInfo ? firstBarY + barStep * 2 - frameY : -1,
  );
  context.canvas.dataset.battleResourcePanelItemOffsetY = String(
    detail && !defaultInfo ? 0x70 : -1,
  );
  context.canvas.dataset.battleResourcePanelBranch = defaultInfo
    ? 'information' : detail ? 'detail' : 'compact';
  context.canvas.dataset.battleResourcePanelPhase = timeline.phase;
  context.canvas.dataset.battleResourcePanelValueFrame = String(timeline.valueFrame);
  context.canvas.dataset.battleResourcePanelItemFrame = String(timeline.itemFrame);
  context.canvas.dataset.battleResourcePanelStatus = String(status);
  context.canvas.dataset.battleResourcePanelLevel = String(level);
  context.canvas.dataset.battleResourcePanelMaxHp = String(maxHp);
  context.canvas.dataset.battleResourcePanelMaxMp = String(maxMp);
  context.canvas.dataset.battleResourcePanelItemExperience0 = String(itemDisplay0);
  context.canvas.dataset.battleResourcePanelItemExperience1 = String(itemDisplay1);
}

function nativeBattleStatSettlementPresentation(engine, scene) {
  const serial = engine._cc_engine_story_battle_stat_settlement_serial();
  if (serial <= 0) {
    scene.battleStatSettlementSerialSeen = 0;
    scene.battleStatSettlement = null;
    return null;
  }
  if (engine._cc_engine_story_battle_attack_result_visible() !== 0) {
    scene.battleStatSettlement = null;
    return null;
  }
  if (scene.battleStatSettlementSerialSeen === undefined) {
    scene.battleStatSettlementSerialSeen = serial;
    return null;
  }
  let presentation = scene.battleStatSettlement;
  if (serial !== scene.battleStatSettlementSerialSeen) {
    scene.battleStatSettlementSerialSeen = serial;
    const slot = engine._cc_engine_story_battle_stat_settlement_slot();
    const detail = slot >= 0 &&
      engine._cc_engine_story_battle_actor_render_mode(slot) === 0;
    const unitExperienceBefore =
      engine._cc_engine_story_battle_stat_settlement_unit_experience_before();
    const equipment0ExperienceBefore =
      engine._cc_engine_story_battle_stat_settlement_equipment0_experience_before();
    const equipment1ExperienceBefore =
      engine._cc_engine_story_battle_stat_settlement_equipment1_experience_before();
    const clampGrowth = (start, growth) => start < 0 || start === 0xff
      ? 0 : Math.max(0, Math.min(growth, 100 - start));
    const equipmentGrowth = [
      clampGrowth(
        equipment0ExperienceBefore,
        engine._cc_engine_story_battle_stat_settlement_equipment0_experience(),
      ),
      clampGrowth(
        equipment1ExperienceBefore,
        engine._cc_engine_story_battle_stat_settlement_equipment1_experience(),
      ),
    ];
    presentation = {
      serial,
      started: nativePlaybackNowMs(),
      slot,
      hpGain: engine._cc_engine_story_battle_stat_settlement_hp_gain(),
      mpGain: engine._cc_engine_story_battle_stat_settlement_mp_gain(),
      unitGain: clampGrowth(
        unitExperienceBefore,
        engine._cc_engine_story_battle_stat_settlement_unit_experience(),
      ),
      equipmentGrowth,
      hpBefore: engine._cc_engine_story_battle_stat_settlement_hp_before(),
      mpBefore: engine._cc_engine_story_battle_stat_settlement_mp_before(),
      levelBefore: engine._cc_engine_story_battle_stat_settlement_level_before(),
      maxHpBefore: engine._cc_engine_story_battle_stat_settlement_max_hp_before(),
      maxMpBefore: engine._cc_engine_story_battle_stat_settlement_max_mp_before(),
      unitExperienceBefore,
      equipment0ExperienceBefore,
      equipment1ExperienceBefore,
      finalWaitTicks: 8,
      durationMs: nativeTargetPanelTimeline(
        { equipmentGrowth, finalWaitTicks: 8 }, detail, 0,
      ).durationMs,
    };
    scene.battleStatSettlement = presentation;
  } else if (!presentation || presentation.serial !== serial) {
    return null;
  }
  if (presentation.slot < 0 ||
      nativePlaybackNowMs() - presentation.started >= presentation.durationMs) {
    scene.battleStatSettlement = null;
    scene.targetResultFrame = null;
    return null;
  }
  return presentation;
}

function drawBattleHoverUnitPanel(context, engine, scene, clientX, clientY) {
  delete context.canvas.dataset.battleHoverPanel;
  delete context.canvas.dataset.battleHoverSuppressed;
  const slot = engine._cc_engine_story_battle_hover_slot();
  const phase = engine._cc_engine_story_battle_phase();
  if (nativeBattleStatSettlementPresentation(engine, scene)) {
    context.canvas.dataset.battleHoverSuppressed = 'settlement';
    return;
  }
  if (slot < 0 || (phase !== 0 && phase !== 1) ||
      engine._cc_engine_story_battle_attack_result_visible() !== 0) {
    context.canvas.dataset.battleHoverSuppressed = 'phase';
    return;
  }
  drawBattleResourcePanel(context, engine, scene, clientX, clientY, {
    slot,
    hpDamage: 0,
    mpDamage: 0,
    panelKey: `hover:${slot}`,
    defaultInfo: true,
    objectSelector: 0xff,
  });
  context.canvas.dataset.battleHoverPanel = String(slot);
}

function drawTargetResourcePanel(context, engine, scene, clientX, clientY) {
  const visible = engine._cc_engine_story_battle_attack_result_visible() !== 0;
  const slot = engine._cc_engine_story_battle_attack_target();
  if (!visible || slot < 0) {
    scene.targetResultFrame = null;
    delete context.canvas.dataset.battleTargetPanel;
    return;
  }
  drawBattleResourcePanel(context, engine, scene, clientX, clientY, {
    slot,
    hpDamage: engine._cc_engine_story_battle_attack_damage(),
    mpDamage: engine._cc_engine_story_battle_attack_mp_damage(),
    panelKey: `attack:${slot}`,
  });
  context.canvas.dataset.battleTargetPanel = '1';
}

function drawBattleStatSettlementPanel(context, engine, scene, clientX, clientY) {
  const presentation = nativeBattleStatSettlementPresentation(engine, scene);
  if (!presentation) {
    delete context.canvas.dataset.battleStatSettlement;
    delete context.canvas.dataset.battleStatSettlementSlot;
    return;
  }
  drawBattleResourcePanel(context, engine, scene, clientX, clientY, {
    slot: presentation.slot,
    hpDamage: -presentation.hpGain,
    mpDamage: -presentation.mpGain,
    statusGain: presentation.unitGain,
    equipmentGrowth: presentation.equipmentGrowth,
    hpBefore: presentation.hpBefore,
    mpBefore: presentation.mpBefore,
    levelBefore: presentation.levelBefore,
    maxHpBefore: presentation.maxHpBefore,
    maxMpBefore: presentation.maxMpBefore,
    unitExperienceBefore: presentation.unitExperienceBefore,
    equipment0ExperienceBefore: presentation.equipment0ExperienceBefore,
    equipment1ExperienceBefore: presentation.equipment1ExperienceBefore,
    finalWaitTicks: presentation.finalWaitTicks,
    panelKey: `settlement:${presentation.serial}`,
  });
  context.canvas.dataset.battleStatSettlement = String(presentation.serial);
  context.canvas.dataset.battleStatSettlementSlot = String(presentation.slot);
}

function drawPartySetupText(
  context, scene, value, x, y, color, maxWidth = 400, align = 'left',
  options = {},
) {
  const bytes = typeof value === 'string'
    ? encodeNativeGbkText(value)
    : value;
  const font = scene.partySetup.font;
  const width = nativeTextDisplayUnits(bytes) * font.cellWidth;
  const drawX = align === 'center'
    ? x + Math.trunc((maxWidth - width) / 2)
    : align === 'right' ? x + maxWidth - width : x;
  if (options.shadowColor) {
    drawGlyphBytes(
      context,
      font,
      bytes,
      drawX + (options.shadowOffsetX ?? 2),
      y + (options.shadowOffsetY ?? 4),
      options.shadowColor,
      Math.max(0, maxWidth),
      font.cellWidth,
      12,
    );
  }
  drawGlyphBytes(
    context,
    font,
    bytes,
    drawX,
    y,
    color,
    Math.max(0, maxWidth),
    font.cellWidth,
    12,
  );
  return width;
}

let partySetupFacePatternCanvas = null;

function partySetupFacePattern(scene) {
  if (partySetupFacePatternCanvas) return partySetupFacePatternCanvas;
  const bytes = scene.nativeDialogs.saveListPattern;
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const painter = canvas.getContext('2d');
  const image = painter.createImageData(48, 48);
  const shades = new Map([[20, 0xff], [21, 0xff], [22, 0xf0]]);
  for (let index = 0; index < bytes.length; index += 1) {
    const shade = shades.get(bytes[index]) ?? 0;
    const offset = index * 4;
    image.data[offset] = shade;
    image.data[offset + 1] = shade;
    image.data[offset + 2] = shade;
    image.data[offset + 3] = 255;
  }
  painter.putImageData(image, 0, 0);
  partySetupFacePatternCanvas = canvas;
  return canvas;
}

function fillPartySetupFace(context, scene, x, y, width, height) {
  const pattern = partySetupFacePattern(scene);
  const offsetX = ((Math.trunc(x) % pattern.width) + pattern.width) % pattern.width;
  const offsetY = ((Math.trunc(y) % pattern.height) + pattern.height) % pattern.height;
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  for (let sourceY = -offsetY; sourceY < height; sourceY += pattern.height) {
    for (let sourceX = -offsetX; sourceX < width; sourceX += pattern.width) {
      context.drawImage(pattern, x + sourceX, y + sourceY);
    }
  }
  context.restore();
}

function drawPartySetupGroupBox(context, scene, x, y, width, height, label) {
  const right = x + Math.max(0, width - 2);
  const bottom = y + Math.max(6, height - 2);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x, y + 6, 7, 1);
  context.fillRect(x, y + 6, 1, Math.max(0, bottom - y - 5));
  context.fillRect(right, y + 6, 1, Math.max(0, bottom - y - 5));
  context.fillRect(x, bottom, Math.max(0, right - x + 1), 1);
  context.fillStyle = '#ffffff';
  context.fillRect(x, y + height - 1, width, 1);
  if (!label) return;
  const widthPixels = nativeTextDisplayUnits(encodeNativeGbkText(label)) *
    scene.partySetup.font.cellWidth;
  const textRight = x + 9 + Math.ceil(widthPixels) + 2;
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 7, width - 3, 1);
  context.fillRect(x + 1, y + 7, 1, height - 9);
  context.fillRect(x + width - 1, y + 7, 1, height - 9);
  context.fillStyle = '#a0a0a0';
  context.fillRect(textRight, y + 6, Math.max(0, right - textRight + 1), 1);
  drawPartySetupText(
    context, scene, label, x + 9, y, '#000000', widthPixels + 2,
  );
}

function drawPartySetupBevel(context, x, y, width, height, pressed = false) {
  context.fillStyle = pressed ? '#b8b4ac' : '#d4d0c8';
  context.fillRect(x, y, width, height);
  context.fillStyle = pressed ? '#404040' : '#ffffff';
  context.fillRect(x, y, width - 1, 1);
  context.fillRect(x, y, 1, height - 1);
  context.fillStyle = pressed ? '#ffffff' : '#808080';
  context.fillRect(x + 1, y + height - 1, width - 1, 1);
  context.fillRect(x + width - 1, y + 1, 1, height - 1);
  context.fillStyle = '#404040';
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x + width - 1, y, 1, height);
}

function drawPartySetupButton(context, scene, engine, layout, control, enabled) {
  if (!control?.rect) return;
  const x = layout.clientX + control.rect[0];
  const y = layout.clientY + control.rect[1];
  const width = control.rect[2];
  const height = control.rect[3];
  drawPartySetupBevel(context, x, y, width, height);
  context.fillStyle = '#000000';
  context.fillRect(x + 1, y + 1, width - 2, 1);
  context.fillRect(x + 1, y + 1, 1, height - 2);
  drawPartySetupText(
    context,
    scene,
    control.text,
    x + 1,
    y + 6,
    enabled ? '#000000' : '#a0a0a0',
    width - 2,
    'center',
  );
}

export function drawNativePartySetup(context, engine, scene, clientX, clientY) {
  const pending = engine._cc_engine_story_party_selection_pending() !== 0;
  context.canvas.dataset.partySetup = pending ? '1' : '0';
  if (!pending) {
    delete context.canvas.dataset.partySetupCandidateCount;
    delete context.canvas.dataset.partySetupSelectedCount;
    delete context.canvas.dataset.partySetupHovered;
    delete context.canvas.dataset.partySetupPortrait;
    delete context.canvas.dataset.partySetupCount;
    return false;
  }
  const assets = scene.partySetup;
  context.canvas.dataset.partySetupAssets = assets.ready() ? '1' : '0';
  if (!assets.ready()) return false;
  const layout = nativePartySetupGeometry(
    engine._cc_engine_client_width(),
    engine._cc_engine_client_height(),
    assets.template,
  );
  const originX = clientX + layout.originX;
  const originY = clientY + layout.originY;
  const clientOriginX = clientX + layout.clientX;
  const clientOriginY = clientY + layout.clientY;
  const controls = layout.controls;
  const candidateCount = engine._cc_engine_story_party_candidate_count();
  const selectedCount = engine._cc_engine_story_party_selected_count();
  const selectedLimit = engine._cc_engine_story_party_selection_limit();
  const required = engine._cc_engine_story_party_selection_required();
  const hovered = engine._cc_engine_story_party_hovered();
  const pressed = engine._cc_engine_story_party_pressed();
  const confirmEnabled = engine._cc_engine_story_party_confirm_enabled() !== 0;
  const threshold = Math.trunc(((selectedLimit << 1) >>> 0) / 3);
  const sortSelector = engine._cc_engine_story_party_sort_selector();

  context.save();
  context.imageSmoothingEnabled = false;

  // Resource-236 top-level window and 0x45EA9F client placement.
  context.fillStyle = '#d4d0c8';
  context.fillRect(originX, originY, layout.windowWidth, layout.windowHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(originX, originY, layout.windowWidth, 1);
  context.fillRect(originX, originY, 1, layout.windowHeight);
  context.fillStyle = '#404040';
  context.fillRect(originX, originY + layout.windowHeight - 1, layout.windowWidth, 1);
  context.fillRect(originX + layout.windowWidth - 1, originY, 1, layout.windowHeight);
  context.fillStyle = '#9eb9d7';
  context.fillRect(originX + 4, originY + 4, layout.windowWidth - 8, 23);
  drawPartySetupText(
    context, scene, layout.template.title ?? '选择武将',
    originX + 8, originY + 7, '#000000', layout.windowWidth - 48,
  );

  context.fillStyle = '#000000';
  context.fillRect(clientOriginX, clientOriginY, layout.clientWidth, 1);
  context.fillRect(clientOriginX, clientOriginY, 1, layout.clientHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(
    clientOriginX, clientOriginY + layout.clientHeight - 1,
    layout.clientWidth, 1,
  );
  context.fillRect(
    clientOriginX + layout.clientWidth - 1, clientOriginY,
    1, layout.clientHeight,
  );
  fillPartySetupFace(
    context, scene,
    clientOriginX + 1, clientOriginY + 1,
    layout.clientWidth - 2, layout.clientHeight - 2,
  );

  const drawPanelFrame = (frame) => {
    const x = clientOriginX + frame[0];
    const y = clientOriginY + frame[1];
    context.fillStyle = '#ffffff';
    context.fillRect(x, y, frame[2], frame[3]);
    context.fillStyle = '#a0a0a0';
    context.fillRect(x, y, frame[2], 1);
    context.fillRect(x, y, 1, frame[3]);
  };
  drawPanelFrame(layout.portraitFrame);
  drawPanelFrame(layout.selectedFrame);

  const rosterX = clientOriginX + layout.rosterRect[0];
  const rosterY = clientOriginY + layout.rosterRect[1];
  context.drawImage(assets.roster(), rosterX, rosterY);

  for (let candidate = 0; candidate < Math.min(candidateCount, 30); candidate += 1) {
    const column = candidate % 7;
    const row = Math.trunc(candidate / 7);
    const x = rosterX + 8 + column * 56;
    const y = rosterY + 8 + row * 72;
    const card = assets.card(candidate);
    const record = assets.candidateRecord(engine, candidate);
    const selected = engine._cc_engine_story_party_candidate_selected(candidate) !== 0;
    const sprite = assets.candidateSprite(
      record, candidate, candidate < required, selected,
    );
    if (card) context.drawImage(card, x, y);
    if (sprite) context.drawImage(sprite, x, y);
    if (record) {
      const level = `Lv. ${String(record[0x2c]).padStart(2, ' ')}`;
      drawPartySetupText(
        context, scene, level, x, y + 32,
        nativeSceneTextColor(scene, 0x12), 56, 'left', {
          shadowColor: nativeSceneTextColor(
            scene, !selected ? 0x3a : candidate < required ? 0x28 : 0x1f,
          ),
        },
      );
      drawPartySetupText(
        context, scene, partySetupNameBytes(record), x,
        y + 48, nativeSceneTextColor(scene, 0x12), 56, 'center',
      );
    }
  }

  const selectedX = clientOriginX + layout.selectedRect[0];
  const selectedY = clientOriginY + layout.selectedRect[1];
  context.drawImage(assets.selected(), selectedX, selectedY);
  for (let slot = 0; slot < Math.min(selectedLimit, 15); slot += 1) {
    const backgroundIndex = slot < required ? 2 : slot < threshold ? 1 : 0;
    const background = assets.slotBackground(backgroundIndex);
    const candidate = engine._cc_engine_story_party_selected_candidate(slot);
    const x = selectedX + (slot % 8) * 50;
    const y = selectedY + Math.trunc(slot / 8) * 64 + 13;
    if (background) context.drawImage(background, x, y);
    if (candidate >= 0) {
      const record = assets.candidateRecord(engine, candidate);
      const sprite = assets.movementFrame(record, slot < required);
      if (sprite) context.drawImage(sprite, x + 1, y + 1);
    }
  }

  // 0x45E3F9 owner-draw rows. The localized labels and their order are fixed
  // native bytes; only the selected palette ink changes.
  const sortRows = [
    { y: rosterY + 244, value: 1, text: '部队属性顺' },
    { y: rosterY + 266, value: 2, text: '< 等级 >顺' },
  ];
  for (const row of sortRows) {
    context.fillStyle = paletteColor(scene, 0x18);
    context.fillRect(rosterX + 302, row.y + 4, 88, 16);
    drawPartySetupText(
      context, scene, row.text, rosterX + 304, row.y + 8,
      nativeSceneTextColor(scene, row.value === sortSelector ? 0x12 : 0x18), 88,
    );
  }

  const record = hovered >= 0 && hovered < candidateCount
    ? assets.candidateRecord(engine, hovered)
    : null;
  const metrics = record ? assets.metrics(record) : null;
  const groupBoxes = layout.controlList.filter(
    (control) => ((control.style ?? 0) & 0xf) === 7,
  );
  for (const control of groupBoxes) {
    const [x, y, width, height] = control.rect;
    drawPartySetupGroupBox(
      context, scene,
      clientOriginX + x, clientOriginY + y,
      width, height, control.text,
    );
  }

  if (record && metrics) {
    const className = assets.classNames.get(record[0x2b]);
    const values = new Map([
      [1139, partySetupNameBytes(record)],
      [1141, className ?? String(record[0x2b])],
      [1017, String(metrics.level)],
      [1018, String(metrics.topAttack)],
      [1377, String(metrics.topSpirit)],
      [1009, String(metrics.topDefense)],
      [1378, String(metrics.topAgility)],
      [1379, String(metrics.topLuck)],
      [1022, String(metrics.hp)],
      [1011, String(metrics.mp)],
      [1013, metrics.experience < 0 ? '--' : String(metrics.experience)],
      [1006, String(metrics.attack)],
      [1023, String(metrics.spirit)],
      [1024, String(metrics.defense)],
      [1012, String(metrics.agility)],
      [1007, String(metrics.luck)],
      [1008, String(metrics.move)],
    ]);
    const bars = new Map([
      [1376, [metrics.hp, 500]],
      [1380, [metrics.mp, 250]],
      [1381, [metrics.experience < 0 ? 100 : metrics.experience, 100]],
      [1382, [metrics.attack, 400]],
      [1383, [metrics.spirit, 400]],
      [1384, [metrics.defense, 400]],
      [1385, [metrics.agility, 400]],
      [1386, [metrics.luck, 400]],
    ]);
    const rightAligned = new Set([1018, 1377, 1009, 1378, 1379]);
    for (const control of layout.controlList) {
      if (!control.rect || control.id === 1 || control.id === 2 ||
          control.id === 1076 || control.id === 1087 || control.id === 1089 ||
          control.id === 1388 || bars.has(control.id) || groupBoxes.includes(control)) {
        continue;
      }
      const value = values.get(control.id) ?? control.text;
      if (!value) continue;
      const [x, y, width] = control.rect;
      drawPartySetupText(
        context, scene, value, clientOriginX + x, clientOriginY + y,
        '#000000', width, rightAligned.has(control.id) ? 'right' : 'left',
      );
    }
    for (const [id, [value, maximum]] of bars) {
      const control = controls.get(id);
      if (!control?.rect) continue;
      const [x, y, width, height] = control.rect;
      const left = clientOriginX + x;
      const top = clientOriginY + y;
      context.fillStyle = '#a0a0a0';
      context.fillRect(left, top, width, 1);
      context.fillRect(left, top + 1, 1, height - 1);
      const fillWidth = maximum === 0
        ? 0
        : Math.max(0, Math.trunc((width - 2) * Math.min(1, value / maximum)));
      if (fillWidth > 0) {
        const brushOffset = id === 1376 ? 0x80
          : id === 1380 ? 0x40
          : id === 1381 ? 0x140 : 0xc0;
        const brush = assets.progressBrush(brushOffset, fillWidth, height - 2);
        if (brush) context.drawImage(brush, left + 1, top + 1);
      }
    }
    const portraitControl = controls.get(1076);
    if (portraitControl?.rect) {
      const portraitIndex =
        engine._cc_engine_story_party_candidate_portrait(hovered);
      const portrait = assets.portrait(portraitIndex);
      if (portrait) {
        context.fillStyle = '#a0a0a0';
        context.fillRect(
          clientOriginX + portraitControl.rect[0] - 3,
          clientOriginY + portraitControl.rect[1] + 2,
          65, 1,
        );
        context.fillRect(
          clientOriginX + portraitControl.rect[0] - 3,
          clientOriginY + portraitControl.rect[1] + 2,
          1, 81,
        );
        context.drawImage(
          portrait,
          clientOriginX + portraitControl.rect[0] - 2,
          clientOriginY + portraitControl.rect[1] + 3,
          64, 80,
        );
      }
      context.canvas.dataset.partySetupPortrait = String(portraitIndex);
    }
  }

  const count = controls.get(1388);
  if (count?.rect) {
    const text = `出战武将  - ${String(selectedCount).padStart(2, ' ')}/${String(selectedLimit).padStart(2, ' ')}`;
    drawPartySetupText(
      context, scene, text,
      clientOriginX + layout.countRect[0], clientOriginY + layout.countRect[1],
      '#000000', layout.countRect[2],
    );
    context.canvas.dataset.partySetupCount = text;
  }
  drawPartySetupButton(context, scene, engine, layout, controls.get(1), confirmEnabled);
  drawPartySetupButton(context, scene, engine, layout, controls.get(2), true);

  context.canvas.dataset.partySetupCandidateCount = String(candidateCount);
  context.canvas.dataset.partySetupSelectedCount = String(selectedCount);
  context.canvas.dataset.partySetupHovered = String(hovered);
  context.canvas.dataset.partySetupConfirm = confirmEnabled ? '1' : '0';
  context.canvas.dataset.partySetupWindow = `${layout.windowWidth}x${layout.windowHeight}`;
  context.restore();
  return true;
}

export function drawSmallMapWindow(context, engine, scene) {
  const canvas = context.canvas;
  const visible = engine._cc_engine_small_map_visible() !== 0;
  if (!visible) {
    delete canvas.dataset.smallMapVisible;
    delete canvas.dataset.smallMapWindow;
    delete canvas.dataset.smallMapViewport;
    delete canvas.dataset.smallMapDragging;
    return false;
  }

  const x = engine._cc_engine_small_map_window_x();
  const y = engine._cc_engine_small_map_window_y();
  const width = engine._cc_engine_small_map_window_width();
  const height = engine._cc_engine_small_map_window_height();
  const clientX = engine._cc_engine_small_map_client_x();
  const clientY = engine._cc_engine_small_map_client_y();
  const clientWidth = engine._cc_engine_small_map_client_width();
  const clientHeight = engine._cc_engine_small_map_client_height();
  const closeX = engine._cc_engine_small_map_close_x();
  const closeY = engine._cc_engine_small_map_close_y();
  const closeWidth = engine._cc_engine_small_map_close_width();
  const closeHeight = engine._cc_engine_small_map_close_height();
  const closeHovered = engine._cc_engine_small_map_close_hovered() !== 0;
  const closePressed = engine._cc_engine_small_map_close_pressed() !== 0;

  context.save();
  context.fillStyle = '#d4d0c8';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#000000';
  context.fillRect(x, y, width, 1);
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x, y, 1, height);
  context.fillRect(x + width - 1, y, 1, height);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, width - 2, 1);
  context.fillRect(x + 1, y + 1, 1, height - 2);
  context.fillStyle = '#808080';
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillRect(x + width - 2, y + 1, 1, height - 2);

  const caption = context.createLinearGradient(x + 3, y + 3, x + width - 3, y + 24);
  caption.addColorStop(0, '#000080');
  caption.addColorStop(1, '#1084d0');
  context.fillStyle = caption;
  context.fillRect(x + 3, y + 3, width - 6, 21);
  drawGlyphBytes(
    context,
    scene.dialogFont,
    encodeDialogText(scene, '战场缩小图'),
    x + 5,
    y + 5,
    '#ffffff',
    Math.max(0, width - closeWidth - 10),
    scene.dialogFont.cellWidth,
    16,
  );

  context.fillStyle = closePressed ? '#a0a0a0' : '#d4d0c8';
  context.fillRect(closeX, closeY, closeWidth, closeHeight);
  context.fillStyle = closeHovered ? '#ffffff' : '#000000';
  context.fillRect(closeX, closeY, closeWidth, 1);
  context.fillRect(closeX, closeY, 1, closeHeight);
  context.fillStyle = closeHovered ? '#808080' : '#ffffff';
  context.fillRect(closeX, closeY + closeHeight - 1, closeWidth, 1);
  context.fillRect(closeX + closeWidth - 1, closeY, 1, closeHeight);
  context.fillStyle = '#000000';
  context.fillRect(closeX + 5, closeY + 4, 5, 1);
  context.fillRect(closeX + 4, closeY + 5, 1, 1);
  context.fillRect(closeX + 10, closeY + 5, 1, 1);
  context.fillRect(closeX + 3, closeY + 6, 1, 1);
  context.fillRect(closeX + 11, closeY + 6, 1, 1);
  context.fillRect(closeX + 4, closeY + 7, 1, 1);
  context.fillRect(closeX + 10, closeY + 7, 1, 1);
  context.fillRect(closeX + 5, closeY + 8, 5, 1);

  context.fillStyle = '#000000';
  context.fillRect(clientX, clientY, clientWidth, clientHeight);
  const mapId = Math.max(0, engine._cc_engine_story_pmap_resource());
  if (scene.smallMapId !== mapId || !scene.smallMap) {
    scene.ensureSmallMap(mapId).catch((error) => {
      canvas.dataset.smallMapError = String(error);
    });
  }
  if (scene.smallMap && scene.smallMapId === mapId) {
    context.drawImage(
      scene.smallMap,
      clientX,
      clientY,
      scene.smallMap.width,
      scene.smallMap.height,
    );
  }

  const viewportX = engine._cc_engine_small_map_viewport_x();
  const viewportY = engine._cc_engine_small_map_viewport_y();
  const viewportWidth = engine._cc_engine_small_map_viewport_width();
  const viewportHeight = engine._cc_engine_small_map_viewport_height();
  context.save();
  // 0x4611FA paints the draggable map viewport through a one-pixel inverse
  // raster operation, so the marker remains legible over every map palette.
  context.globalCompositeOperation = 'difference';
  context.strokeStyle = '#ffffff';
  context.lineWidth = 1;
  context.strokeRect(
    viewportX + 0.5,
    viewportY + 0.5,
    Math.max(1, viewportWidth - 1),
    Math.max(1, viewportHeight - 1),
  );
  context.restore();
  context.restore();

  canvas.dataset.smallMapVisible = '1';
  canvas.dataset.smallMapWindow = `${width}x${height}`;
  canvas.dataset.smallMapClient = `${clientWidth}x${clientHeight}`;
  canvas.dataset.smallMapViewport =
    `${viewportX - clientX},${viewportY - clientY},${viewportWidth},${viewportHeight}`;
  canvas.dataset.smallMapDragging =
    engine._cc_engine_small_map_dragging() !== 0 ? '1' : '0';
  canvas.dataset.smallMapCloseHovered = closeHovered ? '1' : '0';
  canvas.dataset.smallMapReady =
    scene.smallMap && scene.smallMapId === mapId ? '1' : '0';
  return true;
}

export function drawNativeScene(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_story_scene_ready() &&
      engine._cc_engine_story_victory_reward_visible() === 0) return;
  const sceneMode = engine._cc_engine_story_scene_mode();
  const battleMode = sceneMode === 3;
  if (battleMode && (scene.battleEntryTitlePending || scene.battleEntryTitle)) {
    context.fillStyle = '#f0f0f0';
    context.fillRect(
      clientX, clientY,
      engine._cc_engine_client_width(), engine._cc_engine_client_height(),
    );
    if (scene.battleEntryTitle) {
      context.drawImage(scene.battleEntryTitle, clientX, clientY);
    }
    // 0x44D427 keeps the already-created toolbar owner above the full startup
    // client. It remains visible while the header clients are still pending.
    drawStoryToolbar(context, engine, scene, clientX, clientY);
    scene.drawBattleWeather(context, engine, clientX, clientY);
    context.canvas.dataset.battleEntryTitle = scene.battleEntryTitle ? '1' : 'pending';
    return;
  }
  delete context.canvas.dataset.battleEntryTitle;
  drawStoryToolbar(context, engine, scene, clientX, clientY);
  const battleMapId = battleMode
    ? Math.max(0, engine._cc_engine_story_pmap_resource())
    : -1;
  if (battleMode && (scene.battleMapId !== battleMapId || !scene.battleMap)) {
    scene.ensureBattleResources(battleMapId).catch((error) => {
      context.canvas.dataset.battleResourceError = String(error);
    });
  }
  if (!battleMode) {
    scene.ensureSceneBackground(
      sceneMode,
      engine._cc_engine_story_pmap_resource(),
    ).catch((error) => {
      context.canvas.dataset.sceneBackgroundError = String(error);
    });
    if (scene.background) {
      context.drawImage(scene.background, clientX, clientY + battleViewTop(engine));
    }
  }
  const actors = [];
  for (let index = 0; index < 16; index += 1) {
    if (!engine._cc_engine_story_actor_active(index)) continue;
    actors.push({
      unit: engine._cc_engine_story_actor_unit(index),
      direction: engine._cc_engine_story_actor_direction(index),
      frame: engine._cc_engine_story_actor_frame(index),
      x: engine._cc_engine_story_actor_x(index),
      y: engine._cc_engine_story_actor_y(index),
    });
  }
  let storyMapEffectCount = 0;
  for (let index = 0;
    index < engine._cc_engine_story_map_effect_count(); index += 1) {
    if (!engine._cc_engine_story_map_effect_active(index)) continue;
    storyMapEffectCount += 1;
    actors.push({
      unit: engine._cc_engine_story_map_effect_identity(index) & 0x0fff,
      direction: engine._cc_engine_story_map_effect_facing(index),
      frame: engine._cc_engine_story_map_effect_frame(index),
      x: engine._cc_engine_story_map_effect_screen_x(index),
      y: engine._cc_engine_story_map_effect_screen_y(index),
    });
  }
  context.canvas.dataset.storyMapEffects = String(storyMapEffectCount);
  const storyPortraits = [];
  for (let slot = 0;
    slot < engine._cc_engine_story_portrait_actor_count(); slot += 1) {
    if (!engine._cc_engine_story_portrait_actor_active(slot)) continue;
    storyPortraits.push({
      slot,
      unit: engine._cc_engine_story_portrait_actor_unit(slot),
      portrait: engine._cc_engine_story_portrait_actor_portrait(slot),
      x: engine._cc_engine_story_portrait_actor_x(slot),
      y: engine._cc_engine_story_portrait_actor_y(slot),
    });
  }
  const storyActorIds = new Set(actors.map((actor) => actor.unit));
  const battleActors = battleMode
    ? drawBattlefield(context, engine, scene, clientX, clientY, storyActorIds)
    : [];
  actors.sort((left, right) => left.x + left.y - (right.x + right.y));
  context.save();
  context.beginPath();
  context.rect(
    clientX, clientY + battleViewTop(engine),
    battleViewWidth(engine), battleViewHeight(engine),
  );
  context.clip();
  for (const actor of actors) {
    const bank = scene.getActorBank(actor.unit, actor.direction);
    const frame = bank?.frames[Math.max(0, Math.min(19, actor.frame))];
    if (!frame) continue;
    if (bank.mirrored) {
      context.save();
      context.translate(clientX + actor.x + 48, clientY + actor.y - 24);
      context.scale(-1, 1);
      context.drawImage(frame, 0, 0);
      context.restore();
    } else {
      context.drawImage(frame, clientX + actor.x, clientY + actor.y - 24);
    }
  }
  const portraitDismissalActive =
    engine._cc_engine_story_portrait_dismissal_active() !== 0;
  const portraitDismissalSlot = portraitDismissalActive
    ? engine._cc_engine_story_portrait_dismissal_slot()
    : -1;
  const portraitDismissalFrame = portraitDismissalActive
    ? engine._cc_engine_story_portrait_dismissal_frame()
    : 0;
  for (const actor of storyPortraits) {
    const face = scene.faces.get(actor.portrait);
    if (!face) continue;
    if (!scene.portraitCache.has(actor.portrait)) {
      scene.portraitCache.set(
        actor.portrait,
        portraitCanvas(face, scene.portraitPalette),
      );
    }
    context.save();
    // 0x433070 presents sixteen one-tick dissolve frames before clearing the
    // native story record. Keep the portrait visible during that blocking
    // transaction and fade it deterministically without affecting the map.
    if (actor.slot === portraitDismissalSlot) {
      context.globalAlpha = Math.max(
        0,
        portraitDismissalFrame / 0x10,
      );
    }
    context.drawImage(
      scene.portraitCache.get(actor.portrait),
      clientX + actor.x,
      clientY + actor.y,
    );
    context.restore();
  }
  context.canvas.dataset.storyPortraitActors = String(storyPortraits.length);
  context.canvas.dataset.storyPortraitDismissal = String(
    portraitDismissalActive ? portraitDismissalFrame : -1,
  );
  const storyTextColor = nativePaletteRgb(scene.palette, 0x12);
  const storyTextRows = engine._cc_engine_story_text_row_count();
  for (let index = 0; index < storyTextRows; index += 1) {
    const pointer = engine._cc_engine_story_text_row_text(index);
    const size = engine._cc_engine_story_text_row_text_size(index);
    drawGlyphBytes(
      context,
      scene.dialogFont,
      engine.HEAPU8.subarray(pointer, pointer + size),
      clientX + engine._cc_engine_story_text_row_x(index),
      clientY + engine._cc_engine_story_text_row_y(index),
      `rgb(${storyTextColor[0]},${storyTextColor[1]},${storyTextColor[2]})`,
      0x278,
      8,
      0x18,
    );
  }
  context.canvas.dataset.storyTextRows = String(storyTextRows);
  context.canvas.dataset.storyTextWait = String(
    engine._cc_engine_story_text_wait_active(),
  );
  const phase = Math.trunc(nativePlaybackNowMs() / 250);
  for (const actor of battleActors) {
    const frameIndex = actor.frame >= 0
      ? actor.frame
      : battleIdleFrame(actor.direction, phase);
    const frame = actor.frames[frameIndex];
    if (!frame) continue;
    const mirrored = (actor.flags & 8) !== 0 && [4, 5, 8].includes(frameIndex);
    if (mirrored) {
      context.save();
      context.translate(
        clientX + actor.x + BATTLE_TILE,
        clientY + battleViewTop(engine) + actor.y,
      );
      context.scale(-1, 1);
      context.drawImage(frame, 0, 0);
      context.restore();
    } else {
      context.drawImage(
        frame, clientX + actor.x, clientY + battleViewTop(engine) + actor.y,
      );
    }
  }
  drawScriptBattleRectangleFlash(
    context, engine, scene, clientX, clientY,
    { x: engine._cc_engine_story_battle_camera_x(),
      y: engine._cc_engine_story_battle_camera_y() },
  );
  context.restore();
  if (battleMode) {
    scene.drawBattleWeather(context, engine, clientX, clientY);
    scene.drawBattleMcallOverlay(context, clientX, clientY);
    scene.drawBattleMeffOverlay(context, clientX, clientY);
  }
  const battleVictoryReward = drawBattleVictoryReward(
    context, engine, scene, clientX, clientY,
  );
  if (!battleVictoryReward) {
    drawBattleAttackPresentation(context, engine, scene, clientX, clientY);
    drawBattleRemoval(context, engine, scene, clientX, clientY);
    drawBattleHoverUnitPanel(context, engine, scene, clientX, clientY);
    drawTargetResourcePanel(context, engine, scene, clientX, clientY);
    drawBattleStatSettlementPanel(context, engine, scene, clientX, clientY);
    drawBattleActionMenu(context, engine, scene, clientX, clientY);
    drawBattleStrategyMenu(context, engine, scene, clientX, clientY);
    drawBattleItemMenu(context, engine, scene, clientX, clientY);
    drawBattleStrategyDetail(context, engine, scene, clientX, clientY);
    drawBattlePhaseTransition(context, engine, scene, clientX, clientY);
    if (scene.drawBattleOpeningBanner(context, engine, clientX, clientY)) {
      context.canvas.dataset.battleOpening = String(
        engine._cc_engine_story_battle_opening_elapsed_ms(),
      );
    } else {
      delete context.canvas.dataset.battleOpening;
    }
  } else {
    delete context.canvas.dataset.battleActionMenu;
    delete context.canvas.dataset.battleResourcePanel;
  }
  if (!battleVictoryReward) {
    delete context.canvas.dataset.battleVictoryReward;
    delete context.canvas.dataset.battleVictoryRewardElapsed;
    delete context.canvas.dataset.battleVictoryRewardDuration;
    delete context.canvas.dataset.battleVictoryRewardItems;
  }
  context.canvas.dataset.sceneMode = String(sceneMode);
  context.canvas.dataset.sceneBackgroundResource = String(
    scene.backgroundSelection?.resourceIndex ?? -1,
  );
  context.canvas.dataset.sceneBackgroundLayout =
    scene.backgroundSelection?.copyMode ?? '';
  context.canvas.dataset.battleActors = String(battleActors.length);
  context.canvas.dataset.battleMapReady = scene.battleMap ? '1' : '0';
  context.canvas.dataset.battleMapId = String(scene.battleMapId);
  context.canvas.dataset.battleMapWidth = String(scene.battleTerrain?.width ?? 0);
  context.canvas.dataset.battleMapHeight = String(scene.battleTerrain?.height ?? 0);
  context.canvas.dataset.battlePhase = String(engine._cc_engine_story_battle_phase());
  context.canvas.dataset.battleAiActive = String(
    engine._cc_engine_story_battle_ai_active(),
  );
  context.canvas.dataset.battleAiSlot = String(
    engine._cc_engine_story_battle_ai_slot(),
  );
  context.canvas.dataset.battleTurnSide = String(
    engine._cc_engine_story_battle_turn_side(),
  );
  context.canvas.dataset.battleRound = String(
    engine._cc_engine_story_battle_round(),
  );
  context.canvas.dataset.battleCameraX = String(engine._cc_engine_story_battle_camera_x());
  context.canvas.dataset.battleCameraY = String(engine._cc_engine_story_battle_camera_y());
  context.canvas.dataset.battleHoverX = String(engine._cc_engine_story_battle_hover_x());
  context.canvas.dataset.battleHoverY = String(engine._cc_engine_story_battle_hover_y());
  context.canvas.dataset.battleActionMenu = String(
    engine._cc_engine_story_battle_action_menu_visible(),
  );
  context.canvas.dataset.battleActionHover = String(
    engine._cc_engine_story_battle_action_menu_hovered(),
  );
  context.canvas.dataset.battleActionMenuReady = scene.actionMenu ? '1' : '0';
  context.canvas.dataset.battleStrategyMenu = String(
    engine._cc_engine_story_battle_strategy_menu_visible(),
  );
  context.canvas.dataset.battleStrategyRows = String(
    engine._cc_engine_story_battle_strategy_menu_count(),
  );
  context.canvas.dataset.battleStrategyHover = String(
    engine._cc_engine_story_battle_strategy_menu_hovered_row(),
  );
  context.canvas.dataset.battleStrategyDetail = String(
    engine._cc_engine_story_battle_strategy_detail_visible(),
  );
  context.canvas.dataset.battleStrategyDetailEffect = String(
    engine._cc_engine_story_battle_strategy_detail_effect_id(),
  );
  context.canvas.dataset.battleStrategyTarget = String(
    engine._cc_engine_story_battle_strategy_target_active(),
  );
  context.canvas.dataset.battleStrategyTargetEffect = String(
    engine._cc_engine_story_battle_strategy_target_effect_id(),
  );
  context.canvas.dataset.battleStrategyTargetRelation = String(
    engine._cc_engine_story_battle_strategy_target_relation(),
  );
  context.canvas.dataset.battleStrategyInvalidReason = String(
    engine._cc_engine_story_battle_strategy_invalid_reason(),
  );
  context.canvas.dataset.battleItemMenu = String(
    engine._cc_engine_story_battle_item_menu_visible(),
  );
  context.canvas.dataset.battleItemRows = String(
    engine._cc_engine_story_battle_item_menu_count(),
  );
  context.canvas.dataset.battleItemSelected = String(
    engine._cc_engine_story_battle_item_menu_selected_row(),
  );
  context.canvas.dataset.battleItemHover = String(
    engine._cc_engine_story_battle_item_menu_hovered_row(),
  );
  context.canvas.dataset.battleItemTarget = String(
    engine._cc_engine_story_battle_item_menu_target_active(),
  );
  if (scene.drawBattleCondition(context, engine, clientX, clientY)) {
    context.canvas.dataset.battleCondition = String(
      engine._cc_engine_story_battle_condition_phase(),
    );
  } else {
    delete context.canvas.dataset.battleCondition;
  }
  if (scene.drawBattleNotice(context, engine, clientX, clientY)) {
    context.canvas.dataset.battleNotice = String(
      engine._cc_engine_story_battle_notice_elapsed_ms(),
    );
  } else {
    delete context.canvas.dataset.battleNotice;
  }
  if (scene.drawDuel(context, engine, clientX, clientY)) {
    context.canvas.dataset.storyDuel = String(
      engine._cc_engine_story_duel_selected(),
    );
  } else {
    delete context.canvas.dataset.storyDuel;
  }
  drawDialogue(context, engine, scene, clientX, clientY);
  drawChoice(context, engine, scene, clientX, clientY);
  if (scene.drawChapterBanner(context, engine, clientX, clientY)) {
    context.canvas.dataset.chapterBanner = String(
      engine._cc_engine_story_chapter_banner_phase(),
    );
  } else {
    delete context.canvas.dataset.chapterBanner;
  }
  drawNativePartySetup(context, engine, scene, clientX, clientY);
}
