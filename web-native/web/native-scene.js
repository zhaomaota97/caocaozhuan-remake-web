const ASSET_ROOT = "assets/native-scene/";

const ACTOR_RESOURCES = new Map([
  [0, [0, 1]],
  [157, [314, 315]],
  [181, [338, 339]],
  [182, [340, 341]],
]);

const BATTLE_TILE = 48;
const BATTLE_VIEW_WIDTH = 640;
const BATTLE_VIEW_HEIGHT = 400;
const BATTLE_MAP_WIDTH = 20;
const BATTLE_MAP_HEIGHT = 20;
const UNIT_MOV_RESOURCES = [1, 10, 19, 64, 79, 83, 102, 108, 125, 126, 144];

const APP_MENU_ROOT_BYTES = [
  'cec4bcfe', 'b9a6c4dc', 'c7e9b1a8', 'b1b6cbd9', 'b1e0bcadc6f7',
].map(hexBytes);
const APP_MENU_ITEM_BYTES = [
  ['b6c1c8a1', 'b1a3b4e6', '', 'bde1caf8d3cecfb7'],
  ['bbb7beb3c9e8b6a8', 'bceccbf7ceb4d6b4d0d0b2bfb6d3', 'bde1caf8bbd8bacf'],
  [
    'cee4bdabd2bbc0c0', 'b3d6d3d0b5c0bedfd2bbc0c0', 'b5d8d0cec7e9b1a8d2bbc0c0',
    'b1a6ceefcdbcbcf8', 'caa4c0fbccf5bcfe', 'd5bdb3a1cbf5d0a1cdbc', '',
    'b0e6b1bec7e9b1a8',
  ],
  ['3178', '3278', '3378', '3578'],
  ['b1e0bcadb1f8d6d6b9a5bbf7b7b6cea72e2e2e'],
].map((items) => items.map((value) => (value ? hexBytes(value) : new Uint8Array())));
const ROSTER_HEADER_BYTES = [
  'cee4bdabc3fb', 'b2bfb6d3caf4d0d4', '4c76', '457870', '4850', '4d50',
  'b9a5bbf7', 'beabc9f1', 'b7c0d3f9', 'b1acb7a2', 'cabfc6f8',
].map(hexBytes);
const ROSTER_SEPARATORS = [85, 155, 183, 216, 277, 338, 380, 422, 464, 506, 548];
const CLASS_EDITOR_TITLE_BYTES = hexBytes('b1f8d6d6b9a5bbf7b7b6cea7b1e0bcadc6f7');
const CLASS_EDITOR_RESTORE_BYTES = hexBytes('bbd6b8b4cbf9d1a1');
const CLASS_EDITOR_RESTORE_ALL_BYTES = hexBytes('bbd6b8b4c8abb2bf');
const CLASS_EDITOR_CLOSE_BYTES = hexBytes('b9d8b1d5');
const CLASS_EDITOR_RANGE_BYTES = hexBytes('b5b1c7b0b7b6cea7');
const SETTINGS_CHECKBOX_CONTROLS = [1036, 1037, 1038, 1005, 1006];
const SETTINGS_MESSAGE_SPEED_CONTROLS = [1035, 1043, 1033];
const SETTINGS_MOVEMENT_SPEED_CONTROLS = [1034, 1044, 1040];
const SETTINGS_DIALOGUE_PATTERNS = [
  '花色１', '花色２', '花色３', '花色４', '无',
];
const ITEM_OVERVIEW_TAB_BYTES = [
  hexBytes('cee4c6f7d2bbc0c0'),
  hexBytes('b5c0bedfd2bbc0c0'),
];
const ITEM_OVERVIEW_COLUMN_TYPES = {
  weapons: [0, 3, 8, 5, 11, 7, 6],
  items: [0, 11, 4, 5],
};
const ITEM_OVERVIEW_COLUMN_LABELS = [
  '名称', 'Lv', 'Exp', '属性', '功效', '效果', '价格', '总数', '装备', '卖价',
  '特殊效果', '库存', '持有者',
];
const ITEM_OVERVIEW_WIDTH_SAMPLES = [
  '道具名文字数', 'Lv', 'MAX', '属性', '兵种上升', '效果', '价格', '总数',
  '装备', '价格', '特殊效果', '库存', '持有者',
];
const ITEM_EFFECT_LABELS = [
  '每回合恢复HP', '每回合恢复MP', '每回合恢复状态', '每回合获得Exp',
  '每回合获得武器Exp', '每回合获得护具Exp', '辅助攻击力', '辅助精神力',
  '辅助防御力', '辅助爆发力', '辅助士气', '辅助HP', '辅助MP',
  '辅助获得Exp', '辅助移动力', '突击移动', '恶路移动', '混乱攻击',
  '中毒攻击', '麻痹攻击', '封杀策略', '辅助攻击命中', '遇反击后反击',
  '致命一击攻击', '远距攻击', '穿透攻击', '无反击攻击', '骑马攻击',
  '引导攻击', '辅助火类策略', '辅助风类策略', '节约MP', '可以禁咒',
  '策略模仿', '辅助策略命中', '辅助攻击防御', '辅助策略防御',
  '辅助全防御', '防御远距攻击', '防御致命一击', '防御两次攻击',
  '减轻策略损伤', 'MP辅助防御', '减轻远距损伤', '自动使用豆', '恢复HP',
  '恢复MP', '治疗混乱', '治疗中毒', '治疗麻痹', '治疗禁咒', '恢复状态',
  '武力上升', '智力上升', '统率力上升', '敏捷上升', '运气上升',
  '等级上升', '兵种上升',
];
const TERRAIN_COLUMN_WIDTHS = [105, ...Array.from({ length: 13 }, () => 34)];
const TREASURE_COLUMNS = 3;
const TREASURE_VISIBLE_ROWS = 6;
const TREASURE_CARD_WIDTH = 170;
const TREASURE_CARD_HEIGHT = 66;
const TREASURE_CLIENT_LEFT = 8;
const TREASURE_CLIENT_TOP = 31;
const TREASURE_GRID_WIDTH = TREASURE_COLUMNS * TREASURE_CARD_WIDTH;
const TREASURE_GRID_HEIGHT = TREASURE_VISIBLE_ROWS * TREASURE_CARD_HEIGHT;
const TERRAIN_BADGES = [
  { limit: 1, text: '--', color: '#202020' },
  { limit: 9, text: '×', color: '#704080' },
  { limit: 10, text: '△', color: '#0000a0' },
  { limit: 11, text: '○', color: '#009000' },
  { limit: 12, text: '◎', color: '#f06000' },
  { limit: Infinity, text: '★', color: '#f09020' },
];

function assetUrl(path) {
  return new URL(path, import.meta.url).href;
}

