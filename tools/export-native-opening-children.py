"""Export the four RT_BITMAP children used by the opening animation.

`0x419D22` creates four resource-297 dialogs. Their button procedures load
RT_BITMAP resources 0x155..0x158 through `0x4196CC` and paint the resulting
48x48 DIBs with `0x41973C`. The bitmap format is an 8-bit DIB using the
desktop system palette, so the export must consume GDI's resolved colors
rather than infer a game palette.
"""

from __future__ import annotations

import ctypes as c
import hashlib
import json
from ctypes import wintypes as w
from pathlib import Path

import pefile
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
EXE = ROOT.parent / "sanguozhi" / "Ekd5.exe"
OUTPUT = ROOT / "public" / "assets" / "native-opening"
MANIFEST = ROOT / "data" / "mappings" / "native-opening-children.json"
RESOURCE_IDS = (0x155, 0x156, 0x157, 0x158)

gdi32 = c.WinDLL("gdi32", use_last_error=True)
user32 = c.WinDLL("user32", use_last_error=True)
kernel32 = c.WinDLL("kernel32", use_last_error=True)
kernel32.LoadLibraryExW.argtypes = [w.LPCWSTR, w.HANDLE, w.DWORD]
kernel32.LoadLibraryExW.restype = w.HMODULE
kernel32.FreeLibrary.argtypes = [w.HMODULE]
user32.LoadBitmapW.argtypes = [w.HINSTANCE, c.c_void_p]
user32.LoadBitmapW.restype = w.HBITMAP
gdi32.GetObjectW.argtypes = [w.HANDLE, c.c_int, c.c_void_p]
gdi32.GetObjectW.restype = c.c_int
gdi32.DeleteObject.argtypes = [w.HGDIOBJ]
gdi32.DeleteObject.restype = w.BOOL


class BITMAPINFOHEADER(c.Structure):
    _fields_ = [
        ("biSize", w.DWORD), ("biWidth", w.LONG), ("biHeight", w.LONG),
        ("biPlanes", w.WORD), ("biBitCount", w.WORD),
        ("biCompression", w.DWORD), ("biSizeImage", w.DWORD),
        ("biXPelsPerMeter", w.LONG), ("biYPelsPerMeter", w.LONG),
        ("biClrUsed", w.DWORD), ("biClrImportant", w.DWORD),
    ]


gdi32.GetDIBits.argtypes = [
    w.HDC, w.HBITMAP, w.UINT, w.UINT, c.c_void_p,
    c.POINTER(BITMAPINFOHEADER), w.UINT,
]
gdi32.GetDIBits.restype = c.c_int


def resource_bytes(pe: pefile.PE, resource_type: int, resource_id: int) -> bytes:
    root = next(
        entry for entry in pe.DIRECTORY_ENTRY_RESOURCE.entries
        if entry.id == resource_type
    )
    entry = next(row for row in root.directory.entries
                 if row.id == resource_id)
    data = entry.directory.entries[0].data.struct
    return pe.get_data(data.OffsetToData, data.Size)


def export_bitmap(bitmap: int, source: bytes) -> tuple[Image.Image, int]:
    info = BITMAPINFOHEADER()
    info.biSize = c.sizeof(BITMAPINFOHEADER)
    gdi32.GetObjectW(bitmap, c.sizeof(info), c.byref(info))
    width, height = info.biWidth, info.biHeight
    if width != 48 or height != 48:
        raise ValueError(f"expected 48x48 bitmap, got {width}x{height}")
    target = BITMAPINFOHEADER()
    target.biSize = c.sizeof(BITMAPINFOHEADER)
    target.biWidth = width
    target.biHeight = -height
    target.biPlanes = 1
    target.biBitCount = 32
    target.biCompression = 0
    pixels = (c.c_ubyte * (width * height * 4))()
    screen = user32.GetDC(None)
    copied = gdi32.GetDIBits(
        screen, bitmap, 0, height, pixels, c.byref(target), 0
    )
    user32.ReleaseDC(None, screen)
    if copied != height:
        raise c.WinError(c.get_last_error())
    image = Image.frombuffer(
        "RGBA", (width, height), pixels, "raw", "BGRA", 0, 1
    ).copy()
    palette_entries = info.biClrUsed or 256
    db_offset = info.biSize + palette_entries * 4
    indices = source[db_offset:db_offset + width * height]
    if len(indices) != width * height:
        raise ValueError("8-bit bitmap payload is truncated")
    alpha = image.getchannel("A")
    alpha.putdata([0 if value == 0 else 255 for value in indices])
    image.putalpha(alpha)
    return image, info.biClrUsed


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    pe = pefile.PE(str(EXE))
    module = kernel32.LoadLibraryExW(str(EXE), None, 0x00000002)
    if not module:
        raise c.WinError(c.get_last_error())
    rows = []
    try:
        for resource_id in RESOURCE_IDS:
            source = resource_bytes(pe, 2, resource_id)
            bitmap = user32.LoadBitmapW(module, resource_id)
            if not bitmap:
                raise c.WinError(c.get_last_error())
            try:
                image, colors = export_bitmap(bitmap, source)
            finally:
                gdi32.DeleteObject(bitmap)
            path = OUTPUT / f"opening-child-{resource_id:04x}.png"
            image.save(path)
            rows.append({
                "resourceId": resource_id,
                "resourceHex": f"0x{resource_id:04x}",
                "width": image.width,
                "height": image.height,
                "paletteEntries": colors,
                "asset": "/" + path.relative_to(ROOT / "public").as_posix(),
                "sourceSize": len(source),
                "sourceSha256": hashlib.sha256(source).hexdigest(),
            })
    finally:
        kernel32.FreeLibrary(module)
        pe.close()
    MANIFEST.write_text(
        json.dumps({
            "source": EXE.name,
            "nativeEntrypoints": ["0x419D22", "0x4196CC", "0x41973C"],
            "dialogResource": 297,
            "windowSize": [50, 50],
            "childControl": 0x56B,
            "windowOrder": [
                {
                    "index": 0,
                    "resourceId": 0x156,
                    "procedure": "0x4195AF",
                    "offsetX": -0x32,
                },
                {
                    "index": 1,
                    "resourceId": 0x157,
                    "procedure": "0x4199CB",
                    "offsetX": -100,
                },
                {
                    "index": 2,
                    "resourceId": 0x158,
                    "procedure": "0x419AE8",
                    "offsetX": -0x96,
                },
                {
                    "index": 3,
                    "resourceId": 0x155,
                    "procedure": "0x419C05",
                    "offsetX": -200,
                },
            ],
            "children": rows,
        }, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(rows)} native opening child bitmaps")


if __name__ == "__main__":
    main()
