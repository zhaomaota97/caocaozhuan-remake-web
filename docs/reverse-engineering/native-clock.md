# Native elapsed clock

- `0x47EB97` is `floor(GetTickCount() / 50)`.
- `0x42C4AC` stores that native tick in the elapsed-timer dword.
- `0x42C4BB` returns `currentTick - storedTick` with the native 32-bit
  subtraction result.

The host supplies milliseconds through the `0x47EB97` boundary; game-side
timing remains in 50 ms native ticks.
