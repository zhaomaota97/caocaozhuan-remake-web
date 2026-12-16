#include <windows.h>
#include <psapi.h>

#include <cstdint>

#include "class_editor.h"

#pragma comment(linker, "/export:ASave=_ASave,@1")
#pragma comment(linker, "/export:dummy=_dummy,@2")

namespace {

constexpr UINT kSpeedMenuCommand1x = 0x7e80;
constexpr UINT kSpeedMenuCommand2x = 0x7e81;
constexpr UINT kSpeedMenuCommand3x = 0x7e82;
constexpr UINT kSpeedMenuCommand5x = 0x7e83;
constexpr UINT kEditorMenuCommand = 0x7e90;
constexpr UINT kRefreshMenuMessage = WM_APP + 0x5a1;

using GetTickCountFn = DWORD(WINAPI*)();
using SleepFn = void(WINAPI*)(DWORD);
using SetTimerFn = UINT_PTR(WINAPI*)(HWND, UINT_PTR, UINT, TIMERPROC);
using KillTimerFn = BOOL(WINAPI*)(HWND, UINT_PTR);

struct TimerRecord {
  HWND window;
  UINT_PTR id;
  UINT interval;
  TIMERPROC procedure;
  DWORD sequence;
};

constexpr size_t kMaxTrackedTimers = 64;

HINSTANCE g_module = nullptr;
FARPROC volatile g_core_a_save = nullptr;
FARPROC volatile g_core_dummy = nullptr;
GetTickCountFn g_real_get_tick_count = nullptr;
SleepFn g_real_sleep = nullptr;
SetTimerFn g_real_set_timer = nullptr;
KillTimerFn g_real_kill_timer = nullptr;

CRITICAL_SECTION g_clock_lock{};
CRITICAL_SECTION g_timer_lock{};
ULONGLONG g_virtual_epoch = 0;
DWORD g_real_epoch = 0;

LONG g_speed = 1;
TimerRecord g_timers[kMaxTrackedTimers]{};
size_t g_timer_count = 0;
DWORD g_timer_sequence = 0;

HWND g_game_window = nullptr;
WNDPROC g_original_window_proc = nullptr;

bool ascii_equals_ignore_case(const char* left, const char* right) {
  while (*left != '\0' && *right != '\0') {
    char a = *left++;
    char b = *right++;
    if (a >= 'A' && a <= 'Z') {
      a = static_cast<char>(a - 'A' + 'a');
    }
    if (b >= 'A' && b <= 'Z') {
      b = static_cast<char>(b - 'A' + 'a');
    }
    if (a != b) {
      return false;
    }
  }
  return *left == '\0' && *right == '\0';
}

LONG current_speed() {
  return InterlockedCompareExchange(&g_speed, 0, 0);
}

DWORD virtual_tick_locked() {
  const DWORD now = g_real_get_tick_count();
  const DWORD elapsed = now - g_real_epoch;
  const auto speed = static_cast<ULONGLONG>(current_speed());
  return static_cast<DWORD>((g_virtual_epoch + static_cast<ULONGLONG>(elapsed) * speed) & 0xffffffffu);
}

void set_speed(LONG speed) {
  if (speed != 1 && speed != 2 && speed != 3 && speed != 5) {
    return;
  }

  EnterCriticalSection(&g_clock_lock);
  const DWORD now = g_real_get_tick_count();
  const DWORD elapsed = now - g_real_epoch;
  g_virtual_epoch += static_cast<ULONGLONG>(elapsed) * static_cast<ULONGLONG>(current_speed());
  g_real_epoch = now;
  InterlockedExchange(&g_speed, speed);
  LeaveCriticalSection(&g_clock_lock);

  EnterCriticalSection(&g_timer_lock);
  for (size_t index = 0; index < g_timer_count; ++index) {
    TimerRecord& timer = g_timers[index];
    UINT scaled = timer.interval;
    if (speed > 1) {
      scaled = timer.interval / static_cast<UINT>(speed);
      if (scaled == 0) {
        scaled = 1;
      }
    }
    g_real_set_timer(timer.window, timer.id, scaled, timer.procedure);
  }
  LeaveCriticalSection(&g_timer_lock);
}

DWORD WINAPI hook_get_tick_count() {
  EnterCriticalSection(&g_clock_lock);
  const DWORD result = virtual_tick_locked();
  LeaveCriticalSection(&g_clock_lock);
  return result;
}

void WINAPI hook_sleep(DWORD milliseconds) {
  const LONG speed = current_speed();
  if (speed > 1 && milliseconds != INFINITE && milliseconds > 1) {
    milliseconds /= static_cast<DWORD>(speed);
    if (milliseconds == 0) {
      milliseconds = 1;
    }
  }
  g_real_sleep(milliseconds);
}

UINT_PTR WINAPI hook_set_timer(HWND window, UINT_PTR id, UINT interval, TIMERPROC procedure) {
  const LONG speed = current_speed();
  UINT scaled = interval;
  if (speed > 1) {
    scaled = interval / static_cast<UINT>(speed);
    if (scaled == 0) {
      scaled = 1;
    }
  }

  const UINT_PTR actual_id = g_real_set_timer(window, id, scaled, procedure);
  if (actual_id == 0) {
    return 0;
  }

  EnterCriticalSection(&g_timer_lock);
  size_t slot = g_timer_count;
  for (size_t index = 0; index < g_timer_count; ++index) {
    if (g_timers[index].window == window && g_timers[index].id == actual_id) {
      slot = index;
      break;
    }
  }
  if (slot == g_timer_count && g_timer_count < kMaxTrackedTimers) {
    ++g_timer_count;
  } else if (slot == g_timer_count) {
    slot = 0;
    for (size_t index = 1; index < g_timer_count; ++index) {
      if (g_timers[index].sequence < g_timers[slot].sequence) {
        slot = index;
      }
    }
  }
  g_timers[slot] = {window, actual_id, interval, procedure, ++g_timer_sequence};
  LeaveCriticalSection(&g_timer_lock);
  return actual_id;
}

BOOL WINAPI hook_kill_timer(HWND window, UINT_PTR id) {
  const BOOL result = g_real_kill_timer(window, id);
  if (!result) {
    return result;
  }

  EnterCriticalSection(&g_timer_lock);
  for (size_t index = 0; index < g_timer_count; ++index) {
    if (g_timers[index].window == window && g_timers[index].id == id) {
      g_timers[index] = g_timers[g_timer_count - 1];
      --g_timer_count;
      break;
    }
  }
  LeaveCriticalSection(&g_timer_lock);
  return result;
}

PROC replacement_for_import(const char* library, const char* name) {
  if (ascii_equals_ignore_case(library, "KERNEL32.dll")) {
    if (ascii_equals_ignore_case(name, "GetTickCount")) {
      return reinterpret_cast<PROC>(&hook_get_tick_count);
    }
    if (ascii_equals_ignore_case(name, "Sleep")) {
      return reinterpret_cast<PROC>(&hook_sleep);
    }
  }
  if (ascii_equals_ignore_case(library, "USER32.dll")) {
    if (ascii_equals_ignore_case(name, "SetTimer")) {
      return reinterpret_cast<PROC>(&hook_set_timer);
    }
    if (ascii_equals_ignore_case(name, "KillTimer")) {
      return reinterpret_cast<PROC>(&hook_kill_timer);
    }
  }
  return nullptr;
}

void patch_module_imports(HMODULE module) {
  if (module == nullptr || module == g_module) {
    return;
  }

  auto* base = reinterpret_cast<BYTE*>(module);
  auto* dos = reinterpret_cast<IMAGE_DOS_HEADER*>(base);
  if (dos->e_magic != IMAGE_DOS_SIGNATURE) {
    return;
  }
  auto* nt = reinterpret_cast<IMAGE_NT_HEADERS32*>(base + dos->e_lfanew);
  if (nt->Signature != IMAGE_NT_SIGNATURE) {
    return;
  }
  const IMAGE_DATA_DIRECTORY& directory =
      nt->OptionalHeader.DataDirectory[IMAGE_DIRECTORY_ENTRY_IMPORT];
  if (directory.VirtualAddress == 0 || directory.Size == 0) {
    return;
  }

  auto* descriptor = reinterpret_cast<IMAGE_IMPORT_DESCRIPTOR*>(base + directory.VirtualAddress);
  for (; descriptor->Name != 0; ++descriptor) {
    const char* library = reinterpret_cast<const char*>(base + descriptor->Name);
    if (!ascii_equals_ignore_case(library, "KERNEL32.dll") &&
        !ascii_equals_ignore_case(library, "USER32.dll")) {
      continue;
    }
    if (descriptor->OriginalFirstThunk == 0 || descriptor->FirstThunk == 0) {
      continue;
    }

    auto* names = reinterpret_cast<IMAGE_THUNK_DATA32*>(base + descriptor->OriginalFirstThunk);
    auto* functions = reinterpret_cast<IMAGE_THUNK_DATA32*>(base + descriptor->FirstThunk);
    for (; names->u1.AddressOfData != 0; ++names, ++functions) {
      if (IMAGE_SNAP_BY_ORDINAL32(names->u1.Ordinal)) {
        continue;
      }
      auto* imported = reinterpret_cast<IMAGE_IMPORT_BY_NAME*>(base + names->u1.AddressOfData);
      const PROC replacement = replacement_for_import(library, reinterpret_cast<const char*>(imported->Name));
      if (replacement == nullptr || functions->u1.Function == reinterpret_cast<ULONG_PTR>(replacement)) {
        continue;
      }

      DWORD old_protection = 0;
      if (!VirtualProtect(&functions->u1.Function, sizeof(functions->u1.Function), PAGE_READWRITE,
                          &old_protection)) {
        continue;
      }
      functions->u1.Function = reinterpret_cast<ULONG_PTR>(replacement);
      DWORD ignored = 0;
      VirtualProtect(&functions->u1.Function, sizeof(functions->u1.Function), old_protection, &ignored);
    }
  }
}

void hook_loaded_modules() {
  HMODULE modules[256]{};
  DWORD bytes_needed = 0;
  if (!EnumProcessModules(GetCurrentProcess(), modules, sizeof(modules), &bytes_needed)) {
    return;
  }
  const size_t count = bytes_needed / sizeof(HMODULE);
  constexpr size_t module_capacity = sizeof(modules) / sizeof(modules[0]);
  for (size_t index = 0; index < count && index < module_capacity; ++index) {
    patch_module_imports(modules[index]);
  }
}

void __cdecl resolve_core_exports() {
  HMODULE core = GetModuleHandleW(L"AutoDLLCore.dll");
  if (core == nullptr) {
    wchar_t path[32768]{};
    const DWORD length = GetModuleFileNameW(g_module, path, static_cast<DWORD>(sizeof(path) / sizeof(path[0])));
    if (length == 0 || length >= sizeof(path) / sizeof(path[0])) {
      return;
    }
    size_t slash = length;
    while (slash > 0 && path[slash - 1] != L'\\' && path[slash - 1] != L'/') {
      --slash;
    }
    constexpr wchar_t core_name[] = L"AutoDLLCore.dll";
    constexpr size_t core_name_length = sizeof(core_name) / sizeof(core_name[0]);
    if (slash + core_name_length >= sizeof(path) / sizeof(path[0])) {
      return;
    }
    for (size_t index = 0; index < core_name_length; ++index) {
      path[slash + index] = core_name[index];
    }
    core = LoadLibraryW(path);
  }
  if (core != nullptr) {
    g_core_a_save = GetProcAddress(core, "ASave");
    g_core_dummy = GetProcAddress(core, "dummy");
  }
}

bool menu_has_command(HMENU menu, UINT command) {
  if (menu == nullptr) {
    return false;
  }
  const int count = GetMenuItemCount(menu);
  for (int index = 0; index < count; ++index) {
    HMENU submenu = GetSubMenu(menu, index);
    if (submenu != nullptr && GetMenuState(submenu, command, MF_BYCOMMAND) != UINT(-1)) {
      return true;
    }
  }
  return false;
}

void check_speed_menu(HMENU speed_menu) {
  const LONG speed = current_speed();
  UINT selected = kSpeedMenuCommand1x;
  if (speed == 2) {
    selected = kSpeedMenuCommand2x;
  } else if (speed == 3) {
    selected = kSpeedMenuCommand3x;
  } else if (speed == 5) {
    selected = kSpeedMenuCommand5x;
  }
  CheckMenuRadioItem(speed_menu, kSpeedMenuCommand1x, kSpeedMenuCommand5x, selected, MF_BYCOMMAND);
}

void ensure_speed_menu(HWND window) {
  HMENU menu = GetMenu(window);
  if (menu == nullptr) {
    return;
  }
  if (menu_has_command(menu, kSpeedMenuCommand1x)) {
    const int count = GetMenuItemCount(menu);
    for (int index = 0; index < count; ++index) {
      HMENU submenu = GetSubMenu(menu, index);
      if (submenu != nullptr && GetMenuState(submenu, kSpeedMenuCommand1x, MF_BYCOMMAND) != UINT(-1)) {
        check_speed_menu(submenu);
        break;
      }
    }
    return;
  }

  HMENU speed_menu = CreatePopupMenu();
  if (speed_menu == nullptr) {
    return;
  }
  AppendMenuW(speed_menu, MF_STRING, kSpeedMenuCommand1x, L"1x");
  AppendMenuW(speed_menu, MF_STRING, kSpeedMenuCommand2x, L"2x");
  AppendMenuW(speed_menu, MF_STRING, kSpeedMenuCommand3x, L"3x");
  AppendMenuW(speed_menu, MF_STRING, kSpeedMenuCommand5x, L"5x");
  check_speed_menu(speed_menu);
  if (!AppendMenuW(menu, MF_POPUP, reinterpret_cast<UINT_PTR>(speed_menu),
                   L"\u500D\u901F")) {
    DestroyMenu(speed_menu);
    return;
  }
  DrawMenuBar(window);
}

void ensure_editor_menu(HWND window) {
  HMENU menu = GetMenu(window);
  if (menu == nullptr || menu_has_command(menu, kEditorMenuCommand)) {
    return;
  }

  HMENU editor_menu = CreatePopupMenu();
  if (editor_menu == nullptr) {
    return;
  }
  if (!AppendMenuW(editor_menu, MF_STRING, kEditorMenuCommand,
                   L"\u7F16\u8F91\u5175\u79CD\u653B\u51FB\u8303\u56F4...") ||
      !AppendMenuW(menu, MF_POPUP, reinterpret_cast<UINT_PTR>(editor_menu),
                   L"\u7F16\u8F91\u5668")) {
    DestroyMenu(editor_menu);
    return;
  }
  DrawMenuBar(window);
}

void ensure_extension_menus(HWND window) {
  ensure_speed_menu(window);
  ensure_editor_menu(window);
}

LRESULT CALLBACK speed_window_proc(HWND window, UINT message, WPARAM wparam, LPARAM lparam) {
  if (message == WM_COMMAND && HIWORD(wparam) == 0) {
    const UINT command = LOWORD(wparam);
    if (command >= kSpeedMenuCommand1x && command <= kSpeedMenuCommand5x) {
      LONG speed = 1;
      if (command == kSpeedMenuCommand2x) {
        speed = 2;
      } else if (command == kSpeedMenuCommand3x) {
        speed = 3;
      } else if (command == kSpeedMenuCommand5x) {
        speed = 5;
      }
      set_speed(speed);
      ensure_extension_menus(window);
      return 0;
    }
    if (command == kEditorMenuCommand) {
      show_class_range_editor(window, g_module);
      return 0;
    }
  }
  if (message == kRefreshMenuMessage) {
    ensure_extension_menus(window);
    return 0;
  }
  if (message == WM_INITMENUPOPUP) {
    ensure_extension_menus(window);
  }
  if (message == WM_NCDESTROY && window == g_game_window) {
    const WNDPROC original = g_original_window_proc;
    g_game_window = nullptr;
    g_original_window_proc = nullptr;
    if (original != nullptr) {
      SetWindowLongPtrW(window, GWLP_WNDPROC, reinterpret_cast<LONG_PTR>(original));
      return CallWindowProcW(original, window, message, wparam, lparam);
    }
  }
  return g_original_window_proc != nullptr
             ? CallWindowProcW(g_original_window_proc, window, message, wparam, lparam)
             : DefWindowProcW(window, message, wparam, lparam);
}

struct WindowSearch {
  DWORD process_id;
  HWND best;
  LONG_PTR best_area;
};

BOOL CALLBACK find_game_window_callback(HWND window, LPARAM parameter) {
  auto* search = reinterpret_cast<WindowSearch*>(parameter);
  DWORD process_id = 0;
  GetWindowThreadProcessId(window, &process_id);
  if (process_id != search->process_id || !IsWindowVisible(window) || GetMenu(window) == nullptr) {
    return TRUE;
  }

  RECT bounds{};
  GetWindowRect(window, &bounds);
  const LONG_PTR width = bounds.right - bounds.left;
  const LONG_PTR height = bounds.bottom - bounds.top;
  const LONG_PTR area = width > 0 && height > 0 ? width * height : 0;
  if (search->best == nullptr || area > search->best_area) {
    search->best = window;
    search->best_area = area;
  }
  return TRUE;
}

HWND find_game_window() {
  WindowSearch search{GetCurrentProcessId(), nullptr, -1};
  EnumWindows(&find_game_window_callback, reinterpret_cast<LPARAM>(&search));
  return search.best;
}

void attach_to_game_window(HWND window) {
  if (window == nullptr || window == g_game_window) {
    return;
  }
  if (g_game_window != nullptr && IsWindow(g_game_window) && g_original_window_proc != nullptr) {
    SetWindowLongPtrW(g_game_window, GWLP_WNDPROC,
                      reinterpret_cast<LONG_PTR>(g_original_window_proc));
  }

  g_game_window = window;
  g_original_window_proc = reinterpret_cast<WNDPROC>(
      SetWindowLongPtrW(window, GWLP_WNDPROC, reinterpret_cast<LONG_PTR>(&speed_window_proc)));
  PostMessageW(window, kRefreshMenuMessage, 0, 0);
}

DWORD WINAPI extension_thread(void*) {
  resolve_core_exports();
  g_real_get_tick_count = reinterpret_cast<GetTickCountFn>(
      GetProcAddress(GetModuleHandleW(L"kernel32.dll"), "GetTickCount"));
  g_real_sleep = reinterpret_cast<SleepFn>(
      GetProcAddress(GetModuleHandleW(L"kernel32.dll"), "Sleep"));
  const HMODULE user32 = GetModuleHandleW(L"user32.dll");
  g_real_set_timer = reinterpret_cast<SetTimerFn>(GetProcAddress(user32, "SetTimer"));
  g_real_kill_timer = reinterpret_cast<KillTimerFn>(GetProcAddress(user32, "KillTimer"));
  if (g_real_get_tick_count == nullptr || g_real_sleep == nullptr || g_real_set_timer == nullptr ||
      g_real_kill_timer == nullptr) {
    return 1;
  }

  g_real_epoch = g_real_get_tick_count();
  g_virtual_epoch = g_real_epoch;
  hook_loaded_modules();

  ULONGLONG next_hook_refresh = GetTickCount64() + 1000;
  for (;;) {
    const HWND window = find_game_window();
    if (window != nullptr) {
      attach_to_game_window(window);
      PostMessageW(window, kRefreshMenuMessage, 0, 0);
    }

    const ULONGLONG now = GetTickCount64();
    if (now >= next_hook_refresh) {
      hook_loaded_modules();
      next_hook_refresh = now + 1000;
    }
    Sleep(250);
  }
}

}  // namespace