async function loadBytes(name) {
  const response = await fetch(assetUrl(ASSET_ROOT + name));
  if (!response.ok) throw new Error(`Unable to load ${name}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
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

function paletteRgb(palette, index) {
  const offset = index * 3;
  return [
    palette[offset + 1] & 0xf0,
    palette[offset + 2] & 0xf0,
    palette[offset] & 0xf0,
  ];
}

function indexedCanvas(pixels, width, height, palette, transparentIndex = -1) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const image = context.createImageData(width, height);
  const colors = Array.from({ length: 256 }, (_, index) => paletteRgb(palette, index));
  for (let index = 0; index < pixels.length; index += 1) {
    const value = pixels[index];
    const target = index * 4;
    const color = colors[value];
    image.data[target] = color[0];
    image.data[target + 1] = color[1];
    image.data[target + 2] = color[2];
    image.data[target + 3] = value === transparentIndex ? 0 : 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function patternCanvas(source, width, height, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const colors = Array.from({ length: 256 }, (_, index) => paletteRgb(palette, index));
  for (let index = 0; index < source.length; index += 1) {
    const color = colors[source[index]];
    const target = index * 4;
    image.data[target] = color[0];
    image.data[target + 1] = color[1];
    image.data[target + 2] = color[2];
    image.data[target + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function maskImage(maskHex, width, height, rowBytes) {
  const mask = hexBytes(maskHex);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if ((mask[y * rowBytes + (x >> 3)] & (0x80 >> (x & 7))) === 0) continue;
      const offset = (y * width + x) * 4;
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

async function loadImagePath(path) {
  const response = await fetch(new URL(path, import.meta.url).href);
  if (!response.ok) throw new Error(`Unable to load ${path}: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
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

async function loadImageAsset(name) {
  return loadImagePath(ASSET_ROOT + name);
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
  const colors = Array.from({ length: 256 }, (_, index) => paletteRgb(palette, index));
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
  return canvas;
}

function makeGlyphFont(data) {
  const singleBytes = hexBytes(data.singleMasksHex ?? '');
  const doubleBytes = hexBytes(data.doubleMasksHex ?? '');
  const singleCodes = data.singleCodes
    ?? Array.from({ length: 256 }, (_, code) => code);
  const maskHeight = data.maskHeight
    ?? (singleCodes.length > 0 && singleBytes.length % singleCodes.length === 0
      ? singleBytes.length / singleCodes.length
      : data.dib?.height);
  const single = new Map(singleCodes.map((code, index) => [code, index]));
  const double = new Map((data.doubleCodes ?? []).map((code, index) => [code, index]));
  const unicode = new Map();
  for (let index = 0; index + 1 < (data.unicodeCodes?.length ?? 0); index += 2) {
    unicode.set(data.unicodeCodes[index], data.unicodeCodes[index + 1]);
  }
  return {
    single,
    double,
    unicode,
    singleBytes,
    doubleBytes,
    maskHeight,
    cache: new Map(),
  };
}

function nativeTextBytes(font, text) {
  const output = [];
  for (const character of text) {
    const point = character.codePointAt(0);
    if (point < 0x80) {
      output.push(point);
      continue;
    }
    const code = font.unicode.get(point);
    if (code === undefined) continue;
    output.push(code >> 8, code & 0xff);
  }
  return Uint8Array.from(output);
}

function glyphCanvas(font, bytes, offset, width, color) {
  const key = `${width}:${offset}:${color}`;
  const cached = font.cache.get(key);
  if (cached) return cached;
  const rowBytes = width >> 3;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = font.maskHeight;
  const context = canvas.getContext("2d");
  const image = context.createImageData(width, font.maskHeight);
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  const red = Number.parseInt(match?.[1] ?? "0", 16);
  const green = Number.parseInt(match?.[2] ?? "0", 16);
  const blue = Number.parseInt(match?.[3] ?? "0", 16);
  for (let row = 0; row < font.maskHeight; row += 1) {
    for (let column = 0; column < width; column += 1) {
      const source = row * rowBytes + (column >> 3);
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

function drawGlyphBytes(context, font, bytes, x, y, color, maxWidth, cellWidth, lineAdvance) {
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
    if (maskOffset >= 0 && cursorX + width <= x + maxWidth) {
      context.drawImage(glyphCanvas(font, glyphBytes, maskOffset, width, color), cursorX, cursorY);
    }
    cursorX += width;
  }
  return cursorY;
}

function readString(engine, pointer, length) {
  return pointer && length > 0 ? engine.HEAPU8.slice(pointer, pointer + length) : new Uint8Array();
}

function actorFrames(bytes, palette) {
  return Array.from({ length: 20 }, (_, index) => {
    const offset = index * 48 * 64;
    return indexedCanvas(bytes.subarray(offset, offset + 48 * 64), 48, 64, palette, 0);
  });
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

function checkerHatch(rgb) {
  const canvas = document.createElement("canvas");
  canvas.width = BATTLE_TILE;
  canvas.height = BATTLE_TILE;
  const context = canvas.getContext("2d");
  const image = context.createImageData(BATTLE_TILE, BATTLE_TILE);
  for (let y = 0; y < BATTLE_TILE; y += 1) {
    for (let x = 0; x < BATTLE_TILE; x += 1) {
      if (((x + y) & 1) !== 0) continue;
      const offset = (y * BATTLE_TILE + x) * 4;
      image.data[offset] = rgb[0];
      image.data[offset + 1] = rgb[1];
      image.data[offset + 2] = rgb[2];
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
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
    "Mmap_0070.bin", "Pmpalet_0070.bin", "Mark.e5", "portraits.json",
    "dialog-glyphs.json", "name-glyphs.json", "Pmapobj_0000.bin",
    "Pmapobj_0001.bin", "Pmapobj_0314.bin", "Pmapobj_0315.bin",
    "Pmapobj_0338.bin", "Pmapobj_0339.bin", "Pmapobj_0340.bin", "Pmapobj_0341.bin",
    "battle-unit-row-text.json", "battle-unit-row-icons.json",
  ];
  const loaded = await Promise.all(names.map(async (name) => {
    const bytes = await loadBytes(name);
    return name.endsWith(".json") ? JSON.parse(new TextDecoder().decode(bytes)) : bytes;
  }));
  const [mmap, palette, mark, portraits, dialogGlyphs, nameGlyphs] = loaded;
  const unitRowText = loaded[14];
  const unitRowIcons = loaded[15];
  const itemCatalog = JSON.parse(
    new TextDecoder().decode(await loadBytes(`item-catalog.json`)),
  );
  const itemCatalogById = new Map(itemCatalog.entries.map((entry) => [entry.id, entry]));
  const itemIcons = new Map(await Promise.all(itemCatalog.entries.map(async (entry) => {
    const recordBytes = entry.runtimeHex.split(` `).map((value) => Number.parseInt(value, 16));
    const iconIndex = recordBytes[0x13] * 2;
    const icon = await loadImagePath(
      `assets/ui/dll/itemicon/${String(iconIndex).padStart(4, `0`)}.png`,
    );
    return [iconIndex, icon];
  })));
  const terrainNames = JSON.parse(
    new TextDecoder().decode(await loadBytes(`terrain-names.json`)).replace(/^\uFEFF/, ''),
  );
  const treasureCatalog = JSON.parse(
    new TextDecoder().decode(await loadBytes(`treasure-catalog.json`)),
  );
  const treasureCatalogByItemId = new Map(
    treasureCatalog.entries.map((entry) => [entry.itemId, entry]),
  );
  const terrainGlyphs = JSON.parse(
    new TextDecoder().decode(await loadBytes(`native-terrain-gdi-glyphs.json`)),
  );
  const terrainHeaderGlyphs = JSON.parse(
    new TextDecoder().decode(await loadBytes(`native-terrain-header-glyphs.json`)),
  );
  const terrainHeaders = terrainHeaderGlyphs.columns.map((column) => ({
    left: column.left,
    image: maskImage(column.maskHex, column.width, column.height, column.rowBytes),
  }));
  const terrainIcons = new Map(await Promise.all(Array.from({ length: 28 }, async (_, terrainId) => [
    terrainId,
    await loadImagePath(`assets/ui/dll/mapatr/${String(terrainId).padStart(4, '0')}.png`),
  ])));
  const [disabledStrip, strip, indicatorLeft, indicatorRight, headerPatterns,
    rosterDialog, itemDialog, treasureDialog, terrainDialog, loadDialog,
    saveDialog, confirmDialog, saveConfirmDialog, victoryDialog, versionDialog,
    settingsFrame, settingsClient,
    settingsCheckboxChecked, settingsCheckboxUnchecked] =
    await Promise.all([
      loadImageAsset('disabled-strip.png'),
      loadImageAsset('strip.png'),
      loadImageAsset('indicator-350.png'),
      loadImageAsset('indicator-351.png'),
      loadBytes('native-battle-header-patterns.json').then(
        (bytes) => JSON.parse(new TextDecoder().decode(bytes)),
      ),
      loadImageAsset('native-dialog/186.png'),
      loadImageAsset('native-dialog/325.png'),
      loadImageAsset('native-dialog/333.png'),
      loadImageAsset('native-dialog/335.png'),
      loadImageAsset('native-dialog/337.png'),
      loadImageAsset('native-dialog/338.png'),
      loadImageAsset('native-dialog/339.png'),
      loadImageAsset('native-dialog/340.png'),
      loadImageAsset('native-dialog/345.png'),
      loadImageAsset('native-dialog/348.png'),
      loadImagePath('assets/native-scene/native-settings/KANKYOU-active.png'),
      loadImagePath('assets/native-scene/native-settings/client.png'),
      loadImagePath('assets/native-scene/native-settings/checkbox-checked.png'),
      loadImagePath('assets/native-scene/native-settings/checkbox-unchecked.png'),
    ]);
  const facePaletteRecord = portraits.palettes.find((row) => row.file === "Pmpalet.e5" && row.index === 0);
  const portraitPalette = hexBytes(facePaletteRecord.nativeBgrBase64);
  const resources = new Map();
  [0, 1, 314, 315, 338, 339, 340, 341].forEach((resource, index) => {
    resources.set(resource, loaded[6 + index]);
  });
  const actorBankCache = new Map();
  const getActorBank = (unit, direction) => {
    const pair = ACTOR_RESOURCES.get(unit);
    if (!pair) return null;
    const resource = direction === 0 ? pair[1] : pair[0];
    if (!actorBankCache.has(resource)) {
      actorBankCache.set(resource, actorFrames(resources.get(resource), palette));
    }
    return { frames: actorBankCache.get(resource), mirrored: (direction & 1) !== 0 };
  };
  const unitRowPatterns = new Map();
  const unitRowIconsByKind = new Map();
  for (const resource of unitRowIcons.resources) {
    if (Number.isInteger(resource.barKind)) {
      unitRowPatterns.set(
        resource.barKind,
        patternCanvas(base64Bytes(resource.base64), resource.width, resource.height, palette),
      );
    }
    if (Number.isInteger(resource.kind)) {
      unitRowIconsByKind.set(
        resource.kind,
        indexedCanvas(
          base64Bytes(resource.base64),
          resource.width,
          resource.height,
          palette,
          0,
        ),
      );
    }
  }
  let battleMap = null;
  let battleResourcesPromise = null;
  let actionMenu = null;
  const unitMovementResources = new Map();
  const battleActorBankCache = new Map();
  const getBattleActorBank = (resource) => {
    const bytes = unitMovementResources.get(resource);
    if (!bytes) return null;
    if (!battleActorBankCache.has(resource)) {
      battleActorBankCache.set(
        resource,
        unitMovementFrames(bytes, palette),
      );
    }
    return battleActorBankCache.get(resource);
  };
  const ensureBattleResources = () => {
    if (battleMap) return Promise.resolve(true);
    if (!battleResourcesPromise) {
      const actionMenuControls = [
        ['507', 'normal'], ['507', 'disabled'], ['507', 'hover'], ['507', 'pressed'],
        ['508', 'normal'], ['508', 'disabled'], ['508', 'hover'], ['508', 'pressed'],
        ['509', 'normal'], ['509', 'disabled'], ['509', 'hover'], ['509', 'pressed'],
        ['50B', 'normal'], ['50B', 'disabled'], ['50B', 'hover'], ['50B', 'pressed'],
      ];
      battleResourcesPromise = Promise.all([
        loadImageAsset('battle-map-00.png'),
        Promise.all(UNIT_MOV_RESOURCES.map(async (resource) => [
          resource,
          await loadBytes(`Unit_mov/resource_${String(resource).padStart(4, '0')}.bin`),
        ])),
        loadImageAsset('action-menu/client.png'),
        Promise.all(actionMenuControls.map(([control, state]) =>
          loadImageAsset(`action-menu/control-${control}-${state}.png`))),
        Promise.all([
          loadImageAsset('action-menu/control-2-hover-full.png'),
          loadImageAsset('action-menu/control-2-pressed-full.png'),
        ]),
      ]).then(([map, entries, menuClient, menuControls, menuCancel]) => {
        battleMap = map;
        for (const [resource, bytes] of entries) unitMovementResources.set(resource, bytes);
        const controls = new Map();
        actionMenuControls.forEach(([control, state], index) => {
          if (!controls.has(control)) controls.set(control, {});
          controls.get(control)[state] = menuControls[index];
        });
        actionMenu = {
          client: menuClient,
          controls,
          cancelHover: menuCancel[0],
          cancelPressed: menuCancel[1],
        };
        return true;
      }).catch((error) => {
        battleResourcesPromise = null;
        throw error;
      });
    }
    return battleResourcesPromise;
  };
  return {
    palette,
    background: tileMajorCanvas(mmap, 640, 400, palette),
    get battleMap() {
      return battleMap;
    },
    get actionMenu() {
      return actionMenu;
    },
    ensureBattleResources,
    panelTile: indexedTile(mark, 0x18dc0, 48, 48, palette, 0),
    choiceTile: indexedTile(mark, 0x1abc0, 48, 48, palette, 0),
    tailRight: indexedTile(mark, 0x199c0, 16, 16, palette, 0),
    tailLeft: indexedTile(mark, 0x198c0, 16, 16, palette, 0),
    leftCap: indexedTile(mark, 0x19ac0, 16, 64, palette, 0),
    rightCap: indexedTile(mark, 0x19ec0, 16, 64, palette, 0),
    faces: new Map(portraits.faces.map((face) => [face.index, face])),
    portraitPalette: palette,
    portraitCache: new Map(),
    dialogFont: makeGlyphFont(dialogGlyphs),
    nameFont: makeGlyphFont(nameGlyphs),
    getActorBank,
    getBattleActorBank,
    unitRow: {
      font: makeGlyphFont(nameGlyphs),
      classes: unitRowText.classesHex.map(hexBytes),
      terrains: unitRowText.terrainsHex.map(hexBytes),
      patterns: unitRowPatterns,
      icons: unitRowIconsByKind,
    },
    itemCatalog,
    itemCatalogById,
    itemIcons,
    treasureCatalog,
    treasureCatalogByItemId,
    terrainNames,
    terrainFont: makeGlyphFont(terrainGlyphs),
    terrainHeaders,
    terrainIcons,
    nativeDialogs: {
      186: rosterDialog,
      325: itemDialog,
      333: treasureDialog,
      335: terrainDialog,
      337: loadDialog,
      338: saveDialog,
      339: confirmDialog,
      340: saveConfirmDialog,
      345: victoryDialog,
      348: versionDialog,
    },
    settings: {
      frame: settingsFrame,
      client: settingsClient,
      checkboxChecked: settingsCheckboxChecked,
      checkboxUnchecked: settingsCheckboxUnchecked,
    },
    moveHatch: checkerHatch(paletteRgb(palette, 0x5a)),
    flashHatch: checkerHatch(paletteRgb(palette, 0x28)),
    attackCursor: indexedTile(mark, 0x0cc0, 48, 48, palette, 0),
    hoverCursor: indexedTile(mark, 0x1ec0, 48, 48, palette, 0),
    toolbar: {
      disabledStrip,
      strip,
      indicatorLeft,
      indicatorRight,
      header: patternCanvas(hexBytes(headerPatterns.background.bytesHex), 8, 18, palette),
      progressLow: patternCanvas(hexBytes(headerPatterns.simpleProgress.low.bytesHex), 8, 8, palette),
      progressMid: patternCanvas(hexBytes(headerPatterns.simpleProgress.mid.bytesHex), 8, 8, palette),
      progressHigh: patternCanvas(hexBytes(headerPatterns.simpleProgress.high.bytesHex), 8, 8, palette),
    },
  };
}

function fillPattern(context, pattern, x, y, width, height) {
  const brush = context.createPattern(pattern, 'repeat');
  brush.setTransform(new DOMMatrix().translate(x, y));
  context.fillStyle = brush;
  context.fillRect(x, y, width, height);
}

export function drawNativeTopMenu(context, engine, scene, clientX, clientY) {
  const openRoot = engine._cc_engine_top_menu_root();
  const hoveredRoot = engine._cc_engine_top_menu_hovered_root();
  const highlightedRoot = openRoot >= 0 ? openRoot : hoveredRoot;
  if (highlightedRoot >= 0 && highlightedRoot < APP_MENU_ROOT_BYTES.length) {
    const x = clientX + engine._cc_engine_top_menu_root_x(highlightedRoot);
    const y = clientY + engine._cc_engine_top_menu_root_y(highlightedRoot);
    const width = engine._cc_engine_top_menu_root_width(highlightedRoot);
    const height = engine._cc_engine_top_menu_root_height(highlightedRoot);
    context.fillStyle = '#f3f3f3';
    context.fillRect(x, y, width, height);
    drawGlyphBytes(
      context, scene.dialogFont, APP_MENU_ROOT_BYTES[highlightedRoot],
      x + 6, y + 2, '#000000', width - 8, 8, 16,
    );
  }
  if (openRoot < 0) return;
  const x = clientX + engine._cc_engine_top_menu_popup_x(openRoot);
  const y = clientY + engine._cc_engine_top_menu_popup_y(openRoot);
  const width = engine._cc_engine_top_menu_popup_width(openRoot);
  const height = engine._cc_engine_top_menu_popup_height(openRoot);
  if (width <= 0 || height <= 0) return;

  context.save();
  context.fillStyle = '#f0f0f0';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, width - 2, 1);
  context.fillRect(x + 1, y + 1, 1, height - 2);
  context.fillStyle = '#808080';
  context.fillRect(x, y + height - 1, width, 1);
  context.fillRect(x + width - 1, y, 1, height);
  const hoveredItem = engine._cc_engine_top_menu_hovered_item();
  const pressedItem = engine._cc_engine_top_menu_pressed_item();
  const count = engine._cc_engine_top_menu_popup_item_count(openRoot);
  for (let item = 0; item < count; item += 1) {
    const itemX = clientX + engine._cc_engine_top_menu_popup_item_x(openRoot, item);
    const itemY = clientY + engine._cc_engine_top_menu_popup_item_y(openRoot, item);
    const itemWidth = engine._cc_engine_top_menu_popup_item_width(openRoot, item);
    const itemHeight = engine._cc_engine_top_menu_popup_item_height(openRoot, item);
    const command = engine._cc_engine_top_menu_popup_item_command(openRoot, item);
    if (command === 0) {
      const separatorY = itemY + Math.trunc(itemHeight / 2);
      context.fillStyle = '#808080';
      context.fillRect(itemX + 3, separatorY, Math.max(0, itemWidth - 6), 1);
      context.fillStyle = '#ffffff';
      context.fillRect(itemX + 3, separatorY + 1, Math.max(0, itemWidth - 6), 1);
      continue;
    }
    if (item === hoveredItem || item === pressedItem) {
      context.fillStyle = '#f0f0f0';
      context.fillRect(itemX + 2, itemY + 1, itemWidth - 4, itemHeight - 2);
    }
    const enabled = engine._cc_engine_top_menu_popup_item_enabled(openRoot, item) !== 0;
    const bytes = APP_MENU_ITEM_BYTES[openRoot]?.[item] ?? new Uint8Array();
    if (openRoot === 3) {
      const speed = engine._cc_engine_speed_multiplier();
      const itemSpeed = [1, 2, 3, 5][item];
      if (speed === itemSpeed) {
        context.beginPath();
        context.fillStyle = '#000000';
        context.arc(itemX + 10, itemY + Math.trunc(itemHeight / 2), 3, 0, Math.PI * 2);
        context.fill();
      }
    }
    drawGlyphBytes(
      context, scene.dialogFont, bytes, itemX + (openRoot === 3 ? 20 : 6), itemY + 3,
      enabled ? '#000000' : '#a0a0a0', itemWidth - 12, 8, 16,
    );
  }
  context.restore();
}

function drawNativeRoster(context, engine, scene, dialogX, dialogY) {
  const font = scene.dialogFont;
  const clientX = dialogX + 8;
  const clientY = dialogY + 31;
  const listX = clientX + 6;
  const listY = clientY + 3;
  const listWidth = 569;
  const listHeight = 230;
  const visibleRows = engine._cc_engine_native_dialog_list_visible_rows();
  const scrollRow = engine._cc_engine_native_dialog_list_scroll_row();
  const hoveredRow = engine._cc_engine_native_dialog_list_hovered_row();
  const selectedRow = engine._cc_engine_native_dialog_list_selected_row();
  const bounds = [0, ...ROSTER_SEPARATORS];

  context.save();
  context.beginPath();
  context.rect(listX, listY, listWidth, listHeight);
  context.clip();
  context.fillStyle = '#f3f3f3';
  context.fillRect(listX, listY, listWidth, 19);
  context.fillStyle = '#a0a0a0';
  context.fillRect(listX, listY + 18, listWidth, 1);
  for (let column = 0; column < ROSTER_HEADER_BYTES.length; column += 1) {
    const left = bounds[column];
    const right = bounds[column + 1];
    if (column > 0) {
      context.fillStyle = '#c0c0c0';
      context.fillRect(listX + left, listY, 1, listHeight);
    }
    const text = ROSTER_HEADER_BYTES[column];
    const textWidth = text.length * 8;
    const x = listX + left + Math.max(2, Math.trunc((right - left - textWidth) / 2));
    drawGlyphBytes(context, font, text, x, listY + 1, '#000000', right - left, 8, 16);
  }

  const rowTop = listY + 22;
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const actualRow = scrollRow + visible;
    if (actualRow >= engine._cc_engine_native_dialog_list_count()) break;
    const slot = engine._cc_engine_native_dialog_list_slot(actualRow);
    if (slot < 0) continue;
    const rowY = rowTop + visible * 14;
    if (actualRow === selectedRow) {
      context.fillStyle = '#316ac5';
      context.fillRect(listX, rowY, 548, 14);
    } else if (actualRow === hoveredRow) {
      context.fillStyle = '#e8e8e8';
      context.fillRect(listX, rowY, 548, 14);
    }
    context.save();
    context.beginPath();
    context.rect(listX, rowY, 548, 14);
    context.clip();
    const color = actualRow === selectedRow ? '#ffffff' : '#000000';
    const name = readString(
      engine,
      engine._cc_engine_story_battle_actor_name(slot),
      engine._cc_engine_story_battle_actor_name_size(slot),
    );
    const classId = engine._cc_engine_story_battle_actor_class(slot);
    const values = [
      name,
      scene.unitRow.classes[classId] ?? new Uint8Array(),
      new TextEncoder().encode(String(engine._cc_engine_story_battle_actor_level(slot))),
      new TextEncoder().encode((() => {
        const experience = engine._cc_engine_story_battle_actor_experience(slot);
        return experience === 0xff ? 'MAX' : String(experience);
      })()),
      new TextEncoder().encode(
        `${engine._cc_engine_story_battle_actor_hp(slot)}/${engine._cc_engine_story_battle_actor_max_hp(slot)}`,
      ),
      new TextEncoder().encode(
        `${String(engine._cc_engine_story_battle_actor_mp(slot)).padStart(3, ' ')}/${String(engine._cc_engine_story_battle_actor_max_mp(slot)).padStart(3, ' ')}`,
      ),
      ...Array.from({ length: 5 }, (_, attribute) => new TextEncoder().encode(
        String(engine._cc_engine_story_battle_actor_attribute(slot, attribute)),
      )),
    ];
    for (let column = 0; column < values.length; column += 1) {
      const left = bounds[column];
      const right = bounds[column + 1];
      const bytes = values[column];
      const width = right - left - 6;
      const textWidth = bytes.length * 8;
      const x = listX + (column < 2 ? left + 4 : right - textWidth - 3);
      drawGlyphBytes(context, font, bytes, x, rowY + 1, color, width, 8, 16);
    }
    context.restore();
  }
  context.restore();

  const count = engine._cc_engine_native_dialog_list_count();
  if (count > visibleRows) {
    const scrollX = listX + 553;
    context.fillStyle = '#f0f0f0';
    context.fillRect(scrollX, listY + 19, 16, listHeight - 19);
    context.fillStyle = '#808080';
    context.fillRect(scrollX, listY + 19, 1, listHeight - 19);
    context.fillRect(scrollX, listY + 19, 16, 1);
    const trackHeight = listHeight - 51;
    const thumbHeight = Math.max(12, Math.trunc(trackHeight * visibleRows / count));
    const maximum = Math.max(1, count - visibleRows);
    const thumbY = listY + 35 + Math.trunc((trackHeight - thumbHeight) * scrollRow / maximum);
    context.fillStyle = '#c0c0c0';
    context.fillRect(scrollX + 2, thumbY, 12, thumbHeight);
  }

  const pressed = engine._cc_engine_native_dialog_pressed_control();
  const hovered = engine._cc_engine_native_dialog_hovered_control();
  const confirm = pressed === 2 ? 1 : 0;
  context.fillStyle = confirm ? '#f0f0f0' : '#d4d0c8';
  context.fillRect(dialogX + 515 + confirm, dialogY + 271 + confirm, 68 - confirm * 2, 20 - confirm * 2);
  context.strokeStyle = '#000000';
  context.strokeRect(dialogX + 515.5, dialogY + 271.5, 67, 19);
  drawGlyphBytes(
    context, font, hexBytes('c8b7b6a8'), dialogX + 536 + confirm,
    dialogY + 275 + confirm, '#000000', 28, 8, 16,
  );
  const friendly = engine._cc_engine_native_dialog_roster_friendly() !== 0;
  const radio = friendly
    ? { x: dialogX + 28, y: dialogY + 277 }
    : { x: dialogX + 88, y: dialogY + 277 };
  context.fillStyle = hovered === (friendly ? 1033 : 1043) ? '#ffffff' : '#000000';
  context.fillRect(radio.x + 5, radio.y + 5, 4, 4);
}

function nativeItemEffectLabel(entry) {
  const record = entry.runtimeHex.split(' ').map((value) => Number.parseInt(value, 16));
  const category = entry.categoryByte;
  const slotClass = category < 0x0e ? 0 : category < 0x12 ? 1 : category < 0x3f ? 2 : 3;
  const dual = slotClass < 2 && (category & 1) !== 0;
  const index = ((dual ? record[0x14] : category) - 0x12) & 0xff;
  return ITEM_EFFECT_LABELS[index] ?? '--';
}

function nativeItemIconIndex(entry) {
  return Number.parseInt(entry.runtimeHex.split(' ')[0x13], 16) * 2;
}

function drawNativeItemOverview(context, engine, scene, dialogX, dialogY) {
  const font = scene.dialogFont;
  const tab = engine._cc_engine_native_dialog_tab();
  const tabX = dialogX + 10;
  const tabY = dialogY + 33;
  for (let index = 0; index < 2; index += 1) {
    const x = tabX + index * 60;
    const active = index === tab;
    context.fillStyle = '#f0f0f0';
    context.fillRect(x, tabY, 60, 20);
    context.fillStyle = '#ffffff';
    context.fillRect(x, tabY, 60, 1);
    context.fillRect(x, tabY, 1, 18);
    context.fillStyle = active ? '#f0f0f0' : '#a0a0a0';
    context.fillRect(x, tabY + 17, 60, 1);
    context.fillStyle = '#a0a0a0';
    context.fillRect(x + 59, tabY, 1, 18);
    const text = ITEM_OVERVIEW_TAB_BYTES[index];
    const width = text.length * 8;
    drawGlyphBytes(context, font, text, x + Math.trunc((60 - width) / 2), tabY + 1,
      '#000000', 58, 8, 16);
  }

  const listX = dialogX + 11;
  const listY = dialogY + 54;
  const listWidth = 461;
  const listHeight = 260;
  const rowLeft = listX + 1;
  const headerTop = listY + 1;
  const headerHeight = 16;
  const firstRow = headerTop + headerHeight;
  const types = tab === 0 ? ITEM_OVERVIEW_COLUMN_TYPES.weapons : ITEM_OVERVIEW_COLUMN_TYPES.items;
  const alignments = [0, 1, 1, 2, 2, 1, 1, 1, 2, 1, 2, 1, 2];
  const requestedWidths = types.map((type) => {
    const sample = nativeTextBytes(font, ITEM_OVERVIEW_WIDTH_SAMPLES[type]);
    const padding = type === 0 ? 0x17 : type === 2 ? 10 : 12;
    return sample.length * 8 + padding;
  });
  const count = engine._cc_engine_native_dialog_list_count();
  const visibleRows = engine._cc_engine_native_dialog_list_visible_rows();
  const scrollRow = engine._cc_engine_native_dialog_list_scroll_row();
  const hoveredRow = engine._cc_engine_native_dialog_list_hovered_row();
  const selectedRow = engine._cc_engine_native_dialog_list_selected_row();
  const scrollbarWidth = count > visibleRows ? 17 : 0;
  const rowWidth = listWidth - 2 - scrollbarWidth;
  const widths = [...requestedWidths];
  const requestedTotal = widths.reduce((sum, width) => sum + width, 0);
  if (requestedTotal > rowWidth && requestedTotal > 0) {
    let consumed = 0;
    for (let index = widths.length - 1; index >= 0; index -= 1) {
      widths[index] = Math.trunc(requestedWidths[index] * rowWidth / requestedTotal);
      consumed += widths[index];
    }
    widths[0] += rowWidth - consumed;
  }

  context.fillStyle = '#ffffff';
  context.fillRect(dialogX + 10, dialogY + 53, 461, 1);
  context.fillRect(listX, listY, listWidth, listHeight);
  context.fillStyle = '#808080';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, listHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(listX + 1, listY + 1, listWidth - 2, 1);
  context.fillRect(listX + 1, listY + 1, 1, listHeight - 2);

  context.fillStyle = '#f0f0f0';
  context.fillRect(rowLeft, headerTop, rowWidth, headerHeight);
  let columnX = rowLeft;
  for (let column = 0; column < types.length; column += 1) {
    const type = types[column];
    const width = widths[column];
    const text = nativeTextBytes(font, ITEM_OVERVIEW_COLUMN_LABELS[type]);
    const align = alignments[type] ?? 0;
    const x = align === 1 ? columnX + width - 5 - text.length * 8
      : align === 2 ? columnX + Math.trunc((width - text.length * 8) / 2)
        : columnX + 5;
    drawGlyphBytes(context, font, text, x, headerTop, '#000000', width - 4, 8, 16);
    context.fillStyle = '#a0a0a0';
    context.fillRect(columnX + width - 1, headerTop, 1, headerHeight);
    columnX += width;
  }
  context.fillStyle = '#a0a0a0';
  context.fillRect(rowLeft, headerTop + headerHeight, rowWidth, 1);

  context.save();
  context.beginPath();
  context.rect(rowLeft, firstRow, rowWidth, visibleRows * 16);
  context.clip();
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const row = scrollRow + visible;
    if (row >= count) break;
    const itemId = engine._cc_engine_native_dialog_list_slot(row);
    const entry = scene.itemCatalogById.get(itemId);
    if (!entry) continue;
    const rowY = firstRow + visible * 16;
    const selected = row === selectedRow || row === hoveredRow;
    if (selected) {
      context.fillStyle = '#106090';
      context.fillRect(rowLeft, rowY, rowWidth, 16);
      context.fillStyle = '#1271aa';
      context.fillRect(rowLeft, rowY, rowWidth, 1);
      context.fillStyle = '#11689d';
      context.fillRect(rowLeft, rowY + 1, rowWidth, 1);
    } else {
      const even = row % 2 === 0;
      context.fillStyle = even ? '#ffffff' : '#e2e2e2';
      context.fillRect(rowLeft, rowY, rowWidth, 16);
      context.fillStyle = even ? '#f4f4f4' : '#d1d1d1';
      context.fillRect(rowLeft, rowY, rowWidth, 1);
      context.fillStyle = even ? '#e0e0e0' : '#c0c0c0';
      context.fillRect(rowLeft, rowY + 1, rowWidth, 1);
    }
    const values = new Map();
    values.set(0, entry.name);
    values.set(3, entry.categoryLabel);
    values.set(4, nativeItemEffectLabel(entry));
    values.set(5, String(entry.effectByte));
    values.set(6, String(entry.valueAtLevel0));
    values.set(7, '0');
    values.set(8, '×');
    values.set(11, '0');
    let cellX = rowLeft;
    for (let column = 0; column < types.length; column += 1) {
      const type = types[column];
      const width = widths[column];
      const align = alignments[type] ?? 0;
      const textBytes = nativeTextBytes(font, values.get(type) ?? '');
      const textWidth = textBytes.length * 8;
      let x = align === 1 ? cellX + width - 5 - textWidth
        : align === 2 ? cellX + Math.trunc((width - textWidth) / 2)
          : cellX + 5;
      if (type === 0) {
        const iconIndex = nativeItemIconIndex(entry);
        const icon = scene.itemIcons.get(iconIndex);
        if (icon) context.drawImage(icon, cellX + 1, rowY);
        x = cellX + 17;
      }
      drawGlyphBytes(context, font, textBytes, x, rowY + 1,
        selected ? '#ffffff' : '#000000', width - 4, 8, 16);
      cellX += width;
    }
  }
  context.restore();

  if (scrollbarWidth > 0) {
    const scrollX = rowLeft + rowWidth;
    context.fillStyle = '#f0f0f0';
    context.fillRect(scrollX, firstRow, scrollbarWidth, visibleRows * 16);
    context.fillStyle = '#a0a0a0';
    context.fillRect(scrollX, firstRow, 1, visibleRows * 16);
    const trackTop = firstRow + 16;
    const trackHeight = visibleRows * 16 - 32;
    const thumbHeight = Math.max(16, Math.trunc(trackHeight * visibleRows / count));
    const maximum = Math.max(1, count - visibleRows);
    const thumbY = trackTop + Math.trunc((trackHeight - thumbHeight) * scrollRow / maximum);
    context.fillStyle = '#c0c0c0';
    context.fillRect(scrollX + 2, thumbY, 13, thumbHeight);
    context.fillStyle = '#808080';
    context.fillRect(scrollX + 2, thumbY, 1, thumbHeight);
    context.fillRect(scrollX + 2, thumbY, 13, 1);
  }

  context.canvas.dataset.nativeDialogTab = String(tab);
  context.canvas.dataset.nativeDialogFirstItem =
    String(engine._cc_engine_native_dialog_list_slot(scrollRow));
}

function terrainBadge(adaptation) {
  return TERRAIN_BADGES.find((badge) => adaptation < badge.limit) ?? TERRAIN_BADGES.at(-1);
}

function drawNativeTerrainOverview(context, engine, scene, dialogX, dialogY) {
  const listX = dialogX + 20;
  const listY = dialogY + 57;
  const listWidth = 570;
  const listHeight = 324;
  const listClientLeft = listX + 2;
  const listClientTop = listY + 2;
  const listClientWidth = listWidth - 21;
  const listClientBottom = listY + listHeight - 2;
  const headerHeight = 16;
  const rowHeight = 49;
  const firstRow = listClientTop + headerHeight;

  context.fillStyle = '#f0f0f0';
  context.fillRect(dialogX + 14, dialogY + 34, 581, 350);
  context.fillStyle = '#ffffff';
  context.fillRect(dialogX + 14, dialogY + 34, 581, 1);
  context.fillRect(dialogX + 14, dialogY + 34, 1, 350);
  context.fillStyle = '#a0a0a0';
  context.fillRect(dialogX + 14, dialogY + 383, 581, 1);
  context.fillRect(dialogX + 594, dialogY + 34, 1, 350);

  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY, listWidth, listHeight);
  context.fillStyle = '#808080';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, listHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(listX + 1, listY + 1, listWidth - 2, 1);
  context.fillRect(listX + 1, listY + 1, 1, listHeight - 2);

  context.fillStyle = '#f0f0f0';
  context.fillRect(listClientLeft, listClientTop, listClientWidth, headerHeight);
  for (let column = 0; column < scene.terrainHeaders.length; column += 1) {
    const header = scene.terrainHeaders[column];
    context.drawImage(header.image, dialogX + 8 + header.left, listClientTop);
    context.fillStyle = '#a0a0a0';
    const right = TERRAIN_COLUMN_WIDTHS.slice(0, column + 1)
      .reduce((sum, width) => sum + width, 0);
    context.fillRect(listClientLeft + right - 1, listClientTop, 1, headerHeight);
  }

  const count = engine._cc_engine_native_dialog_list_count();
  const visibleRows = engine._cc_engine_native_dialog_list_visible_rows();
  const scrollRow = engine._cc_engine_native_dialog_list_scroll_row();
  context.save();
  context.beginPath();
  context.rect(listClientLeft, firstRow, listClientWidth, listClientBottom - firstRow);
  context.clip();
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const row = scrollRow + visible;
    if (row >= count) break;
    const terrainId = engine._cc_engine_native_dialog_list_slot(row);
    const rowY = firstRow + visible * rowHeight;
    const even = row % 2 === 0;
    context.fillStyle = even ? '#ffffff' : '#e2e2e2';
    context.fillRect(listClientLeft, rowY, listClientWidth, rowHeight);
    context.fillStyle = even ? '#f4f4f4' : '#d1d1d1';
    context.fillRect(listClientLeft, rowY, listClientWidth, 1);
    context.fillStyle = even ? '#e0e0e0' : '#c0c0c0';
    context.fillRect(listClientLeft, rowY + 1, listClientWidth, 1);

    const icon = scene.terrainIcons.get(terrainId);
    if (icon) context.drawImage(icon, listClientLeft + 1, rowY, 48, 48);
    const name = nativeTextBytes(scene.dialogFont, scene.terrainNames[terrainId] ?? '');
    drawGlyphBytes(context, scene.dialogFont, name, listClientLeft + 0x35, rowY + 17,
      '#000000', 48, 8, 16);

    let cellX = listClientLeft + TERRAIN_COLUMN_WIDTHS[0];
    for (let movementType = 0; movementType < 13; movementType += 1) {
      const adaptation = engine._cc_engine_story_terrain_adaptation(movementType, terrainId);
      const badge = terrainBadge(adaptation);
      const text = nativeTextBytes(scene.terrainFont, badge.text);
      const width = TERRAIN_COLUMN_WIDTHS[movementType + 1];
      const textWidth = text.length * 8;
      drawGlyphBytes(
        context, scene.terrainFont, text,
        cellX + Math.trunc((width - textWidth) / 2), rowY + 17,
        badge.color, width, 8, 16,
      );
      cellX += width;
    }
  }
  context.restore();

  if (count > visibleRows) {
    const scrollX = listX + listWidth - 17;
    context.fillStyle = '#f0f0f0';
    context.fillRect(scrollX, firstRow, 17, listClientBottom - firstRow);
    context.fillStyle = '#a0a0a0';
    context.fillRect(scrollX, firstRow, 1, listClientBottom - firstRow);
    const trackTop = firstRow + 16;
    const trackHeight = listClientBottom - firstRow - 32;
    const thumbHeight = Math.max(16, Math.trunc(trackHeight * visibleRows / count));
    const maximum = Math.max(1, count - visibleRows);
    const thumbY = trackTop + Math.trunc((trackHeight - thumbHeight) * scrollRow / maximum);
    context.fillStyle = '#c0c0c0';
    context.fillRect(scrollX + 2, thumbY, 13, thumbHeight);
    context.fillStyle = '#808080';
    context.fillRect(scrollX + 2, thumbY, 1, thumbHeight);
    context.fillRect(scrollX + 2, thumbY, 13, 1);
  }

  context.canvas.dataset.nativeDialogFirstTerrain =
    String(engine._cc_engine_native_dialog_list_slot(scrollRow));
  context.canvas.dataset.nativeDialogTerrainRows = String(count);
}

function drawTreasureCardFrame(context, x, y, width, height, selected) {
  context.fillStyle = '#000000';
  context.fillRect(x, y, width, height);
  context.fillStyle = selected ? '#d8d8d8' : '#d4d0c8';
  context.fillRect(x + 1, y + 1, width - 2, height - 2);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 2, y + 2, width - 4, 1);
  context.fillRect(x + 2, y + 2, 1, height - 4);
  context.fillStyle = '#808080';
  context.fillRect(x + 2, y + height - 3, width - 4, 1);
  context.fillRect(x + width - 3, y + 2, 1, height - 4);
  context.fillStyle = selected ? '#e8e8e8' : '#f0f0f0';
  context.fillRect(x + 3, y + 3, width - 6, height - 6);
}

