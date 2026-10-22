# Native settings artwork composition

`0x45DAF5` is ported as `nativeRenderSettingsArt`.

On surface `7` it:

1. copies each character portrait (`0x38x0x40`) from its native character
   position into buffer `+0x4C + index*0xE00`;
2. copies each of the two `0x58x0x10` speed rows from `(left+2,top+4)`;
3. applies tint parameters `(0,0x70,0xF0,0x3D)` and blits the row back;
4. copies the `0x5A x 0x2A` background at `(300,244)`.

On surface `8` it copies fifteen `0x30x0x30` icons into
`+0x60 + index*0x900`, then restores surface `0`.

Bitmap decoding, tints and blits remain host sinks; portrait/icon positions,
counts, buffer strides, dimensions and surface order remain native.
