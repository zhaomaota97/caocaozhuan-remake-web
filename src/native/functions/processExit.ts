import {defineNativeFunction} from '../registry';
import {
  nativeCrtExit480538,type NativeCrtExitHost,
  type NativeCrtExitState
} from './crtMemory';
import {
  nativeClearGlobalBitmapStores42b57d,
  nativeRequestProcessExit,type NativeGlobalBitmapStorageHost,
  type NativeProcessExitState
} from './gdiWrappers';
import {
  nativeShowErrorMessage,type NativeMessageBoxHost
} from './nativeMessages';
import {
  nativeInitializeSelectedSurface,type NativeSelectedSurfaceInitializeHost
} from './surfaceBlit';
import type {
  NativeFormatArgument
} from './textFormat';
import {
  type NativeGraphicsSurfaceState
} from './windowSurfaceState';
import type {NativeSurfaceDrawState} from './windowDrawingState';
import {
  nativeCleanupWindowGraphics,type NativeGraphicsCleanupHost,
  type NativeGraphicsCleanupState
} from './windowMessages';

/** GBK bytes at 0x48C778, including `%s` and the embedded newline. */
export const NATIVE_MEMORY_EXHAUSTED_FORMAT=Uint8Array.from([
  0xc0,0xa9,0xb3,0xe4,0xc4,0xda,0xb4,0xe6,0xb2,0xbb,0xd7,0xe3,0x28,
  0x25,0x73,0x29,0xa1,0xa3,0x0a,0xd5,0xe2,0xb8,0xf6,0xd3,0xce,0xcf,
  0xb7,0xd0,0xe8,0xd2,0xaa,0xa3,0xb1,0xa3,0xb6,0xa3,0xcd,0xa3,0xc2,
  0xd2,0xd4,0xc9,0xcf,0xb5,0xc4,0xc0,0xa9,0xb3,0xe4,0xc4,0xda,0xb4,
  0xe6,0xa1,0xa3
]);

export interface NativeFatalExitState {
  surface:NativeGraphicsSurfaceState;
  drawing:NativeSurfaceDrawState;
  crtExit:NativeCrtExitState;
  cleanup:NativeGraphicsCleanupState;
  process:NativeProcessExitState;
}

export interface NativeFatalExitHost
  extends NativeMessageBoxHost,NativeSelectedSurfaceInitializeHost,
    NativeGlobalBitmapStorageHost,NativeCrtExitHost,
    NativeGraphicsCleanupHost {}

/**
 * Original 0x42B540 fatal-exit controller.
 *
 * The native function receives the `%s` argument on the stack even though
 * Ghidra prints a void signature. The message, selected-surface refresh,
 * global bitmap releases, CRT teardown, graphics cleanup and final process
 * exit are retained in their original order.
 */
export const nativeFatalExit42b540=defineNativeFunction(
  {
    address:'0x0042B540',name:'FUN_0042b540',
    evidence:'docs/native-main/pseudocode/0042b540.c; Ekd5.exe:0x42B540'
  },
  (
    argument:NativeFormatArgument,state:NativeFatalExitState,
    host:NativeFatalExitHost
  ):void=>{
    nativeShowErrorMessage(
      NATIVE_MEMORY_EXHAUSTED_FORMAT,[argument],host
    );
    nativeInitializeSelectedSurface(
      state.surface,state.drawing,host
    );
    nativeClearGlobalBitmapStores42b57d(host);
    nativeCrtExit480538(state.crtExit,0,1,host);
    nativeCleanupWindowGraphics(state.cleanup,host);
    nativeRequestProcessExit(state.process,0,host);
  }
);