function drawTreasureDialogFrame(context, image, x, y, width, height) {
  const left = 8;
  const top = 31;
  const right = 8;
  const bottom = 8;
  context.imageSmoothingEnabled = false;
  context.fillStyle = '#f0f0f0';
  context.fillRect(x + left, y + top, width - left - right, height - top - bottom);

  // The captured title bar is fixed at its left text and right close button;
  // only the uniform middle segment is stretched by the native resize.
  context.drawImage(image, 0, 0, 285, top, x, y, width - 34, top);
  context.drawImage(image, 285, 0, 34, top, x + width - 34, y, 34, top);
  context.drawImage(image, 0, top, left, 140, x, y + top, left, height - top - bottom);
  context.drawImage(image, 311, top, right, 140,
    x + width - right, y + top, right, height - top - bottom);
  context.drawImage(image, 0, 171, 319, bottom,
    x, y + height - bottom, width, bottom);
}

function drawNativeTreasureCatalog(context, engine, scene, dialogX, dialogY) {
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  drawTreasureDialogFrame(context, scene.nativeDialogs[333],
    dialogX, dialogY, width, height);

  const gridX = dialogX + TREASURE_CLIENT_LEFT;
  const gridY = dialogY + TREASURE_CLIENT_TOP;
  const count = engine._cc_engine_native_dialog_list_count();
  const scrollRow = engine._cc_engine_native_dialog_list_scroll_row();
  const hovered = engine._cc_engine_native_dialog_list_hovered_row();
  const selected = engine._cc_engine_native_dialog_list_selected_row();
  const font = scene.dialogFont;

  context.fillStyle = '#808080';
  context.fillRect(gridX, gridY, TREASURE_GRID_WIDTH, TREASURE_GRID_HEIGHT);
  context.save();
  context.beginPath();
  context.rect(gridX, gridY, TREASURE_GRID_WIDTH, TREASURE_GRID_HEIGHT);
  context.clip();
  let firstEntry = -1;
  for (let visibleRow = 0; visibleRow < TREASURE_VISIBLE_ROWS; visibleRow += 1) {
    for (let column = 0; column < TREASURE_COLUMNS; column += 1) {
      const row = (scrollRow + visibleRow) * TREASURE_COLUMNS + column;
      if (row >= count) break;
      if (firstEntry < 0) firstEntry = row;
      const itemId = engine._cc_engine_native_dialog_list_slot(row);
      const entry = scene.treasureCatalogByItemId.get(itemId);
      if (!entry) continue;
      const x = gridX + column * TREASURE_CARD_WIDTH;
      const y = gridY + visibleRow * TREASURE_CARD_HEIGHT;
      drawTreasureCardFrame(
        context, x, y, TREASURE_CARD_WIDTH, TREASURE_CARD_HEIGHT,
        row === hovered || row === selected,
      );
      const icon = scene.itemIcons.get(entry.discovered ? entry.iconIndex & 0xff : 0x68);
      if (icon) context.drawImage(icon, x + 11, y + 12, 27, 30);
      const title = entry.discovered
        ? `No.${String(entry.number).padStart(2, '0')}: ${entry.name}`
        : `No.${String(entry.number).padStart(2, '0')}: 未知`;
      drawGlyphBytes(
        context, font, nativeTextBytes(font, title), x + 48, y + 11,
        entry.discovered ? '#000000' : '#808080', 105, 8, 16,
      );
      if (entry.discovered) {
        drawGlyphBytes(
          context, font, nativeTextBytes(font, entry.additionalEffectText),
          x + 48, y + 38, '#000000', 105, 8, 16,
        );
      }
    }
  }
  context.restore();

  const scrollX = dialogX + TREASURE_CLIENT_LEFT + TREASURE_GRID_WIDTH;
  const scrollHeight = TREASURE_GRID_HEIGHT;
  context.fillStyle = '#d4d0c8';
  context.fillRect(scrollX, gridY, 19, scrollHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(scrollX + 1, gridY + 1, 1, scrollHeight - 2);
  context.fillRect(scrollX + 1, gridY + 1, 16, 1);
  context.fillStyle = '#404040';
  context.fillRect(scrollX + 17, gridY + 1, 1, scrollHeight - 2);
  context.fillRect(scrollX + 1, gridY + scrollHeight - 2, 16, 1);
  const pageRows = Math.ceil(count / TREASURE_COLUMNS);
  const maximum = Math.max(1, pageRows - TREASURE_VISIBLE_ROWS);
  const trackTop = gridY + 18;
  const trackHeight = scrollHeight - 36;
  const thumbHeight = Math.max(16, Math.trunc(
    trackHeight * TREASURE_VISIBLE_ROWS / Math.max(1, pageRows),
  ));
  const thumbY = trackTop + Math.trunc(
    (trackHeight - thumbHeight) * scrollRow / maximum,
  );
  context.fillStyle = '#808080';
  context.fillRect(scrollX + 3, trackTop, 13, trackHeight);
  context.fillStyle = '#c0c0c0';
  context.fillRect(scrollX + 4, thumbY, 11, thumbHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(scrollX + 4, thumbY, 10, 1);
  context.fillRect(scrollX + 4, thumbY, 1, thumbHeight - 1);
  context.fillStyle = '#000000';
  context.fillRect(scrollX + 8, gridY + 7, 3, 1);
  context.fillRect(scrollX + 7, gridY + 8, 5, 1);
  context.fillRect(scrollX + 6, gridY + 9, 7, 1);
  context.fillRect(scrollX + 6, gridY + scrollHeight - 10, 7, 1);
  context.fillRect(scrollX + 7, gridY + scrollHeight - 9, 5, 1);
  context.fillRect(scrollX + 8, gridY + scrollHeight - 8, 3, 1);

  context.canvas.dataset.nativeDialogTreasureRows = String(count);
  context.canvas.dataset.nativeDialogFirstTreasure = String(firstEntry);
  context.canvas.dataset.nativeDialogTreasureScroll = String(scrollRow);
}

export function drawClassEditor(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_class_editor_visible()) {
    delete context.canvas.dataset.classEditor;
    return;
  }
  const x = clientX + engine._cc_engine_class_editor_x();
  const y = clientY + engine._cc_engine_class_editor_y();
  const width = engine._cc_engine_class_editor_width();
  const height = engine._cc_engine_class_editor_height();
  const font = scene.dialogFont;
  const pressed = engine._cc_engine_class_editor_pressed_control();
  const hovered = engine._cc_engine_class_editor_hovered_control();
  const selected = engine._cc_engine_class_editor_selected_class();
  const hoveredRow = engine._cc_engine_class_editor_hovered_row();
  const scroll = engine._cc_engine_class_editor_scroll_row();
  const visibleRows = engine._cc_engine_class_editor_visible_rows();
  const classCount = engine._cc_engine_class_editor_class_count();

  const drawButton = (buttonX, buttonY, buttonWidth, buttonHeight, control, text) => {
    const isPressed = pressed === control;
    const isHovered = hovered === control;
    context.fillStyle = isPressed ? '#c8c8c8' : isHovered ? '#e8e8e8' : '#d4d0c8';
    context.fillRect(x + buttonX, y + buttonY, buttonWidth, buttonHeight);
    context.strokeStyle = isPressed ? '#808080' : '#ffffff';
    context.beginPath();
    context.moveTo(x + buttonX + 0.5, y + buttonY + buttonHeight - 0.5);
    context.lineTo(x + buttonX + 0.5, y + buttonY + 0.5);
    context.lineTo(x + buttonX + buttonWidth - 0.5, y + buttonY + 0.5);
    context.stroke();
    context.strokeStyle = isPressed ? '#ffffff' : '#404040';
    context.beginPath();
    context.moveTo(x + buttonX + buttonWidth - 0.5, y + buttonY + 1.5);
    context.lineTo(x + buttonX + buttonWidth - 0.5, y + buttonY + buttonHeight - 0.5);
    context.lineTo(x + buttonX + 1.5, y + buttonY + buttonHeight - 0.5);
    context.stroke();
    const textWidth = text.length * 8;
    drawGlyphBytes(
      context, font, text,
      x + buttonX + Math.trunc((buttonWidth - textWidth) / 2) + (isPressed ? 1 : 0),
      y + buttonY + Math.trunc((buttonHeight - 16) / 2) + (isPressed ? 1 : 0),
      '#000000', buttonWidth - 4, 8, 16,
    );
  };

  context.save();
  context.imageSmoothingEnabled = false;
  context.fillStyle = '#000000';
  context.fillRect(x - 1, y - 1, width + 2, height + 2);
  context.fillStyle = '#d4d0c8';
  context.fillRect(x, y, width, height);
  context.fillStyle = '#ffffff';
  context.fillRect(x + 1, y + 1, width - 2, 1);
  context.fillRect(x + 1, y + 1, 1, height - 2);
  context.fillStyle = '#808080';
  context.fillRect(x + 1, y + height - 2, width - 2, 1);
  context.fillRect(x + width - 2, y + 1, 1, height - 2);

  const gradient = context.createLinearGradient(x + 3, 0, x + width - 3, 0);
  gradient.addColorStop(0, '#08246e');
  gradient.addColorStop(0.72, '#356ba8');
  gradient.addColorStop(1, '#8db4de');
  context.fillStyle = gradient;
  context.fillRect(x + 3, y + 3, width - 6, 21);
  drawGlyphBytes(context, font, CLASS_EDITOR_TITLE_BYTES,
    x + 7, y + 5, '#ffffff', width - 40, 8, 16);

  const listX = x + 12;
  const listY = y + 30;
  const listWidth = 268;
  const listHeight = 348;
  context.fillStyle = '#ffffff';
  context.fillRect(listX, listY, listWidth, listHeight);
  context.fillStyle = '#404040';
  context.fillRect(listX, listY, listWidth, 1);
  context.fillRect(listX, listY, 1, listHeight);
  context.fillStyle = '#ffffff';
  context.fillRect(listX + 1, listY + 1, listWidth - 1, 1);
  context.fillRect(listX + 1, listY + 1, 1, listHeight - 1);

  context.save();
  context.beginPath();
  context.rect(listX + 1, listY + 1, listWidth - 14, listHeight - 2);
  context.clip();
  const classes = scene.unitRow?.classes ?? [];
  for (let visibleIndex = 0; visibleIndex < visibleRows; visibleIndex += 1) {
    const classId = scroll + visibleIndex;
    if (classId >= classCount) break;
    const rowY = listY + 2 + visibleIndex * 16;
    if (classId === selected || classId === hoveredRow) {
      context.fillStyle = classId === selected ? '#000080' : '#d6e6ff';
      context.fillRect(listX + 2, rowY, listWidth - 16, 16);
    }
    const idText = new TextEncoder().encode(`${String(classId).padStart(2, '0')} `);
    const classText = classes[classId] ?? new Uint8Array();
    const range = engine._cc_engine_story_class_attack_range(classId);
    const rangeText = new TextEncoder().encode(` [${range}]`);
    const rowText = new Uint8Array(idText.length + classText.length + rangeText.length);
    rowText.set(idText);
    rowText.set(classText, idText.length);
    rowText.set(rangeText, idText.length + classText.length);
    drawGlyphBytes(
      context, font, rowText, listX + 4, rowY + 1,
      classId === selected ? '#ffffff' : '#000000', listWidth - 20, 8, 16,
    );
  }
  context.restore();

  if (classCount > visibleRows) {
    const scrollX = listX + listWidth - 12;
    context.fillStyle = '#e3e3e3';
    context.fillRect(scrollX, listY + 1, 11, listHeight - 2);
    const trackHeight = listHeight - 4;
    const thumbHeight = Math.max(18, Math.trunc(trackHeight * visibleRows / classCount));
    const maximum = Math.max(1, classCount - visibleRows);
    const thumbY = listY + 2 +
      Math.trunc((trackHeight - thumbHeight) * scroll / maximum);
    context.fillStyle = '#c0c0c0';
    context.fillRect(scrollX + 1, thumbY, 9, thumbHeight);
    context.strokeStyle = '#808080';
    context.strokeRect(scrollX + 1.5, thumbY + 0.5, 8, thumbHeight - 1);
  }

  const selectedBytes = classes[selected] ?? new Uint8Array();
  drawGlyphBytes(context, font, selectedBytes, x + 292, y + 41,
    '#000000', 180, 8, 16);
  drawGlyphBytes(context, font, CLASS_EDITOR_RANGE_BYTES, x + 292, y + 72,
    '#000000', 100, 8, 16);
  const currentRange = engine._cc_engine_story_class_attack_range(selected);
  const currentRangeBytes = new TextEncoder().encode(String(currentRange).padStart(2, ' '));
  drawGlyphBytes(context, font, currentRangeBytes, x + 370, y + 72,
    '#000000', 32, 8, 16);

  drawButton(310, 171, 32, 24, -20, new TextEncoder().encode('-'));
  drawButton(394, 171, 32, 24, -21, new TextEncoder().encode('+'));
  drawButton(292, 217, 144, 28, -22, CLASS_EDITOR_RESTORE_BYTES);
  drawButton(292, 251, 144, 28, -23, CLASS_EDITOR_RESTORE_ALL_BYTES);
  drawButton(492, 376, 96, 28, -24, CLASS_EDITOR_CLOSE_BYTES);
  context.restore();

  context.canvas.dataset.classEditor = '1';
  context.canvas.dataset.classEditorSelected = String(selected);
  context.canvas.dataset.classEditorRange = String(currentRange);
  context.canvas.dataset.classEditorScroll = String(scroll);
}

export function drawNativeSettings(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_settings_visible()) {
    delete context.canvas.dataset.settings;
    return;
  }
  const settings = scene.settings;
  const x = clientX + engine._cc_engine_settings_x();
  const y = clientY + engine._cc_engine_settings_y();
  const clientXPosition = clientX + engine._cc_engine_settings_client_x();
  const clientYPosition = clientY + engine._cc_engine_settings_client_y();
  const clientWidth = engine._cc_engine_settings_width() - 16;
  const clientHeight = engine._cc_engine_settings_height() - 39;
  const controlRect = (control) => ({
    x: clientX + engine._cc_engine_settings_control_x(control),
    y: clientY + engine._cc_engine_settings_control_y(control),
    width: engine._cc_engine_settings_control_width(control),
    height: engine._cc_engine_settings_control_height(control),
  });

  context.drawImage(
    settings.frame, x, y,
    engine._cc_engine_settings_width(), engine._cc_engine_settings_height(),
  );
  context.drawImage(settings.client, clientXPosition, clientYPosition,
    clientWidth, clientHeight);

  for (const control of SETTINGS_CHECKBOX_CONTROLS) {
    if (engine._cc_engine_settings_checked(control)) continue;
    const rect = controlRect(control);
    if (control === 1036) {
      context.drawImage(settings.checkboxUnchecked, rect.x, rect.y,
        rect.width, rect.height);
    } else {
      context.drawImage(settings.checkboxUnchecked, 0, 0, 13, 13,
        rect.x, rect.y, 13, 13);
    }
  }

  const unselectedRadioSourceX = 44;
  const unselectedRadioSourceY = 185;
  if (engine._cc_engine_settings_message_speed() !== 1) {
    for (const control of SETTINGS_MESSAGE_SPEED_CONTROLS) {
      const rect = controlRect(control);
      context.drawImage(
        settings.client,
        engine._cc_engine_settings_checked(control)
          ? 104 : unselectedRadioSourceX,
        engine._cc_engine_settings_checked(control)
          ? 185 : unselectedRadioSourceY,
        13, 13, rect.x, rect.y, 13, 13,
      );
    }
  }
  if (engine._cc_engine_settings_movement_speed() !== 1) {
    for (const control of SETTINGS_MOVEMENT_SPEED_CONTROLS) {
      const rect = controlRect(control);
      context.drawImage(
        settings.client, engine._cc_engine_settings_checked(control) ? 104 : 44,
        228, 13, 13, rect.x, rect.y, 13, 13,
      );
    }
  }

  const combo = controlRect(1488);
  const pattern = engine._cc_engine_settings_dialogue_pattern();
  if (pattern !== 0) {
    context.drawImage(
      settings.client, 92, 261, combo.width, combo.height,
      combo.x, combo.y, combo.width, combo.height,
    );
    context.fillStyle = '#ffffff';
    context.fillRect(combo.x + 1, combo.y + 1, combo.width - 21, combo.height - 2);
    drawGlyphBytes(
      context, scene.dialogFont,
      nativeTextBytes(scene.dialogFont, SETTINGS_DIALOGUE_PATTERNS[pattern] ?? '花色１'),
      combo.x + 6, combo.y + 2, '#000000', combo.width - 26, 8, 16,
    );
  }

  const pressed = engine._cc_engine_settings_pressed_control();
  for (const [control, sourceX, sourceY] of [
    [1, 33, 294], [2, 137, 294],
  ]) {
    if (pressed !== control) continue;
    const rect = controlRect(control);
    context.fillStyle = '#f0f0f0';
    context.fillRect(rect.x, rect.y, rect.width, rect.height);
    context.drawImage(settings.client, sourceX, sourceY,
      rect.width, rect.height, rect.x + 1, rect.y + 1,
      rect.width, rect.height);
  }

  if (engine._cc_engine_settings_combo_open()) {
    const popupX = combo.x;
    const popupY = combo.y + combo.height;
    const popupWidth = combo.width;
    const popupHeight = 62;
    const hovered = engine._cc_engine_settings_combo_hovered_row();
    context.fillStyle = '#808080';
    context.fillRect(popupX + 2, popupY + 2, popupWidth, popupHeight);
    context.fillStyle = '#ffffff';
    context.fillRect(popupX, popupY, popupWidth, popupHeight);
    context.fillStyle = '#404040';
    context.fillRect(popupX, popupY, popupWidth, 1);
    context.fillRect(popupX, popupY, 1, popupHeight);
    context.fillRect(popupX + popupWidth - 1, popupY, 1, popupHeight);
    context.fillRect(popupX, popupY + popupHeight - 1, popupWidth, 1);
    for (let row = 0; row < SETTINGS_DIALOGUE_PATTERNS.length; row += 1) {
      const rowY = popupY + 1 + row * 12;
      context.fillStyle = row === hovered ? '#0078d4' : '#ffffff';
      context.fillRect(popupX + 1, rowY, popupWidth - 2, 12);
      context.save();
      context.beginPath();
      context.rect(popupX + 1, rowY, popupWidth - 2, 12);
      context.clip();
      drawGlyphBytes(
        context, scene.dialogFont,
        nativeTextBytes(scene.dialogFont, SETTINGS_DIALOGUE_PATTERNS[row]),
        popupX + 2, rowY - 6, row === hovered ? '#ffffff' : '#000000',
        popupWidth - 4, 8, 16,
      );
      context.restore();
    }
  }

  context.canvas.dataset.settings = '1';
  context.canvas.dataset.settingsHoveredControl = String(
    engine._cc_engine_settings_hovered_control(),
  );
  context.canvas.dataset.settingsPressedControl = String(
    engine._cc_engine_settings_pressed_control(),
  );
  context.canvas.dataset.settingsComboOpen = String(
    engine._cc_engine_settings_combo_open(),
  );
  context.canvas.dataset.settingsMessageSpeed = String(
    engine._cc_engine_settings_message_speed(),
  );
  context.canvas.dataset.settingsMovementSpeed = String(
    engine._cc_engine_settings_movement_speed(),
  );
  context.canvas.dataset.settingsDialoguePattern = String(
    engine._cc_engine_settings_dialogue_pattern(),
  );
}

