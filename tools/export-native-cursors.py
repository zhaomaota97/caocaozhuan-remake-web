"""Export the original Ekd5 cursor groups as CUR/PNG files and JSON metadata."""
from __future__ import annotations

import ctypes
import json
import hashlib
import struct
import sys
from ctypes import wintypes
from pathlib import Path

import pefile
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_EXE = ROOT.parent / "sanguozhi" / "Ekd5.exe"
OUTPUT = ROOT / "public" / "assets" / "native-cursors"
DATA_MANIFEST = ROOT / "data" / "mappings" / "native-cursor-manifest.json"

CURSOR_MODE_RESOURCES = (
    0x7B, 0x7F, 0x79, 0x78, 0x7A, 0x75,
    0x76, 0x74, 0x73, 0x77, 0x7D, 0x7E,
)

SYSTEM_CURSOR_MODES = (
    (0x7F00, "arrow"),
    (0x7F01, "text"),
    (0x7F02, "wait"),
    (0x7F03, "crosshair"),
    (0x7F04, "up-arrow"),
    (0x7F82, "nwse-resize"),
    (0x7F83, "nesw-resize"),
    (0x7F84, "ew-resize"),
    (0x7F85, "ns-resize"),
    (0x7F86, "move"),
    (0x7F88, "not-allowed"),
    (0x7F8A, "progress"),
)


def resource_entry(pe: pefile.PE, kind: int, resource_id: int):
    directory = next(entry for entry in pe.DIRECTORY_ENTRY_RESOURCE.entries
                     if entry.id == kind).directory
    entry = next(entry for entry in directory.entries if entry.id == resource_id)
    return entry.directory.entries[0].data.struct


def resource_data(pe: pefile.PE, kind: int, resource_id: int) -> bytes:
    data = resource_entry(pe, kind, resource_id)
    return pe.get_data(data.OffsetToData, data.Size)


class ICONINFO(ctypes.Structure):
    _fields_ = [
        ("fIcon", wintypes.BOOL),
        ("xHotspot", wintypes.DWORD),
        ("yHotspot", wintypes.DWORD),
        ("hbmMask", wintypes.HBITMAP),
        ("hbmColor", wintypes.HBITMAP),
    ]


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


class BITMAPINFO(ctypes.Structure):
    _fields_ = [
        ("bmiHeader", BITMAPINFOHEADER),
        ("bmiColors", wintypes.DWORD * 3),
    ]


