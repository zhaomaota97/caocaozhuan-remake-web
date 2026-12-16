const ASSET_ROOT = "assets/native-scene/";

const ACTOR_RESOURCES = new Map([
  [0, [0, 1]],
  [157, [314, 315]],
  [181, [338, 339]],
  [182, [340, 341]],
]);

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
  const single = new Map(data.singleCodes.map((code, index) => [code, index]));
  const double = new Map(data.doubleCodes.map((code, index) => [code, index]));
  return {
    single,
    double,
    singleBytes: hexBytes(data.singleMasksHex),
    doubleBytes: hexBytes(data.doubleMasksHex),
    maskHeight: data.maskHeight,
    cache: new Map(),
  };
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

function portraitCanvas(face, palette) {
  return indexedCanvas(base64Bytes(face.pixelsBase64), 64, 80, palette, 0);
}

export async function loadNativeScene() {
  const names = [
    "Mmap_0070.bin", "Pmpalet_0070.bin", "Mark.e5", "portraits.json",
    "dialog-glyphs.json", "name-glyphs.json", "Pmapobj_0000.bin",
    "Pmapobj_0001.bin", "Pmapobj_0314.bin", "Pmapobj_0315.bin",
    "Pmapobj_0338.bin", "Pmapobj_0339.bin", "Pmapobj_0340.bin", "Pmapobj_0341.bin",
  ];
  const loaded = await Promise.all(names.map(async (name) => {
    const bytes = await loadBytes(name);
    return name.endsWith(".json") ? JSON.parse(new TextDecoder().decode(bytes)) : bytes;
  }));
  const [mmap, palette, mark, portraits, dialogGlyphs, nameGlyphs] = loaded;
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
  return {
    palette,
    background: tileMajorCanvas(mmap, 640, 400, palette),
    panelTile: indexedTile(mark, 0x18dc0, 48, 48, palette, 0),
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
  };
}

function drawPanel(context, scene, x, y) {
  context.save();
  context.beginPath();
  context.rect(x, y, 432, 96);
  context.clip();
  for (let tileY = 0; tileY < 96; tileY += 48) {
    for (let tileX = 0; tileX < 432; tileX += 48) {
      context.drawImage(scene.panelTile, x + tileX, y + tileY);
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

export function drawNativeScene(context, engine, scene, clientX, clientY) {
  if (!engine._cc_engine_story_scene_ready()) return;
  context.drawImage(scene.background, clientX, clientY);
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
  actors.sort((left, right) => left.x + left.y - (right.x + right.y));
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
  drawDialogue(context, engine, scene, clientX, clientY);
}