function drawNativeConfirm339(context, engine, scene, dialogX, dialogY) {
  const image = scene.nativeDialogs[339];
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  const clientLeft = 8;
  const clientTop = 31;
  const clientWidth = width - 16;
  const clientHeight = height - 39;

  context.fillStyle = '#f3f3f3';
  context.fillRect(dialogX, dialogY, width, clientTop);
  context.fillStyle = '#000000';
  context.fillRect(dialogX, dialogY + clientTop, clientLeft, clientHeight + 8);
  context.fillRect(dialogX + width - clientLeft, dialogY + clientTop,
    clientLeft, clientHeight + 8);
  context.fillRect(dialogX, dialogY + height - 8, width, 8);
  context.fillStyle = '#f0f0f0';
  context.fillRect(
    dialogX + clientLeft, dialogY + clientTop, clientWidth, clientHeight,
  );

  drawGlyphBytes(
    context, scene.dialogFont, nativeTextBytes(scene.dialogFont, '确认'),
    dialogX + 16, dialogY + 8, '#000000', width - 32, 8, 16,
  );
  context.drawImage(
    image, 19, 42, 32, 32,
    dialogX + clientLeft + 11, dialogY + clientTop + 11, 32, 32,
  );

  const messageX = engine._cc_engine_native_dialog_message_x();
  const messageY = engine._cc_engine_native_dialog_message_y();
  const messageWidth = engine._cc_engine_native_dialog_message_width();
  const messageText = engine.UTF8ToString(engine._cc_engine_story_scenario_text());
  const message = messageText.length > 0 ? messageText : '现在无法显示';
  drawGlyphBytes(
    context, scene.dialogFont, nativeTextBytes(scene.dialogFont, message),
    dialogX + messageX, dialogY + messageY,
    '#000000', messageWidth, 8, 16,
  );

  const buttonX = engine._cc_engine_native_dialog_confirm_button_x();
  const buttonY = engine._cc_engine_native_dialog_confirm_button_y();
  context.drawImage(
    image, 19, 85, 75, 21,
    dialogX + buttonX, dialogY + buttonY, 75, 21,
  );
  context.canvas.dataset.nativeDialogMessage = message;
  context.canvas.dataset.nativeDialogConfirmButton = `${buttonX},${buttonY}`;
}

