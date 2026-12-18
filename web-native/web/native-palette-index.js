import { nativePaletteRgb } from './native-indexed-blend.js';

const indexedCanvasMetadata = new WeakMap();
const encodedSourceCache = new WeakMap();

const INDEX_METHODS = new Set([
  'arc', 'arcTo', 'beginPath', 'bezierCurveTo', 'clearRect', 'clip',
  'closePath', 'ellipse', 'lineTo', 'moveTo', 'quadraticCurveTo', 'rect',
  'resetTransform', 'restore', 'rotate', 'save', 'scale', 'setLineDash',
  'setTransform', 'transform', 'translate',
]);
const COLOR_METHODS = new Set(['fill', 'stroke', 'fillText', 'strokeText']);
const VISIBLE_METHODS = new Set([
  'createImageData', 'getImageData', 'getLineDash', 'isPointInPath',
  'isPointInStroke', 'measureText',
]);

function colorKey(red, green, blue) {
  return (red << 16) | (green << 8) | blue;
}

function paletteIndexesByColor(palette) {
  const indexes = new Map();
  for (let index = 0; index < 256; index += 1) {
    const [red, green, blue] = nativePaletteRgb(palette, index);
    const key = colorKey(red, green, blue);
    let entries = indexes.get(key);
    if (!entries) {
      entries = [];
      indexes.set(key, entries);
    }
    entries.push(index);
  }
  return indexes;
}

function preferredPaletteIndex(entries) {
  if (!entries || entries.length === 0) return 0;
  // Fixed Windows palette entries are intentionally excluded from the native
  // 0x41E405/0x41E231 fade. Prefer them for unindexed system-drawn surfaces.
  return entries.find((index) => index < 10 || index > 245) ?? entries[0];
}

function parseCssColor(value) {
  if (typeof value !== 'string') return null;
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (hex) {
    return [
      Number.parseInt(hex[1], 16),
      Number.parseInt(hex[2], 16),
      Number.parseInt(hex[3], 16),
    ];
  }
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(value);
  if (!rgb) return null;
  return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
}

