function readU32(bytes, offset) {
  if (offset < 0 || offset + 4 > bytes.length) throw new RangeError('E5 header is truncated');
  return (
    bytes[offset] * 0x1000000 +
    bytes[offset + 1] * 0x10000 +
    bytes[offset + 2] * 0x100 +
    bytes[offset + 3]
  ) >>> 0;
}

function readBits(state, count) {
  let value = 0;
  while (count !== 0) {
    if (state.bitsLeft === 0) {
      if (state.cursor >= state.source.length) return -1;
      state.byte = state.source[state.cursor++];
      state.bitsLeft = 8;
    }
    state.bitsLeft -= 1;
    value = (state.byte & 0x80) !== 0 ? value * 2 + 1 : value * 2;
    state.byte = (state.byte << 1) & 0xff;
    count -= 1;
  }
  return value;
}

function readInteger(state) {
  let prefix = 0;
  let width = 0;
  do {
    const bit = readBits(state, 1);
    if (bit === -1) return -1;
    prefix = prefix * 2 + bit;
    width += 1;
  } while ((prefix & 1) !== 0);
  const suffix = readBits(state, width);
  return suffix === -1 ? -1 : prefix + suffix;
}

function decompress(source, dictionary, outputSize) {
  const state = { source, cursor: 0, byte: 0, bitsLeft: 0 };
  const output = new Uint8Array(outputSize);
  let length = 0;
  while (length !== outputSize) {
    const token = readInteger(state);
    if (token < 0) throw new RangeError('E5 compressed stream ended');
    if (token < 0x100) {
      output[length++] = dictionary[token];
      continue;
    }
    const distance = token - 0x100;
    const lengthCode = readInteger(state);
    if (lengthCode < 0) throw new RangeError('E5 length stream ended');
    const runLength = lengthCode + 3;
    if (distance <= 0 || distance > length || length + runLength > outputSize) {
      throw new RangeError(`Invalid E5 back-reference ${distance}:${runLength}`);
    }
    for (let index = 0; index < runLength; index += 1) {
      output[length] = output[length - distance];
      length += 1;
    }
  }
  return output;
}

export function openE5Container(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 0x110) {
    throw new RangeError('E5 container is truncated');
  }
  let firstOffset = bytes.length;
  for (let offset = 0x110; offset + 8 <= firstOffset; offset += 12) {
    const resourceOffset = readU32(bytes, offset + 8);
    if (resourceOffset >= 0x110 && resourceOffset < firstOffset) firstOffset = resourceOffset;
  }
  const count = Math.max(0, Math.floor((firstOffset - 0x110) / 12));
  return { bytes, dictionary: bytes.slice(0x10, 0x110), count, cache: new Map() };
}

export function readE5Resource(container, index) {
  if (!Number.isInteger(index) || index < 0 || index >= container.count) {
    throw new RangeError(`E5 resource ${index} is out of range`);
  }
  if (container.cache.has(index)) return container.cache.get(index);
  const header = 0x110 + index * 12;
  const compressed = readU32(container.bytes, header);
  const outputSize = readU32(container.bytes, header + 4);
  const offset = readU32(container.bytes, header + 8);
  let output;
  if (compressed === outputSize) {
    if (offset + compressed > container.bytes.length) {
      throw new RangeError(`E5 resource ${index} is truncated`);
    }
    output = container.bytes.slice(offset, offset + compressed);
  } else {
    if (offset >= container.bytes.length) {
      throw new RangeError(`E5 resource ${index} offset is outside the container`);
    }
    output = decompress(container.bytes.subarray(offset), container.dictionary, outputSize);
  }
  container.cache.set(index, output);
  return output;
}