function drawNativeSaveList(context, engine, scene, dialogX, dialogY) {
  const font = scene.dialogFont;
  const clientX = dialogX + 8;
  const clientY = dialogY + 31;
  const listX = clientX + 6;
  const listY = clientY + 23;
  const listWidth = 344;
  const rowHeight = 14;
  const visibleRows = engine._cc_engine_native_dialog_list_visible_rows();
  const count = engine._cc_engine_native_dialog_list_count();
  const scrollRow = engine._cc_engine_native_dialog_list_scroll_row();
  const hoveredRow = engine._cc_engine_native_dialog_list_hovered_row();
  const selectedRow = engine._cc_engine_native_dialog_list_selected_row();
  const columns = [52, 52, listWidth];
  const selectedColor = engine._cc_engine_native_dialog_resource() === 338
    ? '#a03020'
    : '#316ac5';

  context.save();
  context.beginPath();
  context.rect(listX, listY, listWidth, 153);
  context.clip();
  for (let visible = 0; visible < visibleRows; visible += 1) {
    const row = scrollRow + visible;
    if (row >= count) break;
    const slot = engine._cc_engine_native_dialog_list_slot(row);
    const rowY = listY + visible * rowHeight;
    if (row === selectedRow) {
      context.fillStyle = selectedColor;
      context.fillRect(listX, rowY, listWidth, rowHeight);
    } else if (row === hoveredRow) {
      context.fillStyle = '#e8e8e8';
      context.fillRect(listX, rowY, listWidth, rowHeight);
    }
    const level = engine._cc_engine_native_save_slot_level(slot);
    const values = [
      `No.${String(row + 1).padStart(2, '0')}`,
      level < 1 ? '--' : `Lv.${String(level).padStart(2, '0')}`,
      engine.UTF8ToString(engine._cc_engine_native_save_slot_description(slot)),
    ];
    const color = row === selectedRow ? '#ffffff' : '#202020';
    let left = 0;
    for (let column = 0; column < values.length; column += 1) {
      const right = columns[column];
      const bytes = nativeTextBytes(font, values[column]);
      context.save();
      context.beginPath();
      context.rect(listX + left + 5, rowY, Math.max(0, right - left - 10), rowHeight);
      context.clip();
      drawGlyphBytes(
        context, font, bytes, listX + left + 5, rowY,
        color, Math.max(0, right - left - 10), 8, 16,
      );
      context.restore();
      left = right;
    }
  }
  context.fillStyle = '#c0c0c0';
  context.fillRect(listX + 51, listY, 1, Math.min(visibleRows, count) * rowHeight);
  context.fillRect(listX + 103, listY, 1, Math.min(visibleRows, count) * rowHeight);
  context.restore();

  context.canvas.dataset.nativeSaveList = '1';
  context.canvas.dataset.nativeSaveSelectedRow = String(selectedRow);
  context.canvas.dataset.nativeSaveHoveredRow = String(hoveredRow);
}

