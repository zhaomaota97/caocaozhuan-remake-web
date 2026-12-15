#include <native/application.hpp>

#include <cstdlib>

namespace caocao::native {

int run_application(HINSTANCE, int) noexcept {
  // Toolchain/bootstrap boundary only. Game startup will replace this once the
  // original entry path and message-pump records have been reconstructed.
  return EXIT_FAILURE;
}

}  // namespace caocao::native

