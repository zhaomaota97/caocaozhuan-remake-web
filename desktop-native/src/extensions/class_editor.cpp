#include "class_editor.h"

#include <cstdint>
#include <cwchar>
#include <cwctype>
#include <iterator>
#include <new>

namespace {

constexpr size_t kClassCount = 53;
constexpr size_t kClassRecordSize = 0x1b;
constexpr uintptr_t kClassTableRva = 0xabfa0;
constexpr uintptr_t kClassNameTableRva = 0x8bea8;
constexpr BYTE kMaximumRangeShape = 31;

constexpr int kClassListId = 1001;
constexpr int kRangeEditId = 1002;
constexpr int kApplyButtonId = 1003;
constexpr int kRestoreSelectedButtonId = 1004;
constexpr int kRestoreAllButtonId = 1005;
constexpr int kCloseButtonId = 1006;
constexpr int kStatusId = 1007;

constexpr wchar_t kEditorWindowClass[] = L"CaocaoClassRangeEditor";

struct EditorState {
  uintptr_t image_base;
  bool writable;
  HWND list;
  HWND range_edit;
  HWND apply;
  HWND restore_selected;
  HWND restore_all;
  HWND status;
  BYTE original_ranges[kClassCount];
};

HWND g_editor_window = nullptr;
HINSTANCE g_editor_module = nullptr;
bool g_editor_class_registered = false;

bool readable_range(const void* address, size_t length) {
  MEMORY_BASIC_INFORMATION info{};
  if (VirtualQuery(address, &info, sizeof(info)) != sizeof(info) || info.State != MEM_COMMIT ||
      (info.Protect & (PAGE_NOACCESS | PAGE_GUARD)) != 0) {
    return false;
  }
  const auto start = reinterpret_cast<uintptr_t>(address);
  const auto region_end = reinterpret_cast<uintptr_t>(info.BaseAddress) + info.RegionSize;
  return start <= region_end && length <= region_end - start;
}

BYTE* class_range_address(const EditorState* state, size_t class_id) {
  if (state == nullptr || !state->writable || class_id >= kClassCount) {
    return nullptr;
  }
  auto* address = reinterpret_cast<BYTE*>(
      state->image_base + kClassTableRva + class_id * kClassRecordSize + 1);
  return readable_range(address, 1) ? address : nullptr;
}

BYTE read_class_range(const EditorState* state, size_t class_id) {
  BYTE* address = class_range_address(state, class_id);
  return address != nullptr ? *address : 0;
}

bool write_class_range(EditorState* state, size_t class_id, BYTE range) {
  BYTE* address = class_range_address(state, class_id);
  if (address == nullptr || range > kMaximumRangeShape) {
    return false;
  }
  SIZE_T written = 0;
  return WriteProcessMemory(GetCurrentProcess(), address, &range, sizeof(range), &written) != FALSE &&
         written == sizeof(range);
}

void class_name(const EditorState* state, size_t class_id, wchar_t* text, size_t capacity) {
  if (text == nullptr || capacity == 0) {
    return;
  }
  if (state != nullptr && state->writable) {
    const auto name_slot_address = state->image_base + kClassNameTableRva + class_id * sizeof(uintptr_t);
    if (readable_range(reinterpret_cast<const void*>(name_slot_address), sizeof(uintptr_t))) {
      const auto raw = reinterpret_cast<const char*>(
          *reinterpret_cast<const uintptr_t*>(name_slot_address));
      if (raw != nullptr && readable_range(raw, 1) && !IsBadStringPtrA(raw, 128)) {
        const int converted = MultiByteToWideChar(936, 0, raw, -1, text, static_cast<int>(capacity));
        if (converted > 0) {
          return;
        }
      }
    }
  }
  swprintf_s(text, capacity, L"\u5175\u79CD %u", static_cast<unsigned>(class_id));
}

void set_status(EditorState* state, const wchar_t* message) {
  if (state != nullptr && IsWindow(state->status)) {
    SetWindowTextW(state->status, message != nullptr ? message : L"");
  }
}

int selected_class_id(EditorState* state) {
  if (state == nullptr || !IsWindow(state->list)) {
    return -1;
  }
  const int selection = static_cast<int>(SendMessageW(state->list, LB_GETCURSEL, 0, 0));
  if (selection < 0) {
    return -1;
  }
  const LRESULT data = SendMessageW(state->list, LB_GETITEMDATA, static_cast<WPARAM>(selection), 0);
  return data >= 0 && static_cast<size_t>(data) < kClassCount ? static_cast<int>(data) : -1;
}

void populate_class_list(EditorState* state, int selected_id) {
  if (state == nullptr || !IsWindow(state->list)) {
    return;
  }
  SendMessageW(state->list, LB_RESETCONTENT, 0, 0);
  for (size_t class_id = 0; class_id < kClassCount; ++class_id) {
    wchar_t name[96]{};
    wchar_t row[192]{};
    class_name(state, class_id, name, std::size(name));
    swprintf_s(row, L"%02u  %-12ls  [%u]", static_cast<unsigned>(class_id), name,
               static_cast<unsigned>(read_class_range(state, class_id)));
    const LRESULT index = SendMessageW(state->list, LB_ADDSTRING, 0, reinterpret_cast<LPARAM>(row));
    if (index >= 0) {
      SendMessageW(state->list, LB_SETITEMDATA, static_cast<WPARAM>(index), class_id);
    }
  }
  if (selected_id < 0 || static_cast<size_t>(selected_id) >= kClassCount) {
    selected_id = 0;
  }
  SendMessageW(state->list, LB_SETCURSEL, static_cast<WPARAM>(selected_id), 0);
}

void show_selected_range(EditorState* state) {
  const int class_id = selected_class_id(state);
  if (class_id < 0) {
    return;
  }
  wchar_t value[16]{};
  swprintf_s(value, L"%u", static_cast<unsigned>(read_class_range(state, class_id)));
  SetWindowTextW(state->range_edit, value);
  SendMessageW(state->range_edit, EM_SETSEL, 0, -1);
}

bool parse_range(EditorState* state, BYTE* range) {
  wchar_t text[16]{};
  if (GetWindowTextW(state->range_edit, text, static_cast<int>(std::size(text))) <= 0 ||
      !iswdigit(text[0])) {
    return false;
  }
  wchar_t* end = nullptr;
  const unsigned long value = wcstoul(text, &end, 10);
  while (end != nullptr && *end != L'\0' && iswspace(*end)) {
    ++end;
  }
  if (end == nullptr || *end != L'\0' || value > kMaximumRangeShape) {
    return false;
  }
  *range = static_cast<BYTE>(value);
  return true;
}

void apply_selected_range(EditorState* state) {
  const int class_id = selected_class_id(state);
  BYTE range = 0;
  if (class_id < 0 || !parse_range(state, &range)) {
    MessageBoxW(g_editor_window, L"\u8BF7\u8F93\u5165 0 \u5230 31 \u4E4B\u95F4\u7684\u6574\u6570\u3002",
                L"\u7F16\u8F91\u5668", MB_OK | MB_ICONWARNING);
    return;
  }
  if (!write_class_range(state, static_cast<size_t>(class_id), range)) {
    MessageBoxW(g_editor_window, L"\u65E0\u6CD5\u5199\u5165\u6B63\u5728\u8FD0\u884C\u7684\u5175\u79CD\u8868\u3002",
                L"\u7F16\u8F91\u5668", MB_OK | MB_ICONERROR);
    return;
  }
  populate_class_list(state, class_id);
  show_selected_range(state);
  set_status(state, L"\u5DF2\u5E94\u7528\u3002\u91CD\u65B0\u9009\u62E9\u5355\u4F4D\u540E\u5373\u53EF\u770B\u5230\u65B0\u7684\u653B\u51FB\u8303\u56F4\u3002");
}

void restore_selected_range(EditorState* state) {
  const int class_id = selected_class_id(state);
  if (class_id < 0) {
    return;
  }
  if (write_class_range(state, static_cast<size_t>(class_id), state->original_ranges[class_id])) {
    populate_class_list(state, class_id);
    show_selected_range(state);
    set_status(state, L"\u5DF2\u6062\u590D\u8BE5\u5175\u79CD\u6253\u5F00\u7F16\u8F91\u5668\u65F6\u7684\u503C\u3002");
  }
}

void restore_all_ranges(EditorState* state) {
  bool success = true;
  for (size_t class_id = 0; class_id < kClassCount; ++class_id) {
    success = write_class_range(state, class_id, state->original_ranges[class_id]) && success;
  }
  const int selected = selected_class_id(state);
  populate_class_list(state, selected);
  show_selected_range(state);
  set_status(state, success
                         ? L"\u5DF2\u6062\u590D\u6253\u5F00\u7F16\u8F91\u5668\u65F6\u7684\u5168\u90E8\u5175\u79CD\u8303\u56F4\u3002"
                         : L"\u90E8\u5206\u5175\u79CD\u8303\u56F4\u6062\u590D\u5931\u8D25\u3002");
}

HWND create_control(EditorState* state, const wchar_t* class_name_value, const wchar_t* text,
                    DWORD style, int id, int x, int y, int width, int height) {
  (void)state;
  HWND control = CreateWindowExW(
      (style & WS_BORDER) != 0 ? WS_EX_CLIENTEDGE : 0, class_name_value, text, WS_CHILD | WS_VISIBLE | style,
      x, y, width, height, g_editor_window, reinterpret_cast<HMENU>(static_cast<INT_PTR>(id)), g_editor_module,
      nullptr);
  if (control != nullptr) {
    SendMessageW(control, WM_SETFONT, reinterpret_cast<WPARAM>(GetStockObject(DEFAULT_GUI_FONT)), TRUE);
  }
  return control;
}

void create_editor_controls(EditorState* state) {
  create_control(state, L"STATIC", L"\u5175\u79CD", SS_LEFT, -1, 12, 10, 320, 20);
  state->list = create_control(state, L"LISTBOX", L"",
                               WS_BORDER | WS_VSCROLL | WS_TABSTOP | LBS_NOTIFY | LBS_NOINTEGRALHEIGHT,
                               kClassListId, 12, 32, 360, 438);
  create_control(state, L"STATIC", L"\u653B\u51FB\u8303\u56F4\u5F62\u72B6\u7F16\u53F7 (0-31)", SS_LEFT, -1,
                 388, 32, 210, 20);
  state->range_edit = create_control(state, L"EDIT", L"0",
                                     WS_BORDER | WS_TABSTOP | ES_NUMBER | ES_AUTOHSCROLL,
                                     kRangeEditId, 388, 56, 120, 26);
  create_control(state, L"STATIC",
                 L"\u8BF7\u6CE8\u610F\uFF1A\u8FD9\u91CC\u4FEE\u6539\u7684\u662F\u539F\u7248\u76EE\u6807\u5F62\u72B6\u7F16\u53F7\uFF0C"
                 L"\u4E0D\u662F\u7B80\u5355\u534A\u5F84\u3002\n\n"
                 L"\u4FEE\u6539\u4EC5\u4F5C\u7528\u4E8E\u5F53\u524D\u6E38\u620F\u8FDB\u7A0B\uFF0C\u91CD\u65B0\u9009\u62E9\u5355\u4F4D\u540E\u5237\u65B0\u8303\u56F4\u3002\n\n"
                 L"\u7279\u6B8A\u6B66\u5668\u5BF9\u653B\u51FB\u8303\u56F4\u7684\u8986\u76D6\u4ECD\u6309\u539F\u7248\u903B\u8F91\u751F\u6548\u3002",
                 SS_LEFT, -1, 388, 96, 210, 160);
  state->apply = create_control(state, L"BUTTON", L"\u5E94\u7528", WS_TABSTOP | BS_PUSHBUTTON,
                                kApplyButtonId, 388, 268, 96, 30);
  state->restore_selected = create_control(state, L"BUTTON", L"\u6062\u590D\u6240\u9009",
                                            WS_TABSTOP | BS_PUSHBUTTON, kRestoreSelectedButtonId,
                                            492, 268, 106, 30);
  state->restore_all = create_control(state, L"BUTTON", L"\u6062\u590D\u5168\u90E8",
                                      WS_TABSTOP | BS_PUSHBUTTON, kRestoreAllButtonId,
                                      388, 306, 96, 30);
  create_control(state, L"BUTTON", L"\u5173\u95ED", WS_TABSTOP | BS_PUSHBUTTON, kCloseButtonId,
                 492, 306, 106, 30);
  state->status = create_control(state, L"STATIC", L"", SS_LEFT | SS_PATHELLIPSIS, kStatusId,
                                 12, 478, 586, 22);

  if (!state->writable) {
    EnableWindow(state->apply, FALSE);
    EnableWindow(state->restore_selected, FALSE);
    EnableWindow(state->restore_all, FALSE);
    set_status(state, L"\u672A\u68C0\u6D4B\u5230 Ekd5.exe \u5175\u79CD\u8868\uFF0C\u5F53\u524D\u7A97\u53E3\u5904\u4E8E\u53EA\u8BFB\u6A21\u5F0F\u3002");
  } else {
    set_status(state, L"\u9009\u62E9\u4E00\u4E2A\u5175\u79CD\uFF0C\u4FEE\u6539\u8303\u56F4\u5F62\u72B6\u7F16\u53F7\u540E\u70B9\u51FB\u201C\u5E94\u7528\u201D\u3002");
  }
}

EditorState* editor_state(HWND window) {
  return reinterpret_cast<EditorState*>(GetWindowLongPtrW(window, GWLP_USERDATA));
}

LRESULT CALLBACK editor_window_proc(HWND window, UINT message, WPARAM wparam, LPARAM lparam) {
  EditorState* state = editor_state(window);
  switch (message) {
    case WM_NCCREATE: {
      const auto* create = reinterpret_cast<const CREATESTRUCTW*>(lparam);
      SetWindowLongPtrW(window, GWLP_USERDATA, reinterpret_cast<LONG_PTR>(create->lpCreateParams));
      return TRUE;
    }
    case WM_CREATE: {
      state = reinterpret_cast<EditorState*>(reinterpret_cast<const CREATESTRUCTW*>(lparam)->lpCreateParams);
      g_editor_window = window;
      create_editor_controls(state);
      for (size_t class_id = 0; class_id < kClassCount; ++class_id) {
        state->original_ranges[class_id] = read_class_range(state, class_id);
      }
      populate_class_list(state, 0);
      show_selected_range(state);
      return 0;
    }
    case WM_COMMAND: {
      const UINT command = LOWORD(wparam);
      const UINT notification = HIWORD(wparam);
      if (state == nullptr) {
        break;
      }
      if (command == kClassListId) {
        if (notification == LBN_SELCHANGE) {
          show_selected_range(state);
          return 0;
        }
        break;
      }
      if (notification != 0) {
        break;
      }
      switch (command) {
        case kApplyButtonId:
          apply_selected_range(state);
          return 0;
        case kRestoreSelectedButtonId:
          restore_selected_range(state);
          return 0;
        case kRestoreAllButtonId:
          restore_all_ranges(state);
          return 0;
        case kCloseButtonId:
          DestroyWindow(window);
          return 0;
        default:
          break;
      }
      break;
    }
    case WM_CLOSE:
      DestroyWindow(window);
      return 0;
    case WM_NCDESTROY:
      if (g_editor_window == window) {
        g_editor_window = nullptr;
      }
      delete state;
      SetWindowLongPtrW(window, GWLP_USERDATA, 0);
      break;
    default:
      break;
  }
  return DefWindowProcW(window, message, wparam, lparam);
}

}  // namespace

