#pragma once

#include <windows.h>

namespace caocao::native {

[[nodiscard]] int run_application(HINSTANCE instance, int show_command) noexcept;

}  // namespace caocao::native

