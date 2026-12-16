#include <windows.h>
#include <intrin.h>

namespace {

volatile LONG g_save_calls = 0;
volatile LONG g_dummy_calls = 0;
volatile DWORD g_save_flags = 0;
volatile DWORD g_dummy_flags = 0;

}  // namespace

extern "C" __declspec(dllexport) void __cdecl ASave() {
  g_save_flags = static_cast<DWORD>(__readeflags());
  InterlockedIncrement(&g_save_calls);
}

extern "C" __declspec(dllexport) void __cdecl dummy() {
  g_dummy_flags = static_cast<DWORD>(__readeflags());
  InterlockedIncrement(&g_dummy_calls);
}

extern "C" __declspec(dllexport) LONG __cdecl AsaveCallCount() {
  const LONG count = InterlockedCompareExchange(&g_save_calls, 0, 0);
  return count | ((g_save_flags & 0x40) != 0 ? 0x40000000 : 0);
}

extern "C" __declspec(dllexport) LONG __cdecl DummyCallCount() {
  const LONG count = InterlockedCompareExchange(&g_dummy_calls, 0, 0);
  return count | ((g_dummy_flags & 0x40) != 0 ? 0x40000000 : 0);
}

EXTERN_C __declspec(dllexport) DWORD __cdecl AsaveLastFlags() {
  return g_save_flags;
}

EXTERN_C __declspec(dllexport) DWORD __cdecl DummyLastFlags() {
  return g_dummy_flags;
}

BOOL WINAPI DllMain(HINSTANCE, DWORD, LPVOID) {
  return TRUE;
}
