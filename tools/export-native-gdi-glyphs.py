"""Export native CP936 masks produced by the original Ekd5 GDI path.

Ekd5.exe creates a 16-pixel-high, 8-pixel-wide GB2312 SimSun font at
0x47CB16. Functions 0x47E79B and 0x47E6B9 draw a glyph into a 32x16
one-bit DIB, read it back with GetDIBits, and copy the native glyph rows.
This tool replays those Windows GDI operations and records the resulting
byte masks used by the browser host.
"""

from __future__ import annotations

import argparse
import ctypes
import hashlib
import json
from ctypes import wintypes
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data/mappings/native-gdi-glyphs.json"

BLACKNESS = 0x00000042
TRANSPARENT = 1
WHITE = 0x00FFFFFF
CP936 = 936
MB_ERR_INVALID_CHARS = 0x00000008


class BITMAPINFOHEADER(ctypes.Structure):
    _fields_ = [
        ("biSize", wintypes.DWORD),
        ("biWidth", wintypes.LONG),
        ("biHeight", wintypes.LONG),
        ("biPlanes", wintypes.WORD),
        ("biBitCount", wintypes.WORD),
        ("biCompression", wintypes.DWORD),
        ("biSizeImage", wintypes.DWORD),
        ("biXPelsPerMeter", wintypes.LONG),
        ("biYPelsPerMeter", wintypes.LONG),
        ("biClrUsed", wintypes.DWORD),
        ("biClrImportant", wintypes.DWORD),
    ]


class RGBQUAD(ctypes.Structure):
    _fields_ = [
        ("rgbBlue", wintypes.BYTE),
        ("rgbGreen", wintypes.BYTE),
        ("rgbRed", wintypes.BYTE),
        ("rgbReserved", wintypes.BYTE),
    ]


class BITMAPINFO(ctypes.Structure):
    _fields_ = [
        ("bmiHeader", BITMAPINFOHEADER),
        ("bmiColors", RGBQUAD * 2),
    ]


def bind_win32() -> tuple[ctypes.WinDLL, ctypes.WinDLL, ctypes.WinDLL]:
    if not hasattr(ctypes, "windll"):
        raise RuntimeError("Native GDI glyph export requires Windows")
    user32 = ctypes.windll.user32
    gdi32 = ctypes.windll.gdi32
    kernel32 = ctypes.windll.kernel32

    user32.GetDC.argtypes = [wintypes.HWND]
    user32.GetDC.restype = wintypes.HDC
    user32.ReleaseDC.argtypes = [wintypes.HWND, wintypes.HDC]
    user32.ReleaseDC.restype = ctypes.c_int

    gdi32.CreateCompatibleDC.argtypes = [wintypes.HDC]
    gdi32.CreateCompatibleDC.restype = wintypes.HDC
    gdi32.CreateDIBSection.argtypes = [
        wintypes.HDC,
        ctypes.POINTER(BITMAPINFO),
        wintypes.UINT,
        ctypes.POINTER(ctypes.c_void_p),
        wintypes.HANDLE,
        wintypes.DWORD,
    ]
    gdi32.CreateDIBSection.restype = wintypes.HBITMAP
    gdi32.CreateFontA.argtypes = [
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.LPCSTR,
    ]
    gdi32.CreateFontA.restype = wintypes.HFONT
    gdi32.SelectObject.argtypes = [wintypes.HDC, wintypes.HGDIOBJ]
    gdi32.SelectObject.restype = wintypes.HGDIOBJ
    gdi32.DeleteObject.argtypes = [wintypes.HGDIOBJ]
    gdi32.DeleteObject.restype = wintypes.BOOL
    gdi32.DeleteDC.argtypes = [wintypes.HDC]
    gdi32.DeleteDC.restype = wintypes.BOOL
    gdi32.PatBlt.argtypes = [
        wintypes.HDC,
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
        wintypes.DWORD,
    ]
    gdi32.PatBlt.restype = wintypes.BOOL
    gdi32.SetBkMode.argtypes = [wintypes.HDC, ctypes.c_int]
    gdi32.SetBkMode.restype = ctypes.c_int
    gdi32.SetTextColor.argtypes = [wintypes.HDC, wintypes.COLORREF]
    gdi32.SetTextColor.restype = wintypes.COLORREF
    gdi32.TextOutA.argtypes = [
        wintypes.HDC,
        ctypes.c_int,
        ctypes.c_int,
        wintypes.LPCSTR,
        ctypes.c_int,
    ]
    gdi32.TextOutA.restype = wintypes.BOOL
    gdi32.GetDIBits.argtypes = [
        wintypes.HDC,
        wintypes.HBITMAP,
        wintypes.UINT,
        wintypes.UINT,
        ctypes.c_void_p,
        ctypes.POINTER(BITMAPINFO),
        wintypes.UINT,
    ]
    gdi32.GetDIBits.restype = ctypes.c_int
    gdi32.GetTextMetricsA.argtypes = [wintypes.HDC, ctypes.c_void_p]
    gdi32.GetTextMetricsA.restype = wintypes.BOOL
    kernel32.MultiByteToWideChar.argtypes = [
        wintypes.UINT,
        wintypes.DWORD,
        wintypes.LPCSTR,
        ctypes.c_int,
        wintypes.LPWSTR,
        ctypes.c_int,
    ]
    kernel32.MultiByteToWideChar.restype = ctypes.c_int
    return user32, gdi32, kernel32