void show_class_range_editor(HWND owner, HINSTANCE module) {
  if (g_editor_window != nullptr && IsWindow(g_editor_window)) {
    ShowWindow(g_editor_window, SW_SHOWNORMAL);
    SetForegroundWindow(g_editor_window);
    return;
  }

  g_editor_module = module;
  if (!g_editor_class_registered) {
    WNDCLASSEXW window_class{};
    window_class.cbSize = sizeof(window_class);
    window_class.lpfnWndProc = &editor_window_proc;
    window_class.hInstance = module;
    window_class.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    window_class.hIcon = LoadIconW(nullptr, IDI_APPLICATION);
    window_class.hbrBackground = reinterpret_cast<HBRUSH>(COLOR_BTNFACE + 1);
    window_class.lpszClassName = kEditorWindowClass;
    if (RegisterClassExW(&window_class) == 0 && GetLastError() != ERROR_CLASS_ALREADY_EXISTS) {
      return;
    }
    g_editor_class_registered = true;
  }

  auto* state = new (std::nothrow) EditorState{};
  if (state == nullptr) {
    return;
  }
  const HMODULE game = GetModuleHandleW(L"Ekd5.exe");
  state->image_base = reinterpret_cast<uintptr_t>(game);
  state->writable = game != nullptr;

  int x = CW_USEDEFAULT;
  int y = CW_USEDEFAULT;
  RECT owner_rect{};
  if (owner != nullptr && GetWindowRect(owner, &owner_rect)) {
    x = owner_rect.left + ((owner_rect.right - owner_rect.left) - 620) / 2;
    y = owner_rect.top + ((owner_rect.bottom - owner_rect.top) - 540) / 2;
  }

  HWND window = CreateWindowExW(
      WS_EX_DLGMODALFRAME, kEditorWindowClass, L"\u7F16\u8F91\u5668 - \u5175\u79CD\u653B\u51FB\u8303\u56F4",
      WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU, x, y, 620, 540, owner, nullptr, module, state);
  if (window == nullptr) {
    delete state;
    return;
  }
  g_editor_window = window;
  ShowWindow(window, SW_SHOWNORMAL);
  UpdateWindow(window);
}