class NativeCursorApi:
    def __init__(self, executable: Path):
        self.kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
        self.user32 = ctypes.WinDLL("user32", use_last_error=True)
        self.gdi32 = ctypes.WinDLL("gdi32", use_last_error=True)
        self.kernel32.LoadLibraryExW.argtypes = [
            wintypes.LPCWSTR, wintypes.HANDLE, wintypes.DWORD,
        ]
        self.kernel32.LoadLibraryExW.restype = wintypes.HMODULE
        self.kernel32.FreeLibrary.argtypes = [wintypes.HMODULE]
        self.kernel32.FreeLibrary.restype = wintypes.BOOL
        self.user32.LoadCursorW.argtypes = [
            wintypes.HINSTANCE, ctypes.c_void_p,
        ]
        self.user32.LoadCursorW.restype = wintypes.HANDLE
        self.user32.GetIconInfo.argtypes = [
            wintypes.HANDLE, ctypes.POINTER(ICONINFO),
        ]
        self.user32.GetIconInfo.restype = wintypes.BOOL
        self.gdi32.CreateCompatibleDC.argtypes = [wintypes.HDC]
        self.gdi32.CreateCompatibleDC.restype = wintypes.HDC
        self.gdi32.GetDIBits.argtypes = [
            wintypes.HDC, wintypes.HBITMAP, wintypes.UINT, wintypes.UINT,
            ctypes.c_void_p, ctypes.POINTER(BITMAPINFO), wintypes.UINT,
        ]
        self.gdi32.GetDIBits.restype = ctypes.c_int
        self.gdi32.DeleteDC.argtypes = [wintypes.HDC]
        self.gdi32.DeleteObject.argtypes = [wintypes.HANDLE]
        self.module = self.kernel32.LoadLibraryExW(
            str(executable), None, 0x00000002
        )
        if not self.module:
            raise ctypes.WinError(ctypes.get_last_error())

    def close(self) -> None:
        self.kernel32.FreeLibrary(self.module)

    def cursor_masks(self, resource_id: int) -> tuple[ICONINFO, bytes, int, int]:
        cursor = self.user32.LoadCursorW(
            self.module, ctypes.c_void_p(resource_id)
        )
        if not cursor:
            raise ctypes.WinError(ctypes.get_last_error())
        info = ICONINFO()
        if not self.user32.GetIconInfo(cursor, ctypes.byref(info)):
            raise ctypes.WinError(ctypes.get_last_error())
        if info.fIcon or not info.hbmMask:
            raise ValueError(
                f"Resource {resource_id:#x} is not a cursor"
            )
        dc = self.gdi32.CreateCompatibleDC(None)
        if not dc:
            raise ctypes.WinError(ctypes.get_last_error())
        width, height = 32, 64
        stride = ((width + 31) // 32) * 4
        pixels = (ctypes.c_ubyte * (stride * height))()
        bitmap_info = BITMAPINFO()
        bitmap_info.bmiHeader.biSize = ctypes.sizeof(BITMAPINFOHEADER)
        bitmap_info.bmiHeader.biWidth = width
        bitmap_info.bmiHeader.biHeight = -height
        bitmap_info.bmiHeader.biPlanes = 1
        bitmap_info.bmiHeader.biBitCount = 1
        bitmap_info.bmiHeader.biCompression = 0
        copied = self.gdi32.GetDIBits(
            dc, info.hbmMask, 0, height, pixels,
            ctypes.byref(bitmap_info), 0,
        )
        self.gdi32.DeleteDC(dc)
        if copied != height:
            raise ctypes.WinError(ctypes.get_last_error())
        return info, bytes(pixels), width, stride


def mask_pixel(
    buffer: bytes, width: int, stride: int, x: int, y: int
) -> int:
    return (buffer[y * stride + x // 8] >> (7 - x % 8)) & 1


def export_group(
    pe: pefile.PE, api: NativeCursorApi, group_id: int
) -> dict:
    group = resource_data(pe, 12, group_id)  # RT_GROUP_CURSOR
    if len(group) < 4:
        raise ValueError(f"Cursor group {group_id:#x} is truncated")
    # This executable stores two nonstandard prefix bytes in every cursor
    # group. The member id is still stored in the final directory word and
    # agrees with resources 1..12. The actual bitmap is read through Win32 so
    # dimensions and hotspot come from the loaded cursor, not this malformed
    # directory header.
    member_id = struct.unpack_from("<H", group, len(group) - 2)[0]
    payload = resource_data(pe, 1, member_id)  # RT_CURSOR
    dib_offset = 4 if len(payload) >= 44 else 0
    dib_bit_count = struct.unpack_from("<H", payload, dib_offset + 14)[0]
    info, mask, width, stride = api.cursor_masks(group_id)
    height = width
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    output = image.load()
    inverted_pixels = 0
    for y in range(height):
        for x in range(width):
            and_mask = mask_pixel(mask, width, stride, x, y)
            xor_mask = mask_pixel(mask, width, stride, x, y + height)
            if and_mask and xor_mask:
                # The Win32 monochrome cursor XORs the screen for this class.
                # A static browser cursor image cannot express that operation;
                # render the visible white XOR result and record the boundary.
                color = (255, 255, 255, 255)
                inverted_pixels += 1
            elif and_mask:
                color = (0, 0, 0, 0)
            elif xor_mask:
                color = (255, 255, 255, 255)
            else:
                color = (0, 0, 0, 255)
            output[x, y] = color
    png_path = OUTPUT / f"cursor-{group_id:04x}.png"
    image.save(png_path)
    return {
        "resourceId": group_id,
        "resourceHex": f"0x{group_id:04x}",
        "mode": CURSOR_MODE_RESOURCES.index(group_id),
        "png": png_path.relative_to(ROOT).as_posix(),
        "width": image.width,
        "height": image.height,
        "hotspot": [info.xHotspot, info.yHotspot],
        "monochrome": dib_bit_count == 1,
        "xorInvertedPixels": inverted_pixels,
        "resourceBytes": len(payload),
        "groupResourceHex": group.hex(),
    }


def main() -> None:
    executable = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_EXE
    OUTPUT.mkdir(parents=True, exist_ok=True)
    pe = pefile.PE(str(executable))
    api = NativeCursorApi(executable)
    groups = next(
        entry for entry in pe.DIRECTORY_ENTRY_RESOURCE.entries
        if entry.id == 12
    ).directory.entries
    cursors = [export_group(pe, api, entry.id) for entry in groups]
    api.close()
    modes = [
        {
            "mode": index,
            "resourceId": resource,
            "resourceHex": f"0x{resource:04x}",
            "asset": f"cursor-{resource:04x}.png",
            "source": "application",
        }
        for index, resource in enumerate(CURSOR_MODE_RESOURCES)
    ]
    modes.extend({
        "mode": len(CURSOR_MODE_RESOURCES) + index,
        "resourceId": resource,
        "resourceHex": f"0x{resource:04x}",
        "systemCursor": cursor_class,
        "source": "system",
    } for index, (resource, cursor_class) in enumerate(SYSTEM_CURSOR_MODES))
    manifest = {
        "source": executable.name,
        "sourceSha256": hashlib.sha256(executable.read_bytes()).hexdigest(),
        "modeCount": 0x18,
        "fallbackMode": 0x0C,
        "modes": modes,
        "cursors": cursors,
    }
    encoded_manifest = json.dumps(manifest, indent=2) + "\n"
    DATA_MANIFEST.write_text(encoded_manifest, encoding="utf-8")
    (OUTPUT / "manifest.json").write_text(encoded_manifest, encoding="utf-8")
    pe.close()
    print(f"Exported {len(cursors)} cursor groups to {OUTPUT}")


if __name__ == "__main__":
    main()