function drawNativeSaveConfirm340(context, engine, scene, dialogX, dialogY) {
  const image = scene.nativeDialogs[340];
  const width = engine._cc_engine_native_dialog_width();
  const height = engine._cc_engine_native_dialog_height();
  const extraWidth = Math.max(0, width - 198);
  const extraHeight = Math.max(0, height - 125);
  if (extraWidth === 0 && extraHeight === 0) {
    context.drawImage(image, dialogX, dialogY);
  } else {
    context.fillStyle = '#f3f3f3';
    context.fillRect(dialogX, dialogY, width, 31);
    context.drawImage(image, 0, 0, 120, 31, dialogX, dialogY, 120, 31);
    context.fillStyle = '#000000';
    context.fillRect(dialogX, dialogY + 31, 8, height - 31);
    context.fillRect(dialogX + width - 8, dialogY + 31, 8, height - 31);
    context.fillRect(dialogX, dialogY + height - 8, width, 8);
    context.fillStyle = '#f0f0f0';
    context.fillRect(dialogX + 8, dialogY + 31, width - 16, height - 39);

    const availableWidth = width - 16;
    const remaining = Math.max(0, availableWidth - 150);
    const yesX = 8 + Math.trunc(remaining / 3);
    const noX = 8 + 75 + Math.trunc((remaining * 2) / 3);
    const buttonY = 31 + 54 + extraHeight;
    context.drawImage(image, 19, 85, 75, 21, dialogX + yesX, dialogY + buttonY, 75, 21);
    context.drawImage(image, 104, 85, 75, 21, dialogX + noX, dialogY + buttonY, 75, 21);
  }
  const messageX = engine._cc_engine_native_dialog_message_x();
  const messageY = engine._cc_engine_native_dialog_message_y();
  const messageWidth = engine._cc_engine_native_dialog_message_width();
  const messageHeight = engine._cc_engine_native_dialog_message_height();
  const message = engine.UTF8ToString(engine._cc_engine_native_dialog_confirm_message());
  context.save();
  context.beginPath();
  context.rect(dialogX + messageX, dialogY + messageY, messageWidth, messageHeight);
  context.clip();
  drawGlyphBytes(
    context, scene.dialogFont, nativeTextBytes(scene.dialogFont, message),
    dialogX + messageX, dialogY + messageY, '#202020', messageWidth, 8, 16,
  );
  context.restore();
  context.canvas.dataset.nativeDialogConfirmMessage = message;
}

