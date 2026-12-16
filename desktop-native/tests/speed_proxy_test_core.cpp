#include <windows.h>

namespace {

volatile LONG g_save_calls = 0;
volatile LONG g_dummy_calls = 0;

}  // namespace

extern "C" __declspec(dllexport) void __cdecl ASave() {
  InterlockedIncrement(&g_save_calls);
}

extern "C" __declspec(dllexport) void __cdecl dummy() {
  InterlockedIncrement(&g_dummy_calls);
}

extern "C" __declspec(dllexport) LONG __cdecl AsaveCallCount() {
  return InterlockedCompareExchange(&g_save_calls, 0, 0);
}

extern "C" __declspec(dllexport) LONG __cdecl DummyCallCount() {
  return InterlockedCompareExchange(&g_dummy_calls, 0, 0);
}

BOOL WINAPI DllMain(HINSTANCE, DWORD, LPVOID) {
  return TRUE;
}