function makeEncodedSource(metadata) {
  const canvas = document.createElement('canvas');
  canvas.width = metadata.width;
  canvas.height = metadata.height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(metadata.width, metadata.height);
  for (let pixel = 0; pixel < metadata.indices.length; pixel += 1) {
    const offset = pixel * 4;
    image.data[offset] = metadata.indices[pixel];
    image.data[offset + 3] = metadata.alpha?.[pixel] ?? 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function sourceDimensions(source) {
  return {
    width: source.naturalWidth || source.videoWidth || source.width || 0,
    height: source.naturalHeight || source.videoHeight || source.height || 0,
  };
}

function inferSourceMetadata(source, palette, indexesByColor) {
  const { width, height } = sourceDimensions(source);
  if (width <= 0 || height <= 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.imageSmoothingEnabled = false;
  try {
    context.drawImage(source, 0, 0);
  } catch {
    return null;
  }
  const image = context.getImageData(0, 0, width, height);
  const indices = new Uint8Array(width * height);
  const alpha = new Uint8ClampedArray(width * height);
  for (let pixel = 0; pixel < indices.length; pixel += 1) {
    const offset = pixel * 4;
    alpha[pixel] = image.data[offset + 3];
    indices[pixel] = preferredPaletteIndex(indexesByColor.get(colorKey(
      image.data[offset], image.data[offset + 1], image.data[offset + 2],
    )));
  }
  return { width, height, indices, alpha };
}

function encodedSource(source, palette, indexesByColor, cacheInferred = true) {
  if (!source) return null;
  const attached = indexedCanvasMetadata.get(source);
  if (attached) {
    let entry = encodedSourceCache.get(source);
    if (!entry || entry.metadata !== attached) {
      entry = { metadata: attached, canvas: makeEncodedSource(attached) };
      encodedSourceCache.set(source, entry);
    }
    return entry.canvas;
  }

  let entry = encodedSourceCache.get(source);
  if (cacheInferred && entry && entry.palette === palette) return entry.canvas;
  const inferred = inferSourceMetadata(source, palette, indexesByColor);
  if (!inferred) return null;
  const encoded = makeEncodedSource(inferred);
  if (cacheInferred) encodedSourceCache.set(source, { palette, canvas: encoded });
  return encoded;
}

export function registerNativeIndexedCanvas(
  canvas, indices, width, height, alpha = null,
) {
  if (!canvas || indices.length < width * height || width <= 0 || height <= 0) return canvas;
  indexedCanvasMetadata.set(canvas, {
    width,
    height,
    indices: indices.slice(0, width * height),
    alpha: alpha ? alpha.slice(0, width * height) : null,
  });
  return canvas;
}

export function createNativePaletteIndexContext(visibleContext, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = visibleContext.canvas.width;
  canvas.height = visibleContext.canvas.height;
  const context = canvas.getContext('2d', {
    alpha: true,
    willReadFrequently: true,
  });
  context.imageSmoothingEnabled = false;
  const indexesByColor = paletteIndexesByColor(palette);
  let fillStyle = '#000000';
  let strokeStyle = '#000000';

  const indexForColor = (color) => {
    const rgb = parseCssColor(color);
    if (!rgb) return 0;
    return preferredPaletteIndex(indexesByColor.get(colorKey(...rgb)));
  };

  const proxy = new Proxy(context, {
    get(target, property) {
      if (property === 'canvas') return visibleContext.canvas;
      if (property === 'fillStyle') return fillStyle;
      if (property === 'strokeStyle') return strokeStyle;
      const value = target[property];
      if (typeof value !== 'function') return value;
      if (property === 'drawImage') {
        return (...args) => {
          const encoded = encodedSource(
            args[0], palette, indexesByColor,
            args[0] !== visibleContext.canvas,
          );
          if (encoded) target.drawImage(encoded, ...args.slice(1));
        };
      }
      if (property === 'fillRect') {
        return (...args) => {
          target.fillStyle = `rgb(${indexForColor(fillStyle)},0,0)`;
          target.fillRect(...args);
        };
      }
      if (COLOR_METHODS.has(property)) {
        return (...args) => {
          const color = property === 'stroke' || property === 'strokeText'
            ? strokeStyle
            : fillStyle;
          const style = `rgb(${indexForColor(color)},0,0)`;
          if (property === 'stroke' || property === 'strokeText') {
            target.strokeStyle = style;
          } else {
            target.fillStyle = style;
          }
          target[property](...args);
        };
      }
      if (VISIBLE_METHODS.has(property)) {
        return (...args) => visibleContext[property](...args);
      }
      if (INDEX_METHODS.has(property)) {
        return (...args) => target[property](...args);
      }
      return (...args) => target[property](...args);
    },
    set(target, property, value) {
      if (property === 'globalAlpha') return true;
      if (property === 'fillStyle') {
        fillStyle = value;
        return true;
      }
      if (property === 'strokeStyle') {
        strokeStyle = value;
        return true;
      }
      return Reflect.set(target, property, value, target);
    },
  });
  return { canvas, context: proxy, indices: () => context.getImageData(
    0, 0, canvas.width, canvas.height,
  ).data };
}

export function applyNativePaletteFade(
  visibleContext, indexPixels, clientX, clientY, width, height, brightness,
) {
  if (width <= 0 || height <= 0) return;
  const image = visibleContext.getImageData(clientX, clientY, width, height);
  const visibleWidth = visibleContext.canvas.width;
  const scale = Math.max(0, Math.min(100, brightness)) / 100;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const targetPixel = (clientY + y) * visibleWidth + clientX + x;
      const index = indexPixels[targetPixel * 4];
      if (index < 10 || index > 245) continue;
      const offset = (y * width + x) * 4;
      image.data[offset] = Math.trunc(image.data[offset] * scale);
      image.data[offset + 1] = Math.trunc(image.data[offset + 1] * scale);
      image.data[offset + 2] = Math.trunc(image.data[offset + 2] * scale);
    }
  }
  visibleContext.putImageData(image, clientX, clientY);
}