export function drawNativeDialog(context, engine, scene, clientX, clientY) {
  const resource = engine._cc_engine_native_dialog_resource();
  if (resource === 0) {
    delete context.canvas.dataset.nativeDialog;
    delete context.canvas.dataset.nativeDialogRowCount;
    return;
  }
  const image = scene.nativeDialogs?.[resource];
  const x = clientX + engine._cc_engine_native_dialog_x();
  const y = clientY + engine._cc_engine_native_dialog_y();
  if (!image) {
    context.fillStyle = '#f0f0f0';
    context.fillRect(x, y, engine._cc_engine_native_dialog_width(), engine._cc_engine_native_dialog_height());
    return;
  }
  context.save();
  if (resource === 339) {
    drawNativeConfirm339(context, engine, scene, x, y);
  } else if (resource === 333) {
    drawNativeTreasureCatalog(context, engine, scene, x, y);
  } else if (resource === 337 || resource === 338) {
    context.drawImage(image, x, y);
    drawNativeSaveList(context, engine, scene, x, y);
  } else if (resource === 340) {
    drawNativeSaveConfirm340(context, engine, scene, x, y);
  } else {
    context.drawImage(image, x, y);
    if (resource === 186) drawNativeRoster(context, engine, scene, x, y);
    if (resource === 325) drawNativeItemOverview(context, engine, scene, x, y);
    if (resource === 335) drawNativeTerrainOverview(context, engine, scene, x, y);
  }
  context.restore();
  context.canvas.dataset.nativeDialog = String(resource);
  context.canvas.dataset.nativeDialogRowCount = String(engine._cc_engine_native_dialog_list_count());
}

function drawStoryToolbar(context, engine, scene, x, y) {
  const toolbar = scene.toolbar;
  context.fillStyle = '#f0f0f0';
  context.fillRect(x, y, 640, 40);
  context.fillStyle = '#a0a0a0';
  context.fillRect(x, y, 640, 1);
  context.fillStyle = '#ffffff';
  context.fillRect(x, y + 1, 640, 1);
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

function drawDialogue(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_story_dialogue_visible()) return;
  const paneRight = engine._cc_engine_story_dialogue_pane_right() !== 0;
  const panelX = clientX + engine._cc_engine_story_dialogue_x();
  const panelY = clientY + engine._cc_engine_story_dialogue_y();
  const contentOffset = paneRight ? 0 : 0x50;
  drawPanel(context, scene, panelX, panelY);
  const portraitIndex = engine._cc_engine_story_dialogue_portrait();
  const face = scene.faces.get(portraitIndex);
  if (face) {
    if (!scene.portraitCache.has(portraitIndex)) {
      scene.portraitCache.set(portraitIndex, portraitCanvas(face, scene.portraitPalette));
    }
    context.drawImage(scene.portraitCache.get(portraitIndex), panelX + (paneRight ? 360 : 8), panelY + 8);
  }
  context.fillStyle = "#fff";
  context.fillRect(panelX + contentOffset + 32, panelY + 26, 288, 64);
  context.drawImage(scene.leftCap, panelX + contentOffset + 16, panelY + 26);
  context.drawImage(scene.rightCap, panelX + contentOffset + 320, panelY + 26);
  context.drawImage(
    paneRight ? scene.tailRight : scene.tailLeft,
    panelX + (paneRight ? 336 : 80),
    panelY + 60,
  );
  const speaker = readString(
    engine,
    engine._cc_engine_story_dialogue_speaker(),
    engine._cc_engine_story_dialogue_speaker_size(),
  );
  const text = readString(
    engine,
    engine._cc_engine_story_dialogue_text(),
    engine._cc_engine_story_dialogue_text_size(),
  );
  drawGlyphBytes(
    context, scene.nameFont, speaker, panelX + contentOffset + 16, panelY + 6,
    "#0000f0", 288, 8, 16,
  );
  const body = paletteRgb(scene.palette, 0x1f);
  const bodyColor = `rgb(${body[0]},${body[1]},${body[2]})`;
  drawGlyphBytes(
    context, scene.dialogFont, text, panelX + contentOffset + 32, panelY + 24,
    bodyColor, 288, 8, 20,
  );
}

