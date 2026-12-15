#pragma once

#include <cstdint>
#include <string_view>

namespace caocao::native {

enum class FunctionSourceState : std::uint8_t {
  untranslated,
  assembly_source,
  cxx_source,
  verified,
};

struct NativeFunctionRecord {
  std::uint32_t image_base_address;
  std::uint32_t byte_count;
  std::string_view name;
  FunctionSourceState source_state;
};

}  // namespace caocao::native

