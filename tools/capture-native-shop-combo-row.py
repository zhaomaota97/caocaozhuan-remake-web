"""Capture resource-327 ComboBox owner-draw rows on the native GUI thread."""
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
from collections import Counter
import csv
import json
from pathlib import Path
import subprocess
import time

import frida
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
EXE = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game" / "Ekd5.exe"
OUTPUT = (
    ROOT / "docs" / "reverse-engineering" /
    "native-live-ui-states-20261025" / "shop-combo-owner-draw"
)


def combo_glyph_codes() -> list[list[int]]:
    codes: set[int] = set()
    with (ROOT / 'data/mappings/characters.csv').open(
        encoding='utf-8-sig', newline=''
    ) as source:
        for row in csv.DictReader(source):
            raw = bytes.fromhex(row['name_raw'])
            for index in range(0, len(raw) - 1, 2):
                pair = raw[index:index + 2]
                codes.add((pair[0] << 8) | pair[1])
    classes = json.loads(
        (ROOT / 'data/mappings/native-class-names.json').read_text(
            encoding='utf-8'
        )
    )['rows']
    for row in classes:
        raw = bytes.fromhex(row['rawHex'])
        for index in range(0, len(raw) - 1, 2):
            pair = raw[index:index + 2]
            codes.add((pair[0] << 8) | pair[1])
    return [[code, 2] for code in sorted(codes)]


