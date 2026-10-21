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

The browser modal now paints the controls from dialog resource `166` and child
pages `178/179/200/205/284` rather than using free-form panels. The five tabs
come from `0x478F7B`; `0x4790DA` selects the matching child dialog. Group boxes,
labels, edit/static rectangles and buttons use the measured dialog bases from
the executable. Multi-line tab placement follows the native
`TCS_MULTILINE|TCS_OWNERDRAWFIXED` style.

The filled values include the native name, affiliation label, class, level,
experience, HP/MP, money, portrait, strategy list and equipment/ability pages.
The portrait is rendered from the captured 64x80 `FACE.E5` bank. The active
palette follows the battle scene path `0x44D092`: `SPALET.e5` entry
`state.mapId`, falling back to the captured `PMPALET.e5` entry 0 only when that
entry is unavailable.

Opening and closing remain host behavior. Exact GDI stock-control metrics and
the dynamic status/equipment-effect text controllers remain explicit
boundaries; they are not replaced with invented strings.
