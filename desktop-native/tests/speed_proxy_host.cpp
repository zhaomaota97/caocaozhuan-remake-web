#include <windows.h>

#include <cstdio>

namespace {

constexpr UINT kSpeed1x = 0x7e80;
constexpr UINT kSpeed2x = 0x7e81;
constexpr UINT kSpeed3x = 0x7e82;
constexpr UINT kSpeed5x = 0x7e83;
constexpr UINT kEditorMenuCommand = 0x7e90;

HWND g_window = nullptr;
HWND g_core = nullptr;
FARPROC g_save_target = nullptr;
FARPROC g_dummy_target = nullptr;

constexpr LONG kFlagBit = 0x40000000;
constexpr LONG kCountMask = 0x3fffffff;

void invoke_save_with_zf_clear() {
  __asm {
    mov eax, 1
    test eax, eax
    call dword ptr [g_save_target]
  }
}

void invoke_save_with_zf_set() {
  __asm {
    xor eax, eax
    test eax, eax
    call dword ptr [g_save_target]
  }
}

void invoke_dummy_with_zf_clear() {
  __asm {
    mov eax, 1
    test eax, eax
    call dword ptr [g_dummy_target]
  }
}

void invoke_dummy_with_zf_set() {
  __asm {
    xor eax, eax
    test eax, eax
    call dword ptr [g_dummy_target]
  }
}

LRESULT CALLBACK host_proc(HWND window, UINT message, WPARAM wparam, LPARAM lparam) {
  if (message == WM_CLOSE) {
    DestroyWindow(window);
    return 0;
  }
  if (message == WM_DESTROY) {
    PostQuitMessage(0);
    return 0;
  }
  return DefWindowProcW(window, message, wparam, lparam);
}

void pump_messages() {
  MSG message{};
  while (PeekMessageW(&message, nullptr, 0, 0, PM_REMOVE)) {
    TranslateMessage(&message);
    DispatchMessageW(&message);
  }
}

bool wait_for_menu_count(int expected, DWORD timeout_ms) {
  const ULONGLONG deadline = GetTickCount64() + timeout_ms;
  while (GetTickCount64() < deadline) {
    HMENU menu = GetMenu(g_window);
    if (menu != nullptr && GetMenuItemCount(menu) == expected) {
      return true;
    }
    pump_messages();
    Sleep(20);
  }
  return false;
}

HMENU create_three_item_menu() {
  HMENU menu = CreateMenu();
  if (menu == nullptr) {
    return nullptr;
  }
  for (UINT index = 0; index < 3; ++index) {
    HMENU submenu = CreatePopupMenu();
    AppendMenuW(submenu, MF_STRING, 0x5100 + index, L"item");
    AppendMenuW(menu, MF_POPUP, reinterpret_cast<UINT_PTR>(submenu), L"menu");
  }
  return menu;
}

bool menu_item_equals(HMENU menu, int index, const wchar_t* expected) {
  wchar_t text[64]{};
  GetMenuStringW(menu, static_cast<UINT>(index), text, static_cast<int>(sizeof(text) / sizeof(text[0])),
                 MF_BYPOSITION);
  return lstrcmpW(text, expected) == 0;
}

double real_elapsed_ms() {
  static LARGE_INTEGER frequency{};
  if (frequency.QuadPart == 0) {
    QueryPerformanceFrequency(&frequency);
  }
  LARGE_INTEGER start{};
  QueryPerformanceCounter(&start);
  return static_cast<double>(start.QuadPart) * 1000.0 / static_cast<double>(frequency.QuadPart);
}

int fail(const char* message) {
  std::fprintf(stderr, "FAIL: %s\n", message);
  return 1;
}

}  // namespace

