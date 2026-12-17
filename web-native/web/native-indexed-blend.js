/**
 * Native 4-bit indexed palette helpers.
 *
 * The web scene stores palette bytes in the native B,R,G order expanded to
 * 8-bit canvas values (0x00, 0x10, ... 0xf0). The arithmetic below therefore
 * converts back to four-bit channels before applying formulas recovered from
 * the original executable.
 */

export function nativePaletteRgb(palette, index) {
  const offset = index * 3;
  return [
    (palette[offset + 1] ?? 0) & 0xf0,
    (palette[offset + 2] ?? 0) & 0xf0,
    (palette[offset] ?? 0) & 0xf0,
  ];
}

/**
 * Original 0x0042FD5A indexed source/destination blend.
 *
 * `sampleOpacity` is the ninth native argument. Removal presentation calls
 * the function without that argument, so it defaults to zero. Transparent
 * source pixels always preserve the destination index.
 */
export function blendNativeIndexedPixels({
  width,
  height,
  source,
  destination,
  output = new Uint8Array(width * height),
  palette,
  destinationPalette = palette,
  lookup,
  opacity,
  invert = false,
  sampleOpacity = 0,
}) {
  const length = width * height;
  if (source.length < length || destination.length < length || output.length < length) {
    throw new RangeError('Native indexed blend buffer is truncated');
  }
  const alpha = opacity & 0xff;
  const sample = sampleOpacity & 0xff;
  const channel = (index, component) => (palette[index * 3 + component] ?? 0) >>> 4;
  const destinationChannel = (index, component) =>
    (destinationPalette[index * 3 + component] ?? 0) >>> 4;
  const indexed = (index) => lookup[
    channel(index, 0) * 0x100 +
    channel(index, 1) * 0x10 +
    channel(index, 2)
  ] ?? 0;

  if (alpha === 0) {
    for (let pixel = 0; pixel < length; pixel += 1) {
      const sourceIndex = source[pixel];
      output[pixel] = sourceIndex === 0 ? destination[pixel] : indexed(sourceIndex);
    }
    return output;
  }
  if (sample === 0 && alpha === 0x10) {
    output.set(destination.subarray(0, length));
    return output;
  }

  for (let pixel = 0; pixel < length; pixel += 1) {
    const sourceIndex = source[pixel];
    if (sourceIndex === 0) {
      output[pixel] = destination[pixel];
      continue;
    }
    const sum = channel(sourceIndex, 0) +
      channel(sourceIndex, 1) +
      channel(sourceIndex, 2);
    const intensity = invert
      ? Math.trunc((0x2d - sum) / 3) + 1
      : Math.trunc(sum / 3);
    const weight = (alpha * Math.max(0, 0x100 - intensity * sample)) >>> 4;
    if (weight === 0) {
      output[pixel] = indexed(sourceIndex);
      continue;
    }
    const destinationIndex = destination[pixel];
    const sourceWeight = 0x100 - ((weight * (0x10 - sample)) >>> 4);
    const blend = (component) => Math.min(15, Math.trunc((
      destinationChannel(destinationIndex, component) * weight +
      channel(sourceIndex, component) * sourceWeight
    ) / 0x100));
    output[pixel] = lookup[
      blend(0) * 0x100 + blend(1) * 0x10 + blend(2)
    ] ?? 0;
  }
  return output;
}

/**
 * Original 0x004300C8 masked indexed source/destination blend.
 *
 * Palette bytes are in native B/R/G order and expanded to four-bit-range
 * values. Transparent source pixels and an empty source mask at zero opacity
 * preserve the destination index. A full mask selects the source palette
 * directly; all other mask values blend and quantize through the captured
 * native lookup table.
 */
export function blendNativeMaskedIndexedPixels({
  width,
  height,
  source,
  mask,
  destination,
  output = new Uint8Array(width * height),
  palette,
  destinationPalette = palette,
  lookup,
  opacity,
}) {
  const length = width * height;
  if (
    source.length < length || mask.length < length ||
    destination.length < length || output.length < length
  ) {
    throw new RangeError('Native masked indexed blend buffer is truncated');
  }
  const alpha = opacity & 0xff;
  const channel = (sourcePalette, index, component) =>
    (sourcePalette[index * 3 + component] ?? 0) & 0xff;
  for (let pixel = 0; pixel < length; pixel += 1) {
    const sourceIndex = source[pixel] & 0xff;
    const maskValue = mask[pixel] & 0xff;
    const destinationIndex = destination[pixel] & 0xff;
    if (sourceIndex === 0 || (maskValue === 0 && alpha === 0)) {
      output[pixel] = destinationIndex;
      continue;
    }
    const sourceRed = channel(palette, sourceIndex, 0);
    const sourceGreen = channel(palette, sourceIndex, 1);
    const sourceBlue = channel(palette, sourceIndex, 2);
    const intensity = Math.trunc((sourceRed + sourceGreen + sourceBlue) / 3);
    const weight = (
      (0x100 - maskValue) * (0x100 - ((intensity * alpha) >>> 8))
    ) >>> 0;
    if (maskValue === 0xff) {
      output[pixel] = lookup[
        sourceBlue + sourceGreen * 0x10 + sourceRed * 0x100
      ] ?? 0;
      continue;
    }
    const channels = [0, 0, 0];
    for (let component = 0; component < 3; component += 1) {
      const fallback = channel(destinationPalette, destinationIndex, component);
      const sourceChannel = channel(palette, sourceIndex, component);
      const sourceWeight = (
        0x100 - ((weight * (0x10 - alpha)) >>> 4)
      ) >>> 0;
      const blended = (
        (fallback * weight + sourceChannel * sourceWeight) >>> 8
      ) & 0xff;
      channels[component] = Math.min(0x0f, blended);
    }
    output[pixel] = lookup[
      channels[2] + channels[1] * 0x10 + channels[0] * 0x100
    ] ?? 0;
  }
  return output;
}
