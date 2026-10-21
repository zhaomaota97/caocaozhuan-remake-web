# Native unit information dialog port

The Web unit information dialog is populated from the native character and
actor records:

- name: `0x407757`, filtering ASCII digits and copying at most 15 bytes;
- actor slot: `0x477ADC`, requiring runtime mode 3, nonempty actor status at
  `+0x0C`, and a matching unit id;
- class label: the original `0x48BEA8` pointer table exported in
  `data/mappings/native-class-names.json`;
- level and experience: character bytes `+0x2C` and `+0x2D`;
- portrait index: `0x4075A7`;
- affiliation code: actor byte `+0x05`, normalized to zero outside `0..3`.

The browser modal displays these native values alongside the already migrated
HP/MP, five combat attributes, coordinates and three equipments slots. The
portrait is rendered from the captured 64x80 `FACE.E5` bank. The active palette
follows the battle scene path `0x44D092`: `SPALET.e5` entry `state.mapId`,
falling back to the captured `PMPALET.e5` entry 0 only when that entry is
unavailable.

Opening and closing are host behavior. The native dialog control geometry and
font rasterization are not claimed to be pixel-identical yet. Transient
palette changes driven by separate story/menu controllers remain open.