int main() {
  auto real_sleep = reinterpret_cast<void(WINAPI*)(DWORD)>(
      GetProcAddress(GetModuleHandleW(L"kernel32.dll"), "Sleep"));
  HINSTANCE instance = GetModuleHandleW(nullptr);
  WNDCLASSEXW window_class{};
  window_class.cbSize = sizeof(window_class);
  window_class.lpfnWndProc = &host_proc;
  window_class.hInstance = instance;
  window_class.lpszClassName = L"SpeedProxyHost";
  if (!RegisterClassExW(&window_class)) {
    return fail("RegisterClassExW");
  }

  HMENU menu = create_three_item_menu();
  g_window = CreateWindowExW(0, window_class.lpszClassName, L"Speed proxy host", WS_OVERLAPPEDWINDOW,
                             CW_USEDEFAULT, CW_USEDEFAULT, 640, 480, nullptr, menu, instance, nullptr);
  if (g_window == nullptr) {
    return fail("CreateWindowExW");
  }
  ShowWindow(g_window, SW_SHOWNORMAL);
  UpdateWindow(g_window);

  const HMODULE proxy = LoadLibraryW(L"AutoDLL.dll");
  if (proxy == nullptr) {
    return fail("LoadLibraryW(AutoDLL.dll)");
  }
  if (!wait_for_menu_count(5, 5000)) {
    return fail("extension menus were not appended");
  }

  menu = GetMenu(g_window);
  if (!menu_item_equals(menu, 3, L"\u500D\u901F")) {
    return fail("fourth top-level menu label");
  }
  HMENU speed_menu = GetSubMenu(menu, 3);
  if (speed_menu == nullptr || GetMenuItemCount(speed_menu) != 4) {
    return fail("speed submenu shape");
  }
  if (!menu_item_equals(speed_menu, 0, L"1x") || !menu_item_equals(speed_menu, 1, L"2x") ||
      !menu_item_equals(speed_menu, 2, L"3x") || !menu_item_equals(speed_menu, 3, L"5x")) {
    return fail("speed submenu labels");
  }
  if ((GetMenuState(speed_menu, kSpeed1x, MF_BYCOMMAND) & MF_CHECKED) == 0) {
    return fail("1x is not the default checked item");
  }
  if (!menu_item_equals(menu, 4, L"\u7F16\u8F91\u5668")) {
    return fail("editor top-level menu label");
  }
  HMENU editor_menu = GetSubMenu(menu, 4);
  if (editor_menu == nullptr || GetMenuItemCount(editor_menu) != 1 ||
      GetMenuState(editor_menu, kEditorMenuCommand, MF_BYCOMMAND) == UINT(-1)) {
    return fail("editor submenu shape");
  }

  PostMessageW(g_window, WM_COMMAND, MAKEWPARAM(kEditorMenuCommand, 0), 0);
  pump_messages();
  HWND editor = FindWindowW(L"CaocaoClassRangeEditor", nullptr);
  if (editor == nullptr) {
    return fail("editor window did not open");
  }
  HWND class_list = GetDlgItem(editor, 1001);
  if (class_list == nullptr || SendMessageW(class_list, LB_GETCOUNT, 0, 0) != 53) {
    return fail("editor class list shape");
  }
  PostMessageW(editor, WM_CLOSE, 0, 0);
  pump_messages();

  const struct SpeedCase {
    UINT command;
    LONG speed;
  } cases[] = {{kSpeed1x, 1}, {kSpeed2x, 2}, {kSpeed3x, 3}, {kSpeed5x, 5}};
  for (const SpeedCase& test : cases) {
    PostMessageW(g_window, WM_COMMAND, MAKEWPARAM(test.command, 0), 0);
    pump_messages();
    if ((GetMenuState(speed_menu, test.command, MF_BYCOMMAND) & MF_CHECKED) == 0) {
      return fail("selected speed is not checked after command");
    }

    const DWORD tick_start = GetTickCount();
    real_sleep(200);
    const DWORD tick_elapsed = GetTickCount() - tick_start;
    const DWORD expected_ticks = static_cast<DWORD>(200 * test.speed);
    if (tick_elapsed + 80 < expected_ticks) {
      std::fprintf(stderr, "FAIL: %ldx virtual clock advanced %lu ms, expected about %lu ms\n",
                   test.speed, tick_elapsed, expected_ticks);
      return 1;
    }

    const double start = real_elapsed_ms();
    Sleep(400);
    const double elapsed = real_elapsed_ms() - start;
    const double expected = 400.0 / static_cast<double>(test.speed);
    if (elapsed < expected - 100.0 || elapsed > expected + 120.0) {
      std::fprintf(stderr, "FAIL: %ldx scaled Sleep took %.3f ms, expected about %.3f ms\n",
                   test.speed, elapsed, expected);
      return 1;
    }
  }

  HMENU replacement = create_three_item_menu();
  if (replacement == nullptr || !SetMenu(g_window, replacement)) {
    return fail("SetMenu replacement");
  }
  DrawMenuBar(g_window);
  if (!wait_for_menu_count(5, 2000)) {
    return fail("extension menus were not restored after SetMenu");
  }

  HMODULE core = GetModuleHandleW(L"AutoDLLCore.dll");
  if (core == nullptr) {
    return fail("AutoDLLCore.dll was not loaded");
  }
  auto save = reinterpret_cast<void(__cdecl*)()>(GetProcAddress(proxy, "ASave"));
  auto save_count = reinterpret_cast<LONG(__cdecl*)()>(GetProcAddress(core, "AsaveCallCount"));
  auto mark = reinterpret_cast<void(__cdecl*)()>(GetProcAddress(proxy, "dummy"));
  auto mark_count = reinterpret_cast<LONG(__cdecl*)()>(GetProcAddress(core, "DummyCallCount"));
  if (save == nullptr || save_count == nullptr || mark == nullptr || mark_count == nullptr) {
    return fail("proxy/core exports");
  }
  g_save_target = reinterpret_cast<FARPROC>(save);
  invoke_save_with_zf_clear();
  const LONG save_clear = save_count();
  invoke_save_with_zf_set();
  const LONG save_set = save_count();

  g_dummy_target = reinterpret_cast<FARPROC>(mark);
  invoke_dummy_with_zf_clear();
  const LONG dummy_clear = mark_count();
  invoke_dummy_with_zf_set();
  const LONG dummy_set = mark_count();

  if ((save_clear & kCountMask) != 1 || (save_clear & kFlagBit) != 0 ||
      (save_set & kCountMask) != 2 || (save_set & kFlagBit) == 0 ||
      (dummy_clear & kCountMask) != 1 || (dummy_clear & kFlagBit) != 0 ||
      (dummy_set & kCountMask) != 2 || (dummy_set & kFlagBit) == 0) {
    return fail("proxy export forwarding");
  }

  DestroyWindow(g_window);
  std::puts("PASS: menus, editor, speed scaling, menu restoration, ASave forwarding");
  std::fflush(stdout);
  TerminateProcess(GetCurrentProcess(), 0);
  return 0;
}
