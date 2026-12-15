#include <native/application.hpp>

#include <windows.h>

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE, PWSTR, int show_command) {
  return caocao::native::run_application(instance, show_command);
}