def decode_cp936(kernel32: ctypes.WinDLL, raw: bytes) -> str | None:
    count = kernel32.MultiByteToWideChar(
        CP936,
        MB_ERR_INVALID_CHARS,
        raw,
        len(raw),
        None,
        0,
    )
    if count <= 0:
        return None
    output = ctypes.create_unicode_buffer(count)
    if kernel32.MultiByteToWideChar(
        CP936,
        MB_ERR_INVALID_CHARS,
        raw,
        len(raw),
        output,
        count,
    ) != count:
        return None
    return output.value


def native_rows(
    raw: bytes, double_byte: bool, vertical_offset: int,
    dib_width: int = 0x20, dib_height: int = 0x10,
    glyph_width: int = 0, glyph_height: int = 0,
) -> bytes:
    cell_width = glyph_width or (0x10 if double_byte else 8)
    row_bytes = (cell_width + 7) // 8
    source_row_bytes = ((dib_width + 31) // 32) * 4
    output_height = vertical_offset + glyph_height if glyph_height else dib_height
    output = bytearray(row_bytes * output_height)
    count = glyph_height or dib_height - vertical_offset
    if count <= 0 or count > dib_height:
        return bytes(output)
    for index in range(count):
        source = (dib_height - 1 - index) * source_row_bytes
        destination = (vertical_offset + index) * row_bytes
        output[destination : destination + row_bytes] = raw[
            source : source + row_bytes
        ]
    return bytes(output)


class NativeGlyphRaster:
    def __init__(
        self, height: int = -0x10, width: int = 8,
        charset: int = 0x86, face: str = '\u5b8b\u4f53',
        weight: int = 0, dib_width: int = 0x20, dib_height: int = 0x10,
        preserve_glyph_height: bool = False,
    ) -> None:
        self.user32, self.gdi32, self.kernel32 = bind_win32()
        self.screen_dc = self.user32.GetDC(None)
        if not self.screen_dc:
            raise ctypes.WinError()
        self.dc = self.gdi32.CreateCompatibleDC(self.screen_dc)
        if not self.dc:
            raise ctypes.WinError()
        self.info = BITMAPINFO()
        self.info.bmiHeader.biSize = ctypes.sizeof(BITMAPINFOHEADER)
        self.dib_width = dib_width
        self.dib_height = dib_height
        self.font_width = width
        self.info.bmiHeader.biWidth = dib_width
        self.info.bmiHeader.biHeight = dib_height
        self.info.bmiHeader.biPlanes = 1
        self.info.bmiHeader.biBitCount = 1
        self.info.bmiColors[0] = RGBQUAD(0, 0, 0, 0)
        self.info.bmiColors[1] = RGBQUAD(0xFF, 0xFF, 0xFF, 0)
        self.bits = ctypes.c_void_p()
        self.bitmap = self.gdi32.CreateDIBSection(
            self.dc,
            ctypes.byref(self.info),
            0,
            ctypes.byref(self.bits),
            None,
            0,
        )
        if not self.bitmap:
            raise ctypes.WinError()
        self.old_bitmap = self.gdi32.SelectObject(self.dc, self.bitmap)
        face_bytes = face.encode('gbk')
        self.font = self.gdi32.CreateFontA(
            height,
            width,
            0,
            0,
            weight,
            0,
            0,
            0,
            charset,
            0,
            0,
            0,
            0,
            face_bytes,
        )
        if not self.font:
            raise ctypes.WinError()
        self.old_font = self.gdi32.SelectObject(self.dc, self.font)
        self.gdi32.SetBkMode(self.dc, TRANSPARENT)
        self.gdi32.SetTextColor(self.dc, WHITE)
        metrics = (ctypes.c_ubyte * 60)()
        if not self.gdi32.GetTextMetricsA(self.dc, ctypes.byref(metrics)):
            raise ctypes.WinError()
        values = [
            int.from_bytes(bytes(metrics[index : index + 4]), "little", signed=True)
            for index in range(0, 60, 4)
        ]
        height, descent, external_leading = values[0], values[2], values[4]
        self.text_metrics = values
        self.vertical_offset = max(
            0,
            min(descent, external_leading) - height + dib_height,
        )
        self.glyph_height = (
            self.text_metrics[0] if preserve_glyph_height else 0
        )
        self.mask_height = (
            self.vertical_offset + self.glyph_height
            if preserve_glyph_height else dib_height
        )

    def mask(self, raw: bytes, double_byte: bool) -> bytes:
        cell_width = (
            abs(self.font_width) or self.text_metrics[5]
        ) * (2 if double_byte else 1)
        row_bytes = (cell_width + 7) // 8
        if raw == b" " or raw == b"\xa1\xa1":
            return bytes(row_bytes * self.mask_height)
        if not self.gdi32.PatBlt(
            self.dc, 0, 0, self.dib_width, self.dib_height, BLACKNESS
        ):
            raise ctypes.WinError()
        if not self.gdi32.TextOutA(self.dc, 0, 0, raw, len(raw)):
            raise ctypes.WinError()
        source_row_bytes = ((self.dib_width + 31) // 32) * 4
        dib = (ctypes.c_ubyte * (source_row_bytes * self.dib_height))()
        if self.gdi32.GetDIBits(
            self.dc,
            self.bitmap,
            0,
            self.dib_height,
            ctypes.byref(dib),
            ctypes.byref(self.info),
            0,
        ) != self.dib_height:
            raise ctypes.WinError()
        return native_rows(
            bytes(dib), double_byte, self.vertical_offset,
            self.dib_width, self.dib_height, cell_width, self.glyph_height,
        )

    def close(self) -> None:
        if self.old_font:
            self.gdi32.SelectObject(self.dc, self.old_font)
        if self.font:
            self.gdi32.DeleteObject(self.font)
        if self.old_bitmap:
            self.gdi32.SelectObject(self.dc, self.old_bitmap)
        if self.bitmap:
            self.gdi32.DeleteObject(self.bitmap)
        if self.dc:
            self.gdi32.DeleteDC(self.dc)
        if self.screen_dc:
            self.user32.ReleaseDC(None, self.screen_dc)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--exe",
        type=Path,
        default=ROOT.parent / "sanguozhi" / "analysis" / "runtime-game" / "Ekd5.exe",
    )
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument('--height',type=int,default=-0x10)
    parser.add_argument('--width',type=int,default=8)
    parser.add_argument('--charset',type=int,default=0x86)
    parser.add_argument('--face',default='\u5b8b\u4f53')
    parser.add_argument('--weight',type=int,default=0)
    parser.add_argument('--dib-width',type=int,default=0)
    parser.add_argument('--dib-height',type=int,default=0)
    parser.add_argument(
        '--preserve-glyph-height', action='store_true',
        help='copy all tmHeight visual rows instead of clipping at the DIB edge',
    )
    parser.add_argument(
        '--text',default='',
        help='export single-byte and CP936 glyphs used by this text',
    )
    parser.add_argument(
        '--source',default='Ekd5.exe:0x47E79B/0x47E6B9 GDI raster'
    )
    parser.add_argument('--font-address',default='0x0047CB16')
    parser.add_argument(
        '--only-tab-labels',action='store_true',
        help='export only CP936 double-byte glyphs used by nativeTabItems'
    )
    args = parser.parse_args()
    if not args.exe.exists():
        raise FileNotFoundError(args.exe)

    allowed_double: set[int] | None = None
    allowed_single: set[int] | None = None
    if args.only_tab_labels:
        templates=json.loads((ROOT/'data/mappings/native-ui-templates.json').read_text(
            encoding='utf-8'
        ))
        texts=set()
        for dialog in templates.get('dialogs',[]):
            for control in dialog.get('controls',[]):
                for item in control.get('nativeTabItems',[]):
                    text=item.get('text')
                    if isinstance(text,str):texts.add(text)
        allowed_double=set()
        for text in texts:
            raw=text.encode('gbk')
            index=0
            while index<len(raw):
                if raw[index]>=0x81 and index+1<len(raw):
                    allowed_double.add(raw[index]*0x100+raw[index+1])
                    index+=2
                else:
                    index+=1

    if args.text:
        allowed_single=set()
        allowed_double=set()
        for character in args.text:
            raw=character.encode('gbk')
            if len(raw)==1:
                allowed_single.add(raw[0])
            elif len(raw)==2:
                allowed_double.add(raw[0]*0x100+raw[1])

    dib_width=args.dib_width or max(0x20,abs(args.width)*2)
    dib_height=args.dib_height or max(0x10,abs(args.height))

    raster = NativeGlyphRaster(
        args.height,args.width,args.charset,args.face,args.weight,
        dib_width,dib_height,args.preserve_glyph_height,
    )
    single_masks = bytearray()
    single_codes: list[int] = []
    double_codes: list[int] = []
    double_masks = bytearray()
    unicode_codes: list[int] = []
    try:
        for code in range(0x100):
            if allowed_single is not None and code not in allowed_single:
                continue
            single_codes.append(code)
            single_masks.extend(raster.mask(bytes([code]), False))
        for lead in range(0x81, 0xFF):
            for trail in range(0x40, 0xFF):
                if trail == 0x7F:
                    continue
                raw = bytes((lead, trail))
                text = decode_cp936(raster.kernel32, raw)
                code = lead * 0x100 + trail
                if allowed_double is not None and code not in allowed_double:
                    continue
                double_codes.append(code)
                double_masks.extend(raster.mask(raw, True))
                if text is not None and len(text) == 1:
                    unicode_codes.extend((ord(text), code))
    finally:
        raster.close()

    executable_bytes = args.exe.read_bytes()
    result = {
        "source": "Ekd5.exe:0x47E79B/0x47E6B9 GDI raster",
        "executableSha256": hashlib.sha256(executable_bytes).hexdigest(),
        "fontAddress": "0x0047CB16",
        "face": "宋体",
        "height": -0x10,
        "width": 8,
        "charset": 0x86,
        "dib": {
            "width": dib_width,
            "height": dib_height,
            "planes": 1,
            "bitCount": 1,
            "backgroundRop": BLACKNESS,
            "backgroundMode": TRANSPARENT,
            "textColor": WHITE,
        },
        "textMetrics": raster.text_metrics,
        "verticalOffset": raster.vertical_offset,
        "maskHeight": raster.mask_height,
        "singleMasksHex": single_masks.hex(),
        "singleCodes": single_codes,
        "doubleCodes": double_codes,
        "doubleMasksHex": double_masks.hex(),
        "unicodeCodes": unicode_codes,
    }
    result.update({
        'source':args.source,
        'fontAddress':args.font_address,
        'face':args.face,
        'height':args.height,
        'width':args.width,
        'charset':args.charset,
        'weight':args.weight,
        'glyphCellWidth':abs(args.width),
    })
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(
        f"Exported {len(single_codes)} single-byte and "
        f"{len(double_codes)} CP936 glyphs to {args.output}"
    )


if __name__ == "__main__":
    main()