extern "C" __declspec(naked) void ASave() {
  __asm {
    // ASave begins with JNZ, so the proxy must preserve the caller's complete
    // flags across bookkeeping and first-use module resolution.
    pushfd
    cmp dword ptr [g_core_a_save], 0
    jne dispatch
    pushad
    call resolve_core_exports
    popad
  dispatch:
    popfd
    jmp dword ptr [g_core_a_save]
  }
}

extern "C" __declspec(naked) void dummy() {
  __asm {
    // The recovered dummy export is a bare RET; preserve its caller flags.
    pushfd
    cmp dword ptr [g_core_dummy], 0
    jne dispatch
    pushad
    call resolve_core_exports
    popad
  dispatch:
    popfd
    jmp dword ptr [g_core_dummy]
  }
}

BOOL WINAPI DllMain(HINSTANCE instance, DWORD reason, LPVOID) {
  if (reason == DLL_PROCESS_ATTACH) {
    g_module = instance;
    DisableThreadLibraryCalls(instance);
    InitializeCriticalSection(&g_clock_lock);
    InitializeCriticalSection(&g_timer_lock);
    const HANDLE thread = CreateThread(nullptr, 0, &extension_thread, nullptr, 0, nullptr);
    if (thread != nullptr) {
      CloseHandle(thread);
    }
  }
  return TRUE;
}