SCRIPT = r"""
const b = Process.mainModule.base;
const user32 = Process.getModuleByName('user32.dll');
const gdi32 = Process.getModuleByName('gdi32.dll');
const kernel32 = Process.getModuleByName('kernel32.dll');
const getExport = (module, name) => module.getExportByName(name);
const createDialog = new NativeFunction(
  getExport(user32, 'CreateDialogParamA'), 'pointer',
  ['pointer', 'pointer', 'pointer', 'pointer', 'pointer'], 'stdcall'
);
const defWindowProc = new NativeFunction(
  getExport(user32, 'DefWindowProcA'), 'pointer',
  ['pointer', 'uint', 'pointer', 'pointer'], 'stdcall'
);
const getDlgItem = new NativeFunction(
  getExport(user32, 'GetDlgItem'), 'pointer',
  ['pointer', 'int'], 'stdcall'
);
const sendMessage = new NativeFunction(
  getExport(user32, 'SendMessageA'), 'pointer',
  ['pointer', 'uint', 'pointer', 'pointer'], 'stdcall'
);
const setWindowLong = new NativeFunction(
  getExport(user32, 'SetWindowLongW'), 'pointer',
  ['pointer', 'int', 'pointer'], 'stdcall'
);
const callWindowProc = new NativeFunction(
  getExport(user32, 'CallWindowProcW'), 'pointer',
  ['pointer', 'pointer', 'uint', 'pointer', 'pointer'], 'stdcall'
);
const postMessage = new NativeFunction(
  getExport(user32, 'PostMessageW'), 'uint',
  ['pointer', 'uint', 'pointer', 'pointer'], 'stdcall'
);
const setWindowPos = new NativeFunction(
  getExport(user32, 'SetWindowPos'), 'int',
  ['pointer', 'pointer', 'int', 'int', 'int', 'int', 'uint'], 'stdcall'
);
const showWindow = new NativeFunction(
  getExport(user32, 'ShowWindow'), 'int',
  ['pointer', 'int'], 'stdcall'
);
const setCursorPos = new NativeFunction(
  getExport(user32, 'SetCursorPos'), 'int',
  ['int', 'int'], 'stdcall'
);
const getDC = new NativeFunction(
  getExport(user32, 'GetDC'), 'pointer', ['pointer'], 'stdcall'
);
const releaseDC = new NativeFunction(
  getExport(user32, 'ReleaseDC'), 'int',
  ['pointer', 'pointer'], 'stdcall'
);
const createCompatibleDC = new NativeFunction(
  getExport(gdi32, 'CreateCompatibleDC'), 'pointer',
  ['pointer'], 'stdcall'
);
const createCompatibleBitmap = new NativeFunction(
  getExport(gdi32, 'CreateCompatibleBitmap'), 'pointer',
  ['pointer', 'int', 'int'], 'stdcall'
);
const createBitmap = new NativeFunction(
  getExport(gdi32, 'CreateBitmap'), 'pointer',
  ['int', 'int', 'uint', 'uint', 'pointer'], 'stdcall'
);
const selectObject = new NativeFunction(
  getExport(gdi32, 'SelectObject'), 'pointer',
  ['pointer', 'pointer'], 'stdcall'
);
const getBitmapBits = new NativeFunction(
  getExport(gdi32, 'GetBitmapBits'), 'long',
  ['pointer', 'long', 'pointer'], 'stdcall'
);
const createSolidBrush = new NativeFunction(
  getExport(gdi32, 'CreateSolidBrush'), 'pointer',
  ['uint'], 'stdcall'
);
const fillRect = new NativeFunction(
  getExport(user32, 'FillRect'), 'int',
  ['pointer', 'pointer', 'pointer'], 'stdcall'
);
const patBlt = new NativeFunction(
  getExport(gdi32, 'PatBlt'), 'int',
  ['pointer', 'int', 'int', 'int', 'int', 'uint'], 'stdcall'
);
const getTextExtent = new NativeFunction(
  getExport(gdi32, 'GetTextExtentPoint32A'), 'int',
  ['pointer', 'pointer', 'int', 'pointer'], 'stdcall'
);
const getTextMetrics = new NativeFunction(
  getExport(gdi32, 'GetTextMetricsA'), 'int',
  ['pointer', 'pointer'], 'stdcall'
);
const getObject = new NativeFunction(
  getExport(gdi32, 'GetObjectA'), 'int',
  ['pointer', 'int', 'pointer'], 'stdcall'
);
const createPen = new NativeFunction(
  getExport(gdi32, 'CreatePen'), 'pointer',
  ['int', 'int', 'uint'], 'stdcall'
);
const moveTo = new NativeFunction(
  getExport(gdi32, 'MoveToEx'), 'int',
  ['pointer', 'int', 'int', 'pointer'], 'stdcall'
);
const lineTo = new NativeFunction(
  getExport(gdi32, 'LineTo'), 'int',
  ['pointer', 'int', 'int'], 'stdcall'
);
const deleteObject = new NativeFunction(
  getExport(gdi32, 'DeleteObject'), 'int',
  ['pointer'], 'stdcall'
);
const deleteDC = new NativeFunction(
  getExport(gdi32, 'DeleteDC'), 'int', ['pointer'], 'stdcall'
);
const gdiFlush = new NativeFunction(
  getExport(gdi32, 'GdiFlush'), 'int', [], 'stdcall'
);
const drawItem = new NativeFunction(
  b.add(0x6a1a3), 'uint',
  ['pointer', 'pointer'], 'thiscall'
);
const formatUnitName = new NativeFunction(
  b.add(0x7757), 'pointer', ['pointer'], 'thiscall'
);
const drawText = new NativeFunction(
  b.add(0x7130c), 'void',
  ['pointer', 'pointer', 'int', 'pointer', 'uint', 'uint', 'uint', 'pointer'],
  'mscdecl'
);
const setTextColor = new NativeFunction(
  getExport(gdi32, 'SetTextColor'), 'uint',
  ['pointer', 'uint'], 'stdcall'
);
const textOut = new NativeFunction(
  getExport(gdi32, 'TextOutA'), 'int',
  ['pointer', 'int', 'int', 'pointer', 'int'], 'stdcall'
);
const setBkMode = new NativeFunction(
  getExport(gdi32, 'SetBkMode'), 'int',
  ['pointer', 'int'], 'stdcall'
);
const lstrlen = new NativeFunction(
  getExport(kernel32, 'lstrlenA'), 'int', ['pointer'], 'stdcall'
);
const getLastError = new NativeFunction(
  getExport(kernel32, 'GetLastError'), 'uint', [], 'stdcall'
);

let creating = false;
let requestedGlyphCodes = [];
let dialog = ptr(0);
Interceptor.attach(getExport(user32, 'ShowWindow'), {
  onEnter(args) {
    if (creating) args[1] = ptr(0);
  }
});
const denyForeground = new NativeCallback(() => 0, 'int', ['pointer'], 'stdcall');
try {
  Interceptor.replace(getExport(user32, 'SetForegroundWindow'), denyForeground);
  Interceptor.replace(getExport(user32, 'BringWindowToTop'), denyForeground);
  Interceptor.flush();
} catch (error) {
  send({event: 'foreground-hook-error', error: String(error)});
}

const dialogProc = new NativeCallback((window, message, wparam, lparam) => {
  if (message === 0x0110) return ptr(1);
  return defWindowProc(window, message, wparam, lparam);
}, 'pointer', ['pointer', 'uint', 'pointer', 'pointer'], 'stdcall');

function writeCharacter(record, name, classId, level) {
  record.writeByteArray(Array(0x48).fill(0));
  record.add(8).writeByteArray([...name, 0]);
  record.add(0x2b).writeU8(classId);
  record.add(0x2c).writeU8(level);
}

function captureRow(combo, itemIndex, record) {
  const width = 150, height = 14;
  const memory = createCompatibleDC(ptr(0));
  const bitmap = createBitmap(width, height, 1, 32, ptr(0));
  const previous = selectObject(memory, bitmap);
  const font = sendMessage(combo, 0x31, ptr(0), ptr(0));
  const previousFont = font.isNull() ? ptr(0) : selectObject(memory, font);
  try {
    const rect = Memory.alloc(16);
    rect.writeS32(0, 0);
    rect.writeS32(4, 0);
    rect.writeS32(8, width);
    rect.writeS32(12, height);
    const brush = createSolidBrush(0x00e0e0e0);
    const fillResult = fillRect(memory, rect, brush);
    deleteObject(brush);
    const whitenResult = patBlt(memory, 0, 0, width, height, 0x00ff0062);
    const name = formatUnitName(record);
    const label = Memory.alloc(11);
    label.writeByteArray([0xd7, 0xee, 0xb6, 0xe0, 0xce, 0xe4, 0xbd, 0xab, 0xca, 0xfd, 0]);
    const extent = Memory.alloc(8);
    getTextExtent(memory, label, 10, extent);
    const firstNameWidth = extent.readS32(0);
    const textRect = Memory.alloc(16);
    textRect.writeS32(0, 5);
    textRect.writeS32(4, 0);
    textRect.writeS32(8, 5 + firstNameWidth);
    textRect.writeS32(12, height);
    setBkMode(memory, 1);
    const nameLength = lstrlen(name);
    setTextColor(memory, 0x00ffffff);
    const shadowResult = textOut(memory, 6, 2, name, nameLength);
    setTextColor(memory, 0x100001e);
    const nameResult = textOut(memory, 5, 1, name, nameLength);
    const separatorX = 5 + firstNameWidth + 5;
    const gray = createPen(0, 1, 0x00c0c0c0);
    const light = createPen(0, 1, 0x00ffffff);
    const previousPen = selectObject(memory, gray);
    moveTo(memory, separatorX, 0, ptr(0));
    lineTo(memory, separatorX, height);
    selectObject(memory, light);
    moveTo(memory, separatorX + 1, 0, ptr(0));
    lineTo(memory, separatorX + 1, height);
    selectObject(memory, previousPen);
    deleteObject(gray);
    deleteObject(light);
    const classId = record.add(0x2b).readU8();
    const level = record.add(0x2c).readU8();
    const remainder = classId % 3;
    const threshold = classId < 0x27 && remainder < 2
      ? (remainder + 1) * 15 : 0x1000;
    const classColor = level >= threshold ? 0x80 : 0x100001e;
    const classPointer = b.add(0x8bea8).add(classId * 4).readPointer();
    const className = classPointer.isNull() ? ptr(0) : classPointer;
    const secondLabel = Memory.alloc(9);
    secondLabel.writeByteArray([0xb2, 0xbf, 0xb6, 0xd3, 0xca, 0xf4, 0xd0, 0xd4, 0]);
    getTextExtent(memory, secondLabel, 8, extent);
    textRect.writeS32(0, separatorX + 7);
    textRect.writeS32(8, separatorX + 7 + extent.readS32(0));
    if (!className.isNull()) {
      const classLength = lstrlen(className);
      setTextColor(memory, 0x00ffffff);
      const classShadowResult = textOut(
        memory, separatorX + 8, 2, className, classLength
      );
      setTextColor(memory, classColor);
      const classTextResult = textOut(
        memory, separatorX + 7, 1, className, classLength
      );
    }
    const textMetrics = Memory.alloc(0x3c);
    if (!getTextMetrics(memory, textMetrics))
      throw new Error(`GetTextMetricsA failed: ${getLastError()}`);
    const logFont = Memory.alloc(0x5c);
    if (!font.isNull() && !getObject(font, 0x5c, logFont))
      throw new Error(`GetObjectA failed: ${getLastError()}`);
    gdiFlush();
    const bytes = Memory.alloc(width * height * 4);
    if (getBitmapBits(bitmap, width * height * 4, bytes) <= 0) {
      throw new Error(`GetBitmapBits failed: ${getLastError()}`);
    }
    const pixels = Array.from({length: width * height}, (_, index) =>
      bytes.add(index * 4).readU32() & 0xffffff);
    return {
      itemIndex, width, height, pixels, fillResult, whitenResult,
      nonzero: pixels.filter((color) => color !== 0).length,
      bitmap: bitmap.toString(), memory: memory.toString(),
      classId, level, classColor, font: font.toString(),
      name: name.toString(), nameText: name.readAnsiString(),
      firstNameWidth, nameResult, shadowResult,
      textMetricsHex: Array.from(new Uint8Array(textMetrics.readByteArray(0x3c))).map(x => x.toString(16).padStart(2, '0')).join(''),
      logFontHex: font.isNull() ? null : Array.from(new Uint8Array(logFont.readByteArray(0x5c))).map(x => x.toString(16).padStart(2, '0')).join('')
    };
  } finally {
    if (!previousFont.isNull()) selectObject(memory, previousFont);
    selectObject(memory, previous);
    deleteObject(bitmap);
    deleteDC(memory);
  }
}

function captureGlyphs(combo, codes) {
  const output = [];
  for (const definition of codes) {
    const code = definition[0];
    const doubleByte = definition[1] === 2;
    const raw = doubleByte
      ? [(code >>> 8) & 0xff, code & 0xff, (code >>> 8) & 0xff, code & 0xff]
      : [code & 0xff, code & 0xff];
    const record = Memory.alloc(0x48);
    record.writeByteArray(new Uint8Array(0x48));
    writeCharacter(record, raw, 0, 1);
    const row = captureRow(combo, 0, record);
    const width = doubleByte ? 12 : 6;
    const rowBytes = doubleByte ? 2 : 1;
    const mask = new Uint8Array(rowBytes * 12);
    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < width; x++) {
        const color = row.pixels[(y + 1) * 150 + 5 + x];
        if (color === 0) mask[y * rowBytes + (x >>> 3)] |= 1 << (7 - (x & 7));
      }
    }
    output.push({
      code, doubleByte,
      maskHex: Array.from(mask).map(value =>
        value.toString(16).padStart(2, '0')
      ).join('')
    });
  }
  return output;
}

function captureRows() {
  try {
    creating = true;
    dialog = createDialog(b, ptr(327), ptr(0), dialogProc, ptr(0));
    creating = false;
    if (dialog.isNull()) {
      throw new Error(`CreateDialogParamA failed: ${getLastError()}`);
    }
    setWindowPos(dialog, ptr(0), -30000, -30000, 606, 380, 0x54);
    showWindow(dialog, 4);
    const combo = getDlgItem(dialog, 1098);
    if (combo.isNull()) throw new Error('ComboBox 1098 is missing');
    const records = [
      {name: [0xb2, 0xdc, 0xb2, 0xd9], classId: 0, level: 14},
      {name: [0xb9, 0xd8, 0xd3, 0xf0], classId: 3, level: 15},
      {name: [0xd5, 0xc5, 0xb7, 0xc9], classId: 6, level: 16}
    ].map((definition) => {
      const record = Memory.alloc(0x48);
      record.writeByteArray(new Uint8Array(0x48));
      writeCharacter(record, definition.name, definition.classId, definition.level);
      return record;
    });
    for (const record of records) {
      const result = sendMessage(combo, 0x143, ptr(0), record).toInt32();
      if (result < 0) throw new Error(`CB_ADDSTRING failed: ${result}`);
    }
    sendMessage(combo, 0x153, ptr(0xffffffff), ptr(14));
    sendMessage(combo, 0x14e, ptr(0), ptr(0));
    sendMessage(combo, 0x14f, ptr(1), ptr(0));
    const rows = records.map((record, index) =>
      captureRow(combo, index, record)
    );
    const glyphs = captureGlyphs(combo, requestedGlyphCodes);
    send({event: 'rows', rows, count: records.length, glyphs});
  } catch (error) {
    creating = false;
    send({event: 'capture-error', error: String(error), stack: error.stack});
  }
}

let mainWindow = ptr(0), oldWindowProc = ptr(0);
const subclassProc = new NativeCallback((window, message, wparam, lparam) => {
  if (message === 0x8107) {
    captureRows();
    return ptr(0);
  }
  return callWindowProc(oldWindowProc, window, message, wparam, lparam);
}, 'pointer', ['pointer', 'uint', 'pointer', 'pointer'], 'stdcall');
rpc.exports = {
  installCreator: (handle) => {
    mainWindow = ptr(handle);
    oldWindowProc = setWindowLong(mainWindow, -4, subclassProc);
    return {window: mainWindow.toString(), oldWindowProc: oldWindowProc.toString()};
  },
  capture: (codes) => {
    requestedGlyphCodes = codes;
    postMessage(mainWindow, 0x8107, ptr(0), ptr(0));
    return true;
  }
};
"""


