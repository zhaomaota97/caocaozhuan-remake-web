export default {
  contracts: [
    {
      id: 'cdecl-format-tail-argument',
      callingConvention: 'cdecl',
      extraArguments: ['format-pointer-and-varargs-tail'],
      addresses: ['42f699'],
      reason:
        '0x42F699 uses its declared mode argument and reads the following '+
        'stack word as the 0x42F190 format pointer. Remaining stack words are '+
        'that format\'s varargs; the browser keeps them in one typed tail.',
      evidence: [
        'docs/native-main/pseudocode/0042f190.c',
        'docs/reverse-engineering/autodll-asave-state-machine.md',
        'docs/native-main/pseudocode/0042f699.c',
        'Ekd5.exe call-site disassembly: 0x41FBAA, 0x421C5B, 0x42C1D9, ' +
        '0x44E7F1, 0x44ED7B, 0x44EF0E, 0x459C2E'
      ]
    }
  ]
};