function drawChoice(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_story_choice_visible()) return;
  const panelX = clientX + (640 >> 1) - 0xd8;
  const panelY = clientY + (440 >> 1) - 0x30;
  const textX = ((panelX + 0x68) >> 3) << 3;
  const textY = panelY + 0x1a;
  const rowY = panelY + 0x1d;
  drawPanel(context, scene, panelX, panelY, 432, 96, scene.choiceTile);

  const portraitIndex = engine._cc_engine_story_choice_portrait();
  const face = scene.faces.get(portraitIndex);
  if (face) {
    if (!scene.portraitCache.has(portraitIndex)) {
      scene.portraitCache.set(portraitIndex, portraitCanvas(face, scene.portraitPalette));
    }
    context.drawImage(scene.portraitCache.get(portraitIndex), panelX + 8, panelY + 8);
  }

  context.fillStyle = '#ffffff';
  context.fillRect(panelX + 0x70, panelY + 0x1a, 0x120, 0x40);
  context.drawImage(scene.leftCap, panelX + 0x60, panelY + 0x1a);
  context.drawImage(scene.rightCap, panelX + 0x190, panelY + 0x1a);
  context.drawImage(scene.tailLeft, panelX + 0x50, panelY + 0x3c);

  const hovered = engine._cc_engine_story_choice_hovered();
  const pressed = engine._cc_engine_story_choice_pressed();
  const count = engine._cc_engine_story_choice_count();
  const normal = paletteRgb(scene.palette, 0x1f);
  const alternate = paletteRgb(scene.palette, 0x12);
  const selected = paletteRgb(scene.palette, 0x28);
  for (let index = 0; index < count; index += 1) {
    if (index === hovered || index === pressed) {
      const color = index === pressed ? selected : alternate;
      context.fillStyle = `rgb(${color[0]},${color[1]},${color[2]})`;
      context.fillRect(textX, rowY + index * 0x14, 0x120, 0x12);
    }
    const pointer = engine._cc_engine_story_choice_text(index);
    const length = engine._cc_engine_story_choice_text_size(index);
    const bytes = readString(engine, pointer, length);
    const color = index === pressed ? alternate : normal;
    drawGlyphBytes(
      context,
      scene.dialogFont,
      bytes,
      textX + 8,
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

function drawBattlefield(context, engine, scene, clientX, clientY, storyActorIds) {
  if (!scene.battleMap) {
    context.fillStyle = '#000';
    context.fillRect(clientX, clientY + 40, BATTLE_VIEW_WIDTH, BATTLE_VIEW_HEIGHT);
    return [];
  }
  const camera = {
    x: engine._cc_engine_story_battle_camera_x(),
    y: engine._cc_engine_story_battle_camera_y(),
  };
  context.save();
  context.beginPath();
  context.rect(clientX, clientY + 40, BATTLE_VIEW_WIDTH, BATTLE_VIEW_HEIGHT);
  context.clip();
  context.drawImage(
    scene.battleMap,
    clientX - camera.x,
    clientY + 40 - camera.y,
    scene.battleMap.naturalWidth,
    scene.battleMap.naturalHeight,
  );

  const battlePhase = engine._cc_engine_story_battle_phase();
  const battleWidth = engine._cc_engine_story_battle_width();
  const battleHeight = engine._cc_engine_story_battle_height();
  if (engine._cc_engine_story_battle_range_flash_visible() !== 0) {
    const left = engine._cc_engine_story_battle_range_flash_left();
    const top = engine._cc_engine_story_battle_range_flash_top();
    const right = engine._cc_engine_story_battle_range_flash_right();
    const bottom = engine._cc_engine_story_battle_range_flash_bottom();
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        context.drawImage(
          scene.flashHatch,
          clientX + x * BATTLE_TILE - camera.x,
          clientY + 40 + y * BATTLE_TILE - camera.y,
        );
      }
    }
  }
  if (battlePhase === 1) {
    for (let y = 0; y < battleHeight; y += 1) {
      for (let x = 0; x < battleWidth; x += 1) {
        const index = y * battleWidth + x;
        const drawX = clientX + x * BATTLE_TILE - camera.x;
        const drawY = clientY + 40 + y * BATTLE_TILE - camera.y;
        if (engine._cc_engine_story_battle_move_cell(index) !== 0) {
          context.drawImage(scene.moveHatch, drawX, drawY);
        }
      }
    }
  }
  if (battlePhase === 1 || battlePhase === 4) {
    for (let y = 0; y < battleHeight; y += 1) {
      for (let x = 0; x < battleWidth; x += 1) {
        const index = y * battleWidth + x;
        if (engine._cc_engine_story_battle_attack_cell(index) === 0) continue;
        const drawX = clientX + x * BATTLE_TILE - camera.x;
        const drawY = clientY + 40 + y * BATTLE_TILE - camera.y;
        context.drawImage(scene.attackCursor, drawX, drawY);
      }
    }
  }
  const hoverX = engine._cc_engine_story_battle_hover_x();
  const hoverY = engine._cc_engine_story_battle_hover_y();
  if (hoverX >= 0 && hoverY >= 0 && hoverX < battleWidth && hoverY < battleHeight) {
    context.drawImage(
      scene.hoverCursor,
      clientX + hoverX * BATTLE_TILE - camera.x,
      clientY + 40 + hoverY * BATTLE_TILE - camera.y,
    );
  }
  context.restore();

  const actors = [];
  for (let slot = 0; slot < engine._cc_engine_story_battle_actor_count(); slot += 1) {
    if (engine._cc_engine_story_battle_actor_status(slot) !== 2) continue;
    const unit = engine._cc_engine_story_battle_actor_unit(slot);
    if (storyActorIds.has(unit)) continue;
    const drawX = engine._cc_engine_story_battle_actor_draw_x(slot);
    const drawY = engine._cc_engine_story_battle_actor_draw_y(slot);
    if (drawX < 0 || drawY < 0 || drawX >= BATTLE_MAP_WIDTH * BATTLE_TILE ||
        drawY >= BATTLE_MAP_HEIGHT * BATTLE_TILE) continue;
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
  actors.sort((left, right) => left.depth - right.depth);
  return actors;
}

function paletteColor(palette, index) {
  const rgb = paletteRgb(palette, index);
  return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
}

function fillNativePattern(context, pattern, x, y, width, height) {
  if (!pattern || width <= 0 || height <= 0) return;
  for (let row = 0; row < height; row += pattern.height) {
    for (let column = 0; column < width; column += pattern.width) {
      context.drawImage(
        pattern,
        0,
        0,
        Math.min(pattern.width, width - column),
        Math.min(pattern.height, height - row),
        x + column,
        y + row,
        Math.min(pattern.width, width - column),
        Math.min(pattern.height, height - row),
      );
    }
  }
}

function drawBattleUnitInformationRow(context, engine, scene, clientX, clientY) {
  if (engine._cc_engine_story_battle_unit_information_visible() === 0) return;
  const rowX = clientX + engine._cc_engine_story_battle_unit_information_x();
  const rowY = clientY + 40 + engine._cc_engine_story_battle_unit_information_y();
  const width = 192;
  const height = 96;
  if (rowX + width <= clientX || rowY + height <= clientY + 40 ||
      rowX >= clientX + BATTLE_VIEW_WIDTH || rowY >= clientY + 40 + BATTLE_VIEW_HEIGHT) {
    return;
  }

  context.save();
  context.beginPath();
  context.rect(clientX, clientY + 40, BATTLE_VIEW_WIDTH, BATTLE_VIEW_HEIGHT);
  context.clip();
  const visibleX = Math.max(clientX, rowX);
  const visibleY = Math.max(clientY + 40, rowY);
  const visibleWidth = Math.min(clientX + BATTLE_VIEW_WIDTH, rowX + width) - visibleX;
  const visibleHeight = Math.min(clientY + 40 + BATTLE_VIEW_HEIGHT, rowY + height) - visibleY;
  if (visibleWidth > 0 && visibleHeight > 0) {
    // 0x430480 darkens palette components by four native nibbles (64 RGB).
    const image = context.getImageData(visibleX, visibleY, visibleWidth, visibleHeight);
    for (let offset = 0; offset < image.data.length; offset += 4) {
      image.data[offset] = Math.max(0, image.data[offset] - 64);
      image.data[offset + 1] = Math.max(0, image.data[offset + 1] - 64);
      image.data[offset + 2] = Math.max(0, image.data[offset + 2] - 64);
    }
    context.putImageData(image, visibleX, visibleY);
  }

  // 0x453C17 paints the right/bottom 3-cell bevel and the 1-pixel top/left edge.
  context.fillStyle = paletteColor(scene.palette, 0x18);
  context.fillRect(rowX, rowY, width - 2, 1);
  context.fillRect(rowX, rowY, 1, height - 2);
  for (let edge = 0; edge < 3; edge += 1) {
    context.fillStyle = paletteColor(scene.palette, 0x1d + edge);
    context.fillRect(rowX, rowY + height - 3 + edge, width - edge, 1);
    context.fillRect(rowX + width - 3 + edge, rowY, 1, height);
  }

  const font = scene.unitRow.font;
  const slot = engine._cc_engine_story_battle_unit_information_slot();
  const name = readString(
    engine,
    engine._cc_engine_story_battle_unit_information_name(),
    engine._cc_engine_story_battle_unit_information_name_size(),
  );
  const white = paletteColor(scene.palette, 0x1f);
  const green = paletteColor(scene.palette, 0x53);
  drawGlyphBytes(context, font, name, rowX + 8, rowY + 4, white, 184, 8, 16);

  const classId = engine._cc_engine_story_battle_actor_class(slot);
  const level = engine._cc_engine_story_battle_actor_level(slot);
  const classBytes = scene.unitRow.classes[classId] ?? new Uint8Array();
  const levelText = new TextEncoder().encode(` Lv${String(level).padStart(2, " ")}`);
  const classAndLevel = new Uint8Array(classBytes.length + levelText.length);
  classAndLevel.set(classBytes);
  classAndLevel.set(levelText, classBytes.length);
  drawGlyphBytes(
    context, font, classAndLevel, rowX + 80, rowY + 4, white, 108, 8, 16,
  );

  const hp = engine._cc_engine_story_battle_actor_hp(slot);
  const maxHp = engine._cc_engine_story_battle_actor_max_hp(slot);
  const mp = engine._cc_engine_story_battle_actor_mp(slot);
  const maxMp = engine._cc_engine_story_battle_actor_max_mp(slot);
  const drawGauge = (kind, y, value, maximum) => {
    const x = rowX + 48;
    context.fillStyle = paletteColor(scene.palette, 0x1f);
    context.fillRect(x, y + 8, 128, 8);
    if (maximum > 0 && value > 0) {
      const percentage = Math.trunc(value * 100 / maximum);
      const ratio = Math.trunc(percentage * 128 / 100);
      fillNativePattern(context, scene.unitRow.patterns.get(kind), x, y + 8, ratio, 8);
    }
    const icon = scene.unitRow.icons.get(kind);
    if (icon) context.drawImage(icon, rowX + 16, y);
  };
  drawGauge(0, rowY + 24, hp, maxHp);
  drawGauge(1, rowY + 48, mp, maxMp);

  const hpText = new TextEncoder().encode(`${String(hp).padStart(4, " ")} /${String(maxHp).padStart(4, " ")}`);
  const mpText = new TextEncoder().encode(`${String(mp).padStart(4, " ")} /${String(maxMp).padStart(4, " ")}`);
  drawGlyphBytes(context, font, hpText, rowX + 72, rowY + 24, white, 112, 8, 16);
  drawGlyphBytes(context, font, mpText, rowX + 72, rowY + 48, white, 112, 8, 16);

  const footerKind = engine._cc_engine_story_battle_unit_information_footer_kind();
  const footerY = rowY + 75;
  if (footerKind === 0) {
    drawGlyphBytes(
      context, font, new Uint8Array([0x45, 0x78, 0x70]), rowX + 8, footerY,
      green, 40, 8, 16,
    );
    const experience = engine._cc_engine_story_battle_unit_information_experience();
    const experienceText = new TextEncoder().encode(
      experience === 0xff ? "MAX" : String(experience),
    );
    drawGlyphBytes(context, font, experienceText, rowX + 56, footerY, white, 24, 8, 16);
  } else {
    const faction = footerKind === 1
      ? new Uint8Array([0xd3, 0xd1, 0xbe, 0xfc])
      : new Uint8Array([0xb5, 0xd0, 0xbe, 0xfc]);
    drawGlyphBytes(
      context, font, faction, rowX + 8, footerY,
      paletteColor(scene.palette, footerKind === 1 ? 0x24 : 0x35), 40, 8, 16,
    );
  }

  const terrain = engine._cc_engine_story_battle_unit_information_terrain();
  drawGlyphBytes(
    context, font, scene.unitRow.terrains[terrain] ?? new Uint8Array(),
    rowX + 80, footerY, green, 48, 8, 16,
  );
  const adaptation = engine._cc_engine_story_battle_unit_information_adaptation();
  drawGlyphBytes(
    context, font, new TextEncoder().encode(`${adaptation * 10}%`),
    rowX + 136, footerY, white, 56, 8, 16,
  );
  context.restore();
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

export function drawNativeScene(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_story_scene_ready()) return;
  drawStoryToolbar(context, engine, scene, clientX, clientY);
  const sceneMode = engine._cc_engine_story_scene_mode();
  const battleMode = sceneMode === 3;
  if (battleMode && !scene.battleMap) {
    scene.ensureBattleResources().catch((error) => {
      context.canvas.dataset.battleResourceError = String(error);
    });
  }
  if (!battleMode) context.drawImage(scene.background, clientX, clientY + 40);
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
  const storyActorIds = new Set(actors.map((actor) => actor.unit));
  const battleActors = battleMode
    ? drawBattlefield(context, engine, scene, clientX, clientY, storyActorIds)
    : [];
  actors.sort((left, right) => left.x + left.y - (right.x + right.y));
  context.save();
  context.beginPath();
  context.rect(clientX, clientY + 40, 640, 400);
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
  const phase = Math.trunc(performance.now() / 250);
  for (const actor of battleActors) {
    const frameIndex = actor.frame >= 0
      ? actor.frame
      : battleIdleFrame(actor.direction, phase);
    const frame = actor.frames[frameIndex];
    if (!frame) continue;
    const mirrored = (actor.flags & 8) !== 0 && [4, 5, 8].includes(frameIndex);
    if (mirrored) {
      context.save();
      context.translate(clientX + actor.x + BATTLE_TILE, clientY + 40 + actor.y);
      context.scale(-1, 1);
      context.drawImage(frame, 0, 0);
      context.restore();
    } else {
      context.drawImage(frame, clientX + actor.x, clientY + 40 + actor.y);
    }
  }
  context.restore();
  drawBattleUnitInformationRow(context, engine, scene, clientX, clientY);
  drawBattleActionMenu(context, engine, scene, clientX, clientY);
  context.canvas.dataset.sceneMode = String(sceneMode);
  context.canvas.dataset.battleActors = String(battleActors.length);
  context.canvas.dataset.battleMapReady = scene.battleMap ? '1' : '0';
  context.canvas.dataset.battlePhase = String(engine._cc_engine_story_battle_phase());
  context.canvas.dataset.battleCameraX = String(engine._cc_engine_story_battle_camera_x());
  context.canvas.dataset.battleCameraY = String(engine._cc_engine_story_battle_camera_y());
  context.canvas.dataset.battleCameraRectangleActive = String(
    engine._cc_engine_story_battle_camera_rectangle_active(),
  );
  context.canvas.dataset.battleRangeFlashActive = String(
    engine._cc_engine_story_battle_range_flash_active(),
  );
  context.canvas.dataset.battleRangeFlashVisible = String(
    engine._cc_engine_story_battle_range_flash_visible(),
  );
  context.canvas.dataset.battleRangeFlashPhase = String(
    engine._cc_engine_story_battle_range_flash_phase(),
  );
  context.canvas.dataset.battleHoverX = String(engine._cc_engine_story_battle_hover_x());
  context.canvas.dataset.battleHoverY = String(engine._cc_engine_story_battle_hover_y());
  context.canvas.dataset.battleUnitInfo = String(
    engine._cc_engine_story_battle_unit_information_visible(),
  );
  context.canvas.dataset.battleUnitInfoSlot = String(
    engine._cc_engine_story_battle_unit_information_slot(),
  );
  context.canvas.dataset.battleActionMenu = String(
    engine._cc_engine_story_battle_action_menu_visible(),
  );
  context.canvas.dataset.battleActionHover = String(
    engine._cc_engine_story_battle_action_menu_hovered(),
  );
  context.canvas.dataset.battleActionMenuReady = scene.actionMenu ? '1' : '0';
  drawDialogue(context, engine, scene, clientX, clientY);
  drawChoice(context, engine, scene, clientX, clientY);
}