def main() -> None:
    if not EXE.exists():
        raise FileNotFoundError(EXE)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    glyph_codes = combo_glyph_codes()
    device = frida.get_local_device()
    pid = device.spawn([str(EXE)], cwd=str(EXE.parent))
    audio_mute = subprocess.Popen([
        'powershell', '-NoProfile', '-NonInteractive',
        '-ExecutionPolicy', 'Bypass', '-File',
        str(ROOT / 'tools/mute-windows-process-audio.ps1'),
        '-ProcessId', str(pid), '-DurationSeconds', '180',
        '-IncludeProcessTree'
    ], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    session = device.attach(pid)
    captured: dict | None = None
    error: dict | None = None

    def on_message(message: dict, _data: bytes | None) -> None:
        nonlocal captured, error
        if message.get("type") != "send":
            return
        payload = message.get("payload", {})
        if payload.get("event") == "rows":
            captured = payload
        elif payload.get("event") == "capture-error":
            error = payload

    script = session.create_script(SCRIPT)
    script.on("message", on_message)
    script.load()
    device.resume(pid)
    user32 = c.WinDLL("user32", use_last_error=True)
    try:
        windows: list[tuple[int, int]] = []
        enum_proc = c.WINFUNCTYPE(w.BOOL, w.HWND, w.LPARAM)

        def collect(window: int, _lparam: int) -> bool:
            owner = w.DWORD()
            user32.GetWindowThreadProcessId(window, c.byref(owner))
            if owner.value != pid:
                return True
            rect = w.RECT()
            user32.GetWindowRect(window, c.byref(rect))
            area = (rect.right - rect.left) * (rect.bottom - rect.top)
            windows.append((area, window))
            user32.ShowWindow(window, 0)
            return True

        deadline = time.time() + 20
        while not windows and time.time() < deadline:
            user32.EnumWindows(enum_proc(collect), 0)
            if not windows:
                time.sleep(0.1)
        if not windows:
            raise RuntimeError("Native process has no top-level window")
        main_window = max(windows)[1]
        script.exports_sync.install_creator(str(main_window))
        script.exports_sync.capture(glyph_codes)
        deadline = time.time() + 20
        while captured is None and error is None and time.time() < deadline:
            time.sleep(0.05)
        if error is not None:
            raise RuntimeError(json.dumps(error))
        if captured is None:
            raise TimeoutError("Native ComboBox owner-draw capture timed out")

        rows = []
        first = captured.get('rows', [None])[0]
        if first:
            print('Native ComboBox font:', json.dumps({
                'textMetricsHex': first.get('textMetricsHex'),
                'logFontHex': first.get('logFontHex')
            }, ensure_ascii=False))
        for row in captured.get("rows", []):
            width, height = row["width"], row["height"]
            rgba = bytearray(width * height * 4)
            for index, color in enumerate(row["pixels"]):
                offset = index * 4
                rgba[offset] = (color >> 16) & 0xff
                rgba[offset + 1] = (color >> 8) & 0xff
                rgba[offset + 2] = color & 0xff
                rgba[offset + 3] = 0xff
            image = Image.frombytes("RGBA", (width, height), bytes(rgba))
            path = OUTPUT / f"resource-327-combo-row-{row['itemIndex']}.png"
            image.save(path)
            rgb = image.convert("RGB")
            colors = Counter(rgb.getdata())
            separator_columns = [
                x for x in range(width)
                if rgb.getpixel((x, 0)) == (192, 192, 192)
            ]
            separator_x = separator_columns[0] if separator_columns else None
            text_pixels = [
                (x, y) for y in range(height) for x in range(width)
                if rgb.getpixel((x, y)) != (255, 255, 255)
                and rgb.getpixel((x, y)) != (192, 192, 192)
            ]

            def bounds(points: list[tuple[int, int]]) -> list[int] | None:
                if not points:
                    return None
                return [
                    min(x for x, _ in points), min(y for _, y in points),
                    max(x for x, _ in points), max(y for _, y in points)
                ]

            metric_raw = bytes.fromhex(row.get('textMetricsHex', ''))
            metric_values = [
                int.from_bytes(metric_raw[index:index + 4], 'little', signed=True)
                for index in range(0, min(len(metric_raw), 28), 4)
            ]
            log_raw = bytes.fromhex(row.get('logFontHex') or '')
            face_raw = log_raw[28:60].split(b'\0', 1)[0]
            rows.append({
                'textMetrics': {
                    'height': metric_values[0],
                    'ascent': metric_values[1],
                    'descent': metric_values[2],
                    'internalLeading': metric_values[3],
                    'externalLeading': metric_values[4],
                    'averageWidth': metric_values[5],
                    'maximumWidth': metric_values[6],
                    'face': face_raw.decode('gbk')
                } if len(metric_values) >= 7 else None,
                'logFont': {
                    'height': int.from_bytes(log_raw[0:4], 'little', signed=True),
                    'width': int.from_bytes(log_raw[4:8], 'little', signed=True),
                    'weight': int.from_bytes(log_raw[16:20], 'little', signed=True),
                    'face': face_raw.decode('gbk')
                } if len(log_raw) >= 60 else None,
                "itemIndex": row["itemIndex"],
                "width": width,
                "height": height,
                "nonzero": row.get("nonzero"),
                "fillResult": row.get("fillResult"),
                "whitenResult": row.get("whitenResult"),
                "font": row.get("font"),
                "name": row.get("name"),
                "nameText": row.get("nameText"),
                "firstNameWidth": row.get("firstNameWidth"),
                "classId": row.get("classId"),
                "level": row.get("level"),
                "classColor": row.get("classColor"),
                "colors": [[list(color), count]
                           for color, count in colors.most_common()],
                "separatorX": separator_x,
                "textBounds": bounds(text_pixels),
                "nameBounds": bounds([
                    point for point in text_pixels
                    if separator_x is None or point[0] < separator_x
                ]),
                "classBounds": bounds([
                    point for point in text_pixels
                    if separator_x is not None and point[0] > separator_x
                ]),
                "capture": path.relative_to(ROOT).as_posix()
            })
        glyphs = captured.get('glyphs', [])
        manifest = {
            "source": (
                "Ekd5.exe 0x46A1A3 geometry/colors with 0x47130C "
                "text-shadow policy rasterized through the native GDI font"
            ),
            "resourceId": 327,
            "controlId": 1098,
            "count": captured.get("count"),
            "background": True,
            "offscreenPosition": [-30000, -30000],
            "rows": rows
        }
        (OUTPUT / "manifest.json").write_text(
            json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
        )
        print(f"Captured {len(rows)} native ComboBox rows in {OUTPUT}")
        (ROOT / 'data/mappings/native-combo-gdi-glyphs.json').write_text(
            json.dumps(glyphs, indent=2), encoding='utf-8'
        )
        print('Captured ComboBox glyph masks:', len(glyphs))
    finally:
        if audio_mute.poll() is None:
            audio_mute.terminate()
        session.detach()
        device.kill(pid)
        time.sleep(0.2)


if __name__ == "__main__":
    main()
