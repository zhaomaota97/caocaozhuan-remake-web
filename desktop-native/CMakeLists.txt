cmake_minimum_required(VERSION 3.24)
project(caocaozhuan_desktop LANGUAGES CXX RC)
find_package(Python3 REQUIRED COMPONENTS Interpreter)

set(SHARED_GAME_CORE ${CMAKE_CURRENT_SOURCE_DIR}/../shared/game_core)

if(NOT WIN32)
  message(FATAL_ERROR [[The desktop reconstruction targets Win32 only.]])
endif()

if(NOT CMAKE_SIZEOF_VOID_P EQUAL 4)
  message(FATAL_ERROR [[Configure with a 32-bit MSVC generator; the native ABI is x86.]])
endif()

add_executable(caocao_desktop WIN32
  src/main.cpp
  src/app/application.cpp
  ${SHARED_GAME_CORE}/src/startup_application.cpp
  ${SHARED_GAME_CORE}/src/story_runtime.cpp
)

add_library(AutoDLLProxy SHARED
  src/extensions/auto_dll_proxy.cpp
  src/extensions/class_editor.cpp
)

add_library(AutoDLLProxyTestCore SHARED
  tests/speed_proxy_test_core.cpp
)

add_executable(AutoDLLProxyTest
  tests/speed_proxy_host.cpp
)

add_custom_command(TARGET caocao_desktop POST_BUILD
  COMMAND ${Python3_EXECUTABLE} ${CMAKE_CURRENT_SOURCE_DIR}/tools/patch_pe_baseline.py $<TARGET_FILE:caocao_desktop>
  COMMENT [[Apply shipped PE header baseline]]
)

target_include_directories(caocao_desktop PRIVATE include ${SHARED_GAME_CORE}/include)
target_compile_features(caocao_desktop PRIVATE cxx_std_20)
target_compile_definitions(caocao_desktop PRIVATE UNICODE _UNICODE WIN32_LEAN_AND_MEAN NOMINMAX)

set_target_properties(AutoDLLProxy PROPERTIES
  OUTPUT_NAME AutoDLL
  PREFIX ""
  SUFFIX ".dll"
)
set_target_properties(AutoDLLProxyTestCore PROPERTIES OUTPUT_NAME AutoDLLCore)
target_compile_definitions(AutoDLLProxy PRIVATE UNICODE _UNICODE WIN32_LEAN_AND_MEAN NOMINMAX)
target_compile_definitions(AutoDLLProxyTestCore PRIVATE UNICODE _UNICODE WIN32_LEAN_AND_MEAN NOMINMAX)
target_compile_definitions(AutoDLLProxyTest PRIVATE UNICODE _UNICODE WIN32_LEAN_AND_MEAN NOMINMAX)
target_link_libraries(AutoDLLProxy PRIVATE psapi)

if(MSVC)
  target_compile_options(caocao_desktop PRIVATE /W4 /permissive- /Zc:__cplusplus /arch:IA32 /fp:precise)
  target_link_options(caocao_desktop PRIVATE /SUBSYSTEM:WINDOWS,4.0 /MACHINE:X86 /DYNAMICBASE:NO /NXCOMPAT:NO /STACK:2097152,4096)
  set_property(TARGET caocao_desktop PROPERTY MSVC_RUNTIME_LIBRARY MultiThreaded$<$<CONFIG:Debug>:Debug>)
  target_compile_options(AutoDLLProxy PRIVATE /W4 /permissive- /Zc:__cplusplus /arch:IA32 /fp:precise)
  target_compile_options(AutoDLLProxyTestCore PRIVATE /W4 /permissive- /Zc:__cplusplus /arch:IA32 /fp:precise)
  target_compile_options(AutoDLLProxyTest PRIVATE /W4 /permissive- /Zc:__cplusplus /arch:IA32 /fp:precise)
  target_link_options(AutoDLLProxy PRIVATE /MACHINE:X86 /DYNAMICBASE:NO /NXCOMPAT:NO)
  target_link_options(AutoDLLProxyTestCore PRIVATE /MACHINE:X86 /DYNAMICBASE:NO /NXCOMPAT:NO)
  target_link_options(AutoDLLProxyTest PRIVATE /MACHINE:X86 /DYNAMICBASE:NO /NXCOMPAT:NO)
  set_property(TARGET AutoDLLProxy PROPERTY MSVC_RUNTIME_LIBRARY MultiThreaded$<$<CONFIG:Debug>:Debug>)
  set_property(TARGET AutoDLLProxyTestCore PROPERTY MSVC_RUNTIME_LIBRARY MultiThreaded$<$<CONFIG:Debug>:Debug>)
  set_property(TARGET AutoDLLProxyTest PROPERTY MSVC_RUNTIME_LIBRARY MultiThreaded$<$<CONFIG:Debug>:Debug>)
endif()

enable_testing()
add_test(NAME pe_baseline
  COMMAND ${Python3_EXECUTABLE} ${CMAKE_CURRENT_SOURCE_DIR}/tools/verify_pe_baseline.py $<TARGET_FILE:caocao_desktop>)
add_test(NAME source_isolation
  COMMAND ${Python3_EXECUTABLE} ${CMAKE_CURRENT_SOURCE_DIR}/tools/verify_source_isolation.py)

