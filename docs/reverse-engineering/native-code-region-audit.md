# Native executable code-region audit

This report compares the Ghidra function ledger with file-backed bytes in
executable PE sections. Unassigned ranges and entries are candidates only;
they are not yet claimed as native functions.

- Target SHA-256: `199b1b67cf966ead46c49b430b9aab84bdc7d4f0e8dfa8e0ebeec5da280b01e0`
- Ghidra functions: 2749
- File-backed executable bytes: 544256
- Bytes assigned to Ghidra functions: 528506
- Unassigned bytes: 15750
- Ledger coverage: 97.1061%
- Unassigned ranges: 763 (299 contain non-fill bytes)
- Classifications: code-candidate=181, fill=464, pointer-table=88, unknown=30
- Distinct entry candidates in code-candidate gaps: 262

## Sections

| Section | Start | File-backed bytes | Covered | Unassigned | Coverage |
|---|---:|---:|---:|---:|---:|
| .text | 0x00401000 | 544256 | 528506 | 15750 | 97.1061% |

## Code-candidate gaps

| Address | Bytes | Preview | Prologues | Direct xrefs | Pointer xrefs | Previous function |
|---|---:|---|---:|---:|---:|---|
| 0x00405702 | 66 | `6a 46 40 00 08 48 40 00 31 49 40 00 bc 4c 40 00` | 0 | 1 | 0 | FUN_004044e9 +0 |
| 0x0040d5ea | 57 | `bf d5 40 00 c5 d5 40 00 cb d5 40 00 cb d5 40 00` | 0 | 0 | 1 | FUN_0040d51b +0 |
| 0x0040ea03 | 110 | `80 e9 40 00 08 e8 40 00 0d e7 40 00 d1 e7 40 00` | 2 | 0 | 0 | FUN_0040e56b +0 |
| 0x00419484 | 165 | `02 00 00 a1 58 b4 48 00 89 45 f8 c6 85 f0 fe ff` | 1 | 0 | 0 | fcn.0041947e +0 |
| 0x0041c22b | 53 | `b1 c1 41 00 cb c1 41 00 e5 c1 41 00 ff c1 41 00` | 0 | 2 | 0 | FUN_0041c069 +0 |
| 0x0041dd19 | 55 | `88 dc 41 00 96 dc 41 00 a0 dc 41 00 aa dc 41 00` | 0 | 0 | 1 | FUN_0041dc43 +0 |
| 0x004203c2 | 96 | `24 ff 41 00 59 ff 41 00 87 ff 41 00 a2 00 42 00` | 0 | 0 | 1 | FUN_0041fec9 +0 |
| 0x00420c68 | 74 | `03 0c 42 00 10 0c 42 00 1d 0c 42 00 43 0c 42 00` | 0 | 0 | 1 | FUN_00420bbd +0 |
| 0x00420ddb | 74 | `10 0d 42 00 21 0d 42 00 32 0d 42 00 5a 0d 42 00` | 0 | 0 | 1 | FUN_00420cb2 +0 |
| 0x00420eba | 65 | `77 0e 42 00 6b 0e 42 00 83 0e 42 00 8f 0e 42 00` | 0 | 0 | 1 | FUN_00420e25 +0 |
| 0x00421796 | 105 | `2f 16 42 00 35 16 42 00 3b 16 42 00 41 16 42 00` | 0 | 1 | 1 | FUN_004214bf +0 |
| 0x00421e70 | 148 | `5b 1d 42 00 79 1d 42 00 73 1d 42 00 61 1d 42 00` | 0 | 0 | 1 | FUN_00421ce5 +0 |
| 0x00422dc8 | 325 | `8b 29 42 00 be 26 42 00 e2 26 42 00 06 27 42 00` | 0 | 2 | 0 | FUN_004224a8 +0 |
| 0x0042caf4 | 121 | `e4 c9 42 00 08 ca 42 00 08 ca 42 00 4b ca 42 00` | 0 | 0 | 1 | FUN_0042c8b0 +0 |
| 0x0043a148 | 172 | `cc 97 43 00 cc 97 43 00 cc 97 43 00 27 9d 43 00` | 0 | 0 | 2 | FUN_004395ae +0 |
| 0x0043bb6b | 224 | `14 ba 43 00 19 ba 43 00 67 ba 43 00 7e ba 43 00` | 0 | 0 | 1 | FUN_0043b73f +0 |
| 0x0043c35c | 210 | `c5 c0 43 00 ce c0 43 00 bc c0 43 00 c5 c0 43 00` | 1 | 0 | 1 | FUN_0043bfaa +0 |
| 0x0043c6f6 | 66 | `51 c6 43 00 9b c5 43 00 fb c5 43 00 9b c5 43 00` | 0 | 0 | 1 | FUN_0043c548 +0 |
| 0x0043f47c | 87 | `07 f4 43 00 22 f4 43 00 19 f4 43 00 10 f4 43 00` | 0 | 0 | 2 | FUN_0043f38b +0 |
| 0x0044012f | 43 | `18 01 44 00 18 01 44 00 18 01 44 00 18 01 44 00` | 0 | 0 | 1 | FUN_004400e1 +0 |
| 0x00449be0 | 86 | `d3 9b 44 00 d3 9b 44 00 d3 9b 44 00 d3 9b 44 00` | 0 | 0 | 1 | FUN_00449bac +0 |
| 0x00455c81 | 49 | `73 5c 45 00 73 5c 45 00 73 5c 45 00 73 5c 45 00` | 0 | 0 | 1 | FUN_00455c3a +0 |
| 0x0045f538 | 280 | `5e f4 45 00 79 f4 45 00 bd f4 45 00 06 f5 45 00` | 0 | 1 | 0 | FUN_0045f427 +0 |
| 0x00462323 | 131 | `4b 22 46 00 ad 22 46 00 4b 22 46 00 ad 22 46 00` | 0 | 0 | 1 | FUN_004621bb +0 |
| 0x0046c358 | 226 | `6c c2 46 00 a3 c1 46 00 cc c1 46 00 1c c2 46 00` | 0 | 0 | 1 | FUN_0046c065 +0 |
| 0x004703c3 | 50 | `ce 02 47 00 a4 02 47 00 4b 03 47 00 a4 02 47 00` | 0 | 0 | 1 | FUN_0047026d +0 |
| 0x00471923 | 94 | `7b 16 47 00 84 16 47 00 a4 16 47 00 7b 16 47 00` | 0 | 0 | 2 | FUN_004715ba +0 |
| 0x004779ca | 274 | `e8 77 47 00 99 78 47 00 b2 78 47 00 13 79 47 00` | 0 | 5 | 1 | FUN_00477794 +0 |
| 0x0047f33d | 1 | `c3` | 0 | 1 | 0 | FUN_0047f304 +0 |
| 0x00480593 | 13 | `ff 05 f4 cb 4b 00 c3 e9 00 00 00 00 c3` | 1 | 0 | 1 | FUN_00480580 +0 |
| 0x00480620 | 24 | `e9 00 00 00 00 c3 e9 00 00 00 00 c3 e9 00 00 00` | 4 | 0 | 4 | FUN_0048061d +0 |
| 0x004807df | 17 | `e9 00 00 00 00 c7 05 00 cc 4b 00 54 77 48 00 c3` | 1 | 0 | 1 | FUN_00480788 +0 |
| 0x00480a88 | 168 | `89 44 8f 1c 8b 44 8e 18 89 44 8f 18 8b 44 8e 14` | 0 | 0 | 11 | FUN_004807f0 +0 |
| 0x00480f10 | 34 | `8b 4c 24 04 f7 41 04 06 00 00 00 b8 01 00 00 00` | 0 | 1 | 0 | __global_unwind2 +0 |
| 0x00481115 | 75 | `90 90 90 90 90 90 90 90 90 90 90 68 80 00 00 00` | 0 | 0 | 1 | FUN_00481100 +0 |
| 0x004814af | 9 | `8b 5d 0c 8b 7d 08 8b 75 e4` | 0 | 0 | 1 | FUN_00481440 +0 |
| 0x00481553 | 6 | `8b 7d 0c 8b 75 08` | 0 | 0 | 1 | FUN_004814e0 +0 |
| 0x00481740 | 16 | `6a 19 e8 39 02 00 00 83 c4 04 c3 90 90 90 90 90` | 0 | 3 | 1 | FUN_00481720 +0 |
| 0x004819a6 | 10 | `83 c4 04 c3 90 90 90 90 90 90` | 0 | 1 | 0 | __amsg_exit +0 |
| 0x00481c78 | 168 | `89 44 8f 1c 8b 44 8e 18 89 44 8f 18 8b 44 8e 14` | 0 | 1 | 11 | FUN_004819e0 +0 |
| 0x004821fa | 54 | `ff ff ff 8b 7d 10 8b 5d 08 8b 75 e4 8b 57 08 8b` | 0 | 1 | 0 | FUN_00482170 +0 |
| 0x00482389 | 65 | `8b 4d ec 51 e8 9e 00 00 00 83 c4 04 c3 8b 65 e8` | 0 | 0 | 3 | FUN_004822e0 +0 |
| 0x004826d2 | 30 | `ff ff 8b 4d f0 64 89 0d 00 00 00 00 5f 5e 5b 8b` | 0 | 1 | 0 | FUN_00482670 +0 |
| 0x0048298a | 150 | `90 90 90 90 90 90 56 8b 74 24 08 8b 06 81 38 63` | 0 | 0 | 3 | FUN_00482940 +0 |
| 0x00482bfb | 202 | `90 90 90 90 90 56 43 32 30 58 43 30 30 55 8b ec` | 1 | 0 | 0 | FUN_00482bc0 +0 |
| 0x00483768 | 40 | `4d 37 48 00 53 37 48 00 59 37 48 00 5f 37 48 00` | 0 | 1 | 0 | FUN_00483730 +0 |
| 0x00484da0 | 64 | `ff 5b c3 90 83 4c 48 00 b7 4c 48 00 b7 4c 48 00` | 0 | 1 | 1 | FUN_00484c60 +0 |
| 0x00484ee9 | 10 | `b8 68 7b 48 00 e9 4d bd ff ff` | 1 | 0 | 1 | Unwind@00484ee0 +0 |
| 0x00484eff | 20 | `b8 90 7b 48 00 e9 37 bd ff ff b8 b8 7b 48 00 e9` | 2 | 0 | 0 | Unwind@00484ef3 +0 |
| 0x00484f1e | 34 | `b8 10 7c 48 00 e9 18 bd ff ff b8 38 7c 48 00 e9` | 2 | 0 | 1 | Unwind@00484f13 +0 |
| 0x00484f4c | 20 | `b8 90 7c 48 00 e9 ea bc ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00484f40 +0 |
| 0x00484f6c | 20 | `b8 b8 7c 48 00 e9 ca bc ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00484f60 +0 |
| 0x00484f8c | 10 | `b8 e0 7c 48 00 e9 aa bc ff ff` | 1 | 0 | 0 | Unwind@00484f80 +0 |
| 0x00484fa2 | 14 | `b8 08 7d 48 00 e9 94 bc ff ff cc cc cc cc` | 1 | 0 | 0 | Unwind@00484f96 +0 |
| 0x00484fbc | 20 | `b8 30 7d 48 00 e9 7a bc ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00484fb0 +0 |
| 0x00484fd9 | 10 | `b8 58 7d 48 00 e9 5d bc ff ff` | 1 | 0 | 0 | Unwind@00484fd0 +0 |
| 0x00484fef | 10 | `b8 80 7d 48 00 e9 47 bc ff ff` | 1 | 0 | 0 | Unwind@00484fe3 +0 |
| 0x00485002 | 14 | `b8 a8 7d 48 00 e9 34 bc ff ff cc cc cc cc` | 1 | 0 | 1 | Unwind@00484ff9 +0 |
| 0x00485019 | 10 | `b8 d0 7d 48 00 e9 1d bc ff ff` | 1 | 0 | 0 | Unwind@00485010 +0 |
| 0x0048502f | 17 | `b8 f8 7d 48 00 e9 07 bc ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00485023 +0 |
| 0x00485049 | 23 | `b8 20 7e 48 00 e9 ed bb ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00485040 +0 |
| 0x00485069 | 23 | `b8 48 7e 48 00 e9 cd bb ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00485060 +0 |
| 0x0048508c | 20 | `b8 70 7e 48 00 e9 aa bb ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00485080 +0 |
| 0x004850ac | 20 | `b8 98 7e 48 00 e9 8a bb ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@004850a0 +0 |
| 0x004850c9 | 23 | `b8 c0 7e 48 00 e9 6d bb ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@004850c0 +0 |
| 0x004850e9 | 23 | `b8 e8 7e 48 00 e9 4d bb ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@004850e0 +0 |
| 0x0048510c | 20 | `b8 10 7f 48 00 e9 2a bb ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00485100 +0 |
| 0x00485129 | 10 | `b8 38 7f 48 00 e9 0d bb ff ff` | 1 | 0 | 0 | Unwind@00485120 +0 |
| 0x0048513c | 10 | `b8 60 7f 48 00 e9 fa ba ff ff` | 1 | 0 | 0 | Unwind@00485133 +0 |
| 0x0048514f | 17 | `b8 88 7f 48 00 e9 e7 ba ff ff cc cc cc cc cc cc` | 1 | 0 | 1 | Unwind@00485146 +0 |
| 0x00485169 | 23 | `b8 b0 7f 48 00 e9 cd ba ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00485160 +0 |
| 0x00485189 | 10 | `b8 d8 7f 48 00 e9 ad ba ff ff` | 1 | 0 | 0 | Unwind@00485180 +0 |
| 0x0048519c | 10 | `b8 00 80 48 00 e9 9a ba ff ff` | 1 | 0 | 0 | Unwind@00485193 +0 |
| 0x004851b2 | 10 | `b8 28 80 48 00 e9 84 ba ff ff` | 1 | 0 | 0 | Unwind@004851a6 +0 |
| 0x004851c8 | 10 | `b8 50 80 48 00 e9 6e ba ff ff` | 1 | 0 | 1 | Unwind@004851bc +0 |
| 0x004851db | 10 | `b8 78 80 48 00 e9 5b ba ff ff` | 1 | 0 | 0 | Unwind@004851d2 +0 |
| 0x004851ee | 10 | `b8 a0 80 48 00 e9 48 ba ff ff` | 1 | 0 | 1 | Unwind@004851e5 +0 |
| 0x00485201 | 10 | `b8 c8 80 48 00 e9 35 ba ff ff` | 1 | 0 | 1 | Unwind@004851f8 +0 |
| 0x00485217 | 25 | `b8 f0 80 48 00 e9 1f ba ff ff cc cc cc cc cc cc` | 1 | 1 | 1 | Unwind@0048520b +0 |
| 0x0048523c | 10 | `b8 18 81 48 00 e9 fa b9 ff ff` | 1 | 0 | 1 | Unwind@00485230 +0 |
| 0x00485252 | 14 | `b8 40 81 48 00 e9 e4 b9 ff ff cc cc cc cc` | 1 | 0 | 0 | Unwind@00485246 +0 |
| 0x0048526c | 20 | `b8 68 81 48 00 e9 ca b9 ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@00485260 +0 |
| 0x0048528c | 10 | `b8 90 81 48 00 e9 aa b9 ff ff` | 1 | 0 | 1 | Unwind@00485280 +0 |
| 0x004852a2 | 14 | `b8 b8 81 48 00 e9 94 b9 ff ff cc cc cc cc` | 1 | 0 | 0 | Unwind@00485296 +0 |
| 0x004852bc | 10 | `b8 e0 81 48 00 e9 7a b9 ff ff` | 1 | 0 | 1 | Unwind@004852b0 +0 |
| 0x004852d2 | 14 | `b8 08 82 48 00 e9 64 b9 ff ff cc cc cc cc` | 1 | 0 | 0 | Unwind@004852c6 +0 |
| 0x004852ec | 10 | `b8 30 82 48 00 e9 4a b9 ff ff` | 1 | 0 | 1 | Unwind@004852e0 +0 |
| 0x0048530b | 10 | `b8 58 82 48 00 e9 2b b9 ff ff` | 1 | 0 | 0 | Unwind@00485302 +0 |
| 0x00485321 | 10 | `b8 88 82 48 00 e9 15 b9 ff ff` | 1 | 0 | 0 | Unwind@00485315 +0 |
| 0x00485337 | 10 | `b8 b0 82 48 00 e9 ff b8 ff ff` | 1 | 0 | 0 | Unwind@0048532b +0 |
| 0x0048534d | 19 | `b8 d8 82 48 00 e9 e9 b8 ff ff cc cc cc cc cc cc` | 2 | 0 | 1 | Unwind@00485341 +0 |
| 0x00485375 | 11 | `b8 00 83 48 00 e9 c1 b8 ff ff cc` | 1 | 0 | 0 | Unwind@0048536c +0 |
| 0x00485395 | 10 | `b8 30 83 48 00 e9 a1 b8 ff ff` | 1 | 0 | 0 | Unwind@0048538c +0 |
| 0x004853ab | 21 | `b8 60 83 48 00 e9 8b b8 ff ff cc cc cc cc cc cc` | 1 | 0 | 1 | Unwind@0048539f +0 |
| 0x004853cc | 10 | `b8 88 83 48 00 e9 6a b8 ff ff` | 1 | 0 | 0 | Unwind@004853c0 +0 |
| 0x004853e2 | 14 | `b8 b0 83 48 00 e9 54 b8 ff ff cc cc cc cc` | 1 | 0 | 0 | Unwind@004853d6 +0 |
| 0x004853f9 | 23 | `b8 d8 83 48 00 e9 3d b8 ff ff cc cc cc cc cc cc` | 1 | 0 | 0 | Unwind@004853f0 +0 |
| 0x00485419 | 23 | `b8 00 84 48 00 e9 1d b8 ff ff cc cc cc cc cc cc` | 1 | 1 | 0 | Unwind@00485410 +0 |
| 0x0048543c | 10 | `b8 28 84 48 00 e9 fa b7 ff ff` | 1 | 0 | 0 | Unwind@00485430 +0 |
| 0x00485452 | 14 | `b8 50 84 48 00 e9 e4 b7 ff ff cc cc cc cc` | 1 | 0 | 1 | Unwind@00485446 +0 |

## Non-fill gaps by classification

| Classification | Count |
|---|---:|
| code-candidate | 181 |
| fill | 464 |
| pointer-table | 88 |
| unknown | 30 |

The ledger can still omit functions reached only through indirect control flow,
misclassified data, runtime tables, or code that Ghidra assigned to an adjacent
function body. Conversely, non-fill gaps may be alignment, embedded data, or
unreachable code. Resolving each candidate requires disassembly and native probes.
