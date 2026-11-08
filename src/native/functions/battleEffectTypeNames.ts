// Captured from Ekd5.exe SHA-256
// 199b1b67cf966ead46c49b430b9aab84bdc7d4f0e8dfa8e0ebeec5da280b01e0.
// GBK strings are retained as bytes so the native text renderer receives the
// same input without a host codepage conversion.
const EFFECT_TYPE_NAMES=Object.freeze([
  'b9a5bbf728bbf029','b9a5bbf728cbae29','b9a5bbf728b5d829',
  'b9a5bbf728b7e729','b9a5bbf7','cefccad54850','cefccad54d50',
  'c4dcc1a6cfc2bdb5','b7c0d3f9cfc2bdb5','c3f4bdddcfc2bdb5',
  'cabfc6f8cfc2bdb5','c4dcc1a6c9cfc9fd','b7c0d3f9c9cfc9fd',
  'c3f4bdddc9cfc9fd','cabfc6f8c9cfc9fd','bbecc2d2','d6d0b6be',
  'c2e9b1d4','bdfbd6e4','bbd6b8b44850','bbd6b8b44d50',
  'bbd6b8b4d7b4ccac','d4d9b4ced0d0b6af','c6f8baf2b1e4bbaf'
] as const);

const WEATHER_TYPE_NAMES=Object.freeze({
  0x3f:'bbd6b8b44850',
  0x40:'bbd6b8b44d50',
  0x41:'d6cec1c6bbecc2d2',
  0x42:'d6cec1c6d6d0b6be',
  0x43:'d6cec1c6c2e9b1d4',
  0x44:'d6cec1c6bdfbd6e4',
  0x45:'bbd6b8b4d7b4ccac',
  0x46:'cee4c1a6c9cfc9fd',
  0x47:'d6c7c1a6c9cfc9fd',
  0x48:'cdb3c2cac1a6c9cfc9fd',
  0x49:'c3f4bdddc9cfc9fd',
  0x4a:'d4cbc6f8c9cfc9fd',
  0x4b:'b5c8bcb6c9cfc9fd',
  0x4c:'b1f8d6d6c9cfc9fd'
} as const);

function decodeHex(value:string):Uint8Array{
  return Uint8Array.from(value.match(/../g)??[],byte=>Number.parseInt(byte,16));
}

/** Pointer table 0x0048BD40 indexed by effect definition byte +0x0F. */
export function nativeBattleEffectTypeName(type:number):Uint8Array{
  const value=EFFECT_TYPE_NAMES[type&0xff];
  if(value===undefined){
    throw new RangeError(`Native effect type name ${type&0xff} is missing`);
  }
  return decodeHex(value);
}

/** Name pointers at 0x0048BC00 + type*4 + 8 for weather types 0x3F..0x4C. */
export function nativeBattleWeatherTypeName(type:number):Uint8Array{
  const value=WEATHER_TYPE_NAMES[(type&0xff) as keyof typeof WEATHER_TYPE_NAMES];
  if(value===undefined){
    throw new RangeError(`Native weather type name ${type&0xff} is missing`);
  }
  return decodeHex(value);
}
