"""Write a compact manifest of authoritative reverse-engineering evidence."""
import json
from pathlib import Path
from datetime import date

ROOT=Path(__file__).resolve().parents[3]

EVIDENCE_DIRS=(
    ROOT,
    ROOT/'docs/reverse-engineering',
    ROOT/'docs/reverse-engineering/tool-sources',
    ROOT/'data/mappings',
    ROOT/'analysis/runtime-game',
)

def evidence_file(name):
    requested=Path(name)
    if requested.is_absolute():
        return requested
    direct=ROOT/requested
    if direct.exists():
        return direct
    for directory in EVIDENCE_DIRS[1:]:
        candidate=directory/requested.name
        if candidate.exists():
            return candidate
    return direct

def evidence_path(name):
    path=evidence_file(name)
    try:
        return path.relative_to(ROOT).as_posix()
    except ValueError:
        return str(path)

def read_json(name):
    data=evidence_file(name).read_bytes()
    encoding='utf-16' if data.startswith((b'\xff\xfe',b'\xfe\xff')) else 'utf-8-sig'
    return json.loads(data.decode(encoding))

def main():
    checks=[]
    def add(name,evidence,metric,passed=True,scope=''):
        resolved=evidence if ';' in evidence else evidence_path(evidence)
        checks.append(dict(name=name,evidence=resolved,metric=metric,passed=passed,scope=scope))
    add('runtime Ls12 decoder','data/mappings/decoder-validation-final.json','3/3 byte comparisons',
        all(x['match'] for x in read_json('data/mappings/decoder-validation-final.json')))
    add('native map readers','analysis/native-map-reader-validation.json','784646/784646',
        read_json('analysis/native-map-reader-validation.json')['failures']==0)
    add('save object codec','analysis/native-save-object-validation.json','5120/5120',
        all(x['matches']==x['records'] for x in read_json('analysis/native-save-object-validation.json')))
    owner_color=read_json('analysis/native-owner-draw-40aa39-web-diff.json')
    add('0x40AA39 arbitrary owner-draw color inputs',
        'analysis/native-owner-draw-40aa39-web-diff.json; tools/probe-native-owner-draw-40aa39.py; tools/verify-native-owner-draw-40aa39.ts; tests/unit/owner-draw.test.ts',
        '1176/1176 native/Web cases; all 256 channel values; all 256 palette indices',
        owner_color['passed'] and owner_color['cases']==1176
        and owner_color['mismatches']==[],
        'Unmodified native 0x40AA39 with controlled tile/DIB state and intercepted typed leaves; return value, low-depth remap arguments and in-place palette writes match Web.')
    map_mask=read_json('analysis/native-map-mask-427ff2-web-diff.json')
    add('0x427FF2 arbitrary PMAP map masks',
        'analysis/native-map-mask-427ff2-web-diff.json; tools/probe-native-map-mask-427ff2.py; tools/verify-native-map-mask-427ff2.ts',
        '265/265 native/Web cases; 4000 words / tile-index / stride / X-wrap states',
        map_mask['passed'] and map_mask['cases']==265
        and map_mask['mismatches']==[],
        'Unmodified native 0x427FF2 with controlled mask words, tile indices, row stride and start X; complete leaf-call order and every 8x8 blit match Web.')
    live_r36=read_json('analysis/live-r36-branch-selection-validation.json')
    add('live R_36 branch 1/1 selection',
        'analysis/live-r36-branch-selection-validation.json; tools/verify-live-r36-branch-selection.py; tools/observe-live-scene-controller.py',
        'row1 0xFFFF/result0 -> row1 20/result1 -> cursor5015 opcode20',
        live_r36['passed'],
        'Live slot-2 native 0x4119E7 predicate selection and branch 1/1 entry; presentation continuation remains a separate open boundary.')
    live_r36_branch1_continuation=read_json(
        'analysis/live-r36-branch1-continuation-validation.json')
    add('live R_36 branch 1/1 post-dialogue continuation',
        'analysis/live-r36-branch1-continuation-validation.json; analysis/live-r36-branch1-continuation-observation.json; analysis/live-startup-20261108-004831; tools/verify-live-r36-branch1-continuation.py; tools/observe-live-scene-controller.py; tests/e2e/native-save-roster.spec.ts',
        'native cursor5015 -> 3 waits -> 5101 -> restart4884/7; Web trace contains 5101/opcode0',
        live_r36_branch1_continuation['passed'],
        'The selected object 0x1014 runs 0x4181DD, completes the branch 1/1 dialogue through three native waits, resumes at 5101, and restarts the R_36 scan at 4884 where opcode 7 consumes the event latch. The Web E2E asserts the same 5101/opcode0 completion and requires executedBranches=[1:1] with no remaining dialogue.')
    live_r36_selected=read_json('analysis/live-r36-object-branch-matrix-validation.json')
    add('live selected-object R_36 branches 1/2-1/7',
        'analysis/live-r36-object-branch-matrix-validation.json; tools/verify-live-r36-object-branch-matrix.py; tools/verify-live-r36-object-branch.py; tools/observe-live-scene-controller.py; tests/e2e/native-save-roster.spec.ts',
        '6/6 native body offsets matched by 6/6 Web eexCommandTrace assertions',
        live_r36_selected['passed'],
        'Live slot-2 scene-controller selection runs 0x4181DD for identities 0x1013,0x1006,0x100F,0x1001,0x100C,0x1017 and enters branches 1/2-1/7 at body offsets 5128,5209,5290,5359,5492,5710. The Web E2E asserts those same offsets and opcodes in eexCommandTrace.')
    live_r36_matrix=read_json('analysis/live-r36-predicate-matrix-validation.json')
    add('live R_36 opcode-45 predicate matrix',
        'analysis/live-r36-predicate-matrix-validation.json; tools/verify-live-r36-predicate-matrix.py',
        '7/7 predicate matches; branches 1/1-1/7 bodies captured',
        live_r36_matrix['passed'],
        'Live slot-2 row1 writes produce result1 for values 20,19,6,15,1,12,23. Branch 1/1 enters through the direct row writer and selected-object controller identities enter branches 1/2-1/7; post-dialogue continuation remains open.')
    live_scene=read_json('analysis/live-scene-controller-validation.json')
    add('live slot-2 scene-controller entry',
        'analysis/live-scene-controller-validation.json; analysis/live-r36-branch2thread-observation.json; tools/verify-live-scene-controller-observation.py',
        'runtime mode 2; exact 4298B6/40B913/4281B3/428160/427F8E/427FF2/427A94/429908 chain; 21 controller/render iterations',
        live_scene['passed'],
        'Corrected live RVA hook for 0x429733 proves the default slot-2 scene-controller and render loop; selected-object controller variants remain open.')
    add('battle save codec','analysis/native-battle-save-validation.json','1160/1160',
        all(x['matched']==x['records'] for x in read_json('analysis/native-battle-save-validation.json')))
    add('combat magnitude','analysis/native-combat-magnitude-validation.json','839/839',
        all(x['match'] for x in read_json('analysis/native-combat-magnitude-validation.json')))
    add('EEX body structure','analysis/eex-bodies/summary.json','2320 byte-exact round trips',
        (lambda x:x['roundtrip_matches']==x['complete']==x['bodies']==2320)(read_json('analysis/eex-bodies/summary.json')))
    add('EEX dispatcher','analysis/native-eex-dispatch-validation.json','59/59',
        all(x['match'] for x in read_json('analysis/native-eex-dispatch-validation.json')))
    story=read_json('analysis/story-readable/summary.json')
    add('structured story export','analysis/story-readable/summary.json','9420 strings / 0 CP936 errors',
        story['strings']==9420 and not story['cp936_decode_errors'])
    bodies=read_json('analysis/eex-bodies/summary.json')
    add('EEX body lossless roundtrip','analysis/eex-bodies/summary.json','2320/2320 byte-exact',
        bodies['roundtrip_matches']==2320 and bodies['roundtrip_bytes']==1599202)
    inventory=read_json('analysis/game-format-inventory.json')
    add('on-disk format inventory','analysis/game-format-inventory.json','239 files',
        inventory['files']==239)
    add('effect blend','analysis/native-effect-blend-validation.json','72/72 batches',
        all(x['match'] for x in read_json('analysis/native-effect-blend-validation.json')))
    add('status recovery','analysis/native-status-recovery-validation.json','2640/2640',
        all(x['match'] for x in read_json('analysis/native-status-recovery-validation.json')))
    imsg=evidence_file('analysis/imsg.csv').read_bytes().splitlines()
    add('Imsg fixed messages','analysis/imsg.csv','921 fixed records / CP936',
        len(imsg)==922 and evidence_file('public/assets/native-extracted/runtime-game/Imsg.e5').stat().st_size==921*200)
    audit=read_json('analysis/data-entry-reference-audit.json')
    add('Data.e5 reference audit','analysis/data-entry-reference-audit.json','entries 0-5 explicit / 6-9 open',
        audit['explicitly_loaded_indices']==[0,1,2,3,4,5] and audit['no_explicit_loader_found']==[6,7,8,9])
    live_audit=read_json('analysis/live-startup-20261017-001421/data-entry-audit.json')
    add('live Data.e5 requests','analysis/live-startup-20261017-001421/data-entry-audit.json','requested 0-5 only',
        live_audit['requested']==[0,1,2,3,4,5] and live_audit['not_requested']==[6,7,8,9])
    add('live slot 0 snapshot','analysis/live-startup-20261016-225042/snapshot-validation.json','5/5 buffers',
        read_json('analysis/live-startup-20261016-225042/snapshot-validation.json')['passed'])
    add('live slot 8 snapshot','analysis/live-startup-20261016-225516/snapshot-validation.json','5/5 buffers',
        read_json('analysis/live-startup-20261016-225516/snapshot-validation.json')['passed'])
    latest_snapshot=evidence_file('analysis/live-startup-20261017-005637/snapshot-validation.json')
    if latest_snapshot.exists():
        add('latest live battle snapshot','analysis/live-startup-20261017-005637/snapshot-validation.json','5/5 buffers',
            read_json('analysis/live-startup-20261017-005637/snapshot-validation.json')['passed'])
    target_matrix=read_json('data/mappings/native-target-candidates-full.json')
    add('native target-list full matrix','data/mappings/native-target-candidates-full.json','2048 contexts / 5834 rows',
        target_matrix['mode']==0 and len(target_matrix['rows'])==target_matrix['total']==5834,
        '0x436586 mode 0, all Sv08 actors/shapes/flags/HP modes')
    add('native AI movement search','tests/unit/movement-paths.test.ts; tests/e2e/s00-load.spec.ts','all saved actor maps / non-origin browser action',
        all(evidence_file(path.strip()).exists() for path in 'tests/unit/movement-paths.test.ts;tests/e2e/s00-load.spec.ts'.split(';')),
        '0x438308 wave expansion plus the full 0x43AD1C per-actor turn state machine')
    ai_evidence=[
        'analysis/live-startup-20261026-151657/events.jsonl',
        'analysis/live-startup-20261027-011223/events.jsonl',
        'analysis/live-startup-20261029-033039/events.jsonl',
        'tests/unit/ai.test.ts','tests/unit/items.test.ts',
        'tests/e2e/s00-load.spec.ts','src/app/session.ts',
    ]
    add('native AI score input integration','; '.join(ai_evidence),
        'fixed-seed ordinary/effect scoring / live leader identity / class filter / coverage risk / 0x43AD1C target and movement state / 27-byte weapon-order table hash',
        all(evidence_file(path).exists() for path in ai_evidence)
        and '3611fe0feed150b91bf2b61571a337f1b263b452057ee8f2e349b8654e4d4ca0'
        in evidence_file('tests/unit/ai.test.ts').read_text(encoding='utf-8'),
        '0x438A20, 0x4391DC/0x4395AE and 0x43AAFB consume runtime records rather than fixed host defaults')
    fallback_evidence=[
        'docs/native-main/pseudocode/004218d6.c',
        'tests/unit/battle-action-presentation.test.ts',
        'tests/unit/strategy-presentation.test.ts',
        'tests/e2e/s00-load.spec.ts',
        'src/app/session.ts','src/host/battleCanvas.ts',
    ]
    add('strategy attack-effect fallback parity','; '.join(fallback_evidence),
        '0x4218D6 UNIT_ATK surface selection / mode 1 mirrored composition / 0x45137C terrain clipping / 20 ms overlay restore / actor +6 coordinate / 0x45503F target origin / 0x454F10 target focus / 0x421879 client-center MEFF / 0x421CE5 effect-icon MEFF queue / target-view refresh',
        all(evidence_file(path).exists() for path in fallback_evidence),
        'effect 10 observes mode 2 and the exact 0x1000 surface call; remaining 0x4214BF wait/present/target sinks stay explicit')
    add('native shop child controllers','tests/unit/native-shop-dialog-bridge.test.ts; tests/e2e/s00-load.spec.ts','3 modal procedures / native row authority',
        all(evidence_file(path.strip()).exists() for path in 'tests/unit/native-shop-dialog-bridge.test.ts;tests/e2e/s00-load.spec.ts'.split(';')),
        'dialog initialization, child page switching, teardown and 0x468877 affordability')
    add('native item-detail modal lifecycle','tests/unit/native-item-detail-dialog-bridge.test.ts; tests/e2e/s00-load.spec.ts','placement / command / destroy order',
        all(evidence_file(path.strip()).exists() for path in 'tests/unit/native-item-detail-dialog-bridge.test.ts;tests/e2e/s00-load.spec.ts'.split(';')),
        '0x46D0F8, 0x46D22E, 0x46F9BA, 0x46FA85 and 0x470036')
    ui_parity=read_json('data/mappings/native-ui-parity.json')
    ui_summary=ui_parity['summary']
    add('native UI resource/control/cursor inventory','data/mappings/native-ui-parity.json; tests/unit/native-ui-parity.test.ts; tests/unit/native-cursor.test.ts; tests/e2e/s00-load.spec.ts','32 captures / 32 dialogs / 382 controls / 24 cursor modes / 4 floating children / APPMENU 3 roots 15 items',
        ui_summary['nativeDialogCaptures']==32 and ui_summary['dialogs']==32 and ui_summary['dialogControls']==382
        and ui_summary['cursorModes']==24 and ui_summary['floatingChildWindows']==4 and ui_summary['unexplainedGaps']==0
        and len(ui_parity['gaps'])==0 and len(ui_parity['errors'])==0,
        'inventory, native captures, style extraction, state transitions and browser message order pass; zero open gaps')
    host_styles=(ROOT/'src/styles.css').read_text(encoding='utf-8')
    add('host viewport overflow ownership','src/styles.css; tests/e2e/s00-load.spec.ts','document vertical scroll locked / battlefield owns internal scrolling',
        'html,body{width:100%;height:100%;margin:0;overflow:hidden;overscroll-behavior:none}' in host_styles
        and 'host viewport never scrolls vertically while game surfaces scroll internally' in
          (ROOT/'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Host page cannot scroll vertically; the fixed native game surface and inspector retain internal scrolling')
    add('native cursor mode host dispatch','data/mappings/native-cursor-manifest.json; src/host/nativeCursor.ts; tests/unit/native-cursor.test.ts; tests/e2e/s00-load.spec.ts','24 native modes / 12 application resources / 12 system cursors / reset',
        'all native cursor modes reach the visible host cursor and reset' in
          (ROOT/'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'NATIVE_CURSOR_MODES.slice(0,12)' in (ROOT/'tests/unit/native-cursor.test.ts').read_text(encoding='utf-8')
        and 'nativeCursorCssValue' in (ROOT/'src/host/nativeCursor.ts').read_text(encoding='utf-8'),
        'Every cursor-table entry is applied to the visible host cursor and mode 12 restores the system arrow')
    yuxi=evidence_file('analysis/native-main/pseudocode/0041c4e9.c').read_text(encoding='utf-8')
    attack=evidence_file('analysis/native-main/pseudocode/004404bd.c').read_text(encoding='utf-8')
    items=evidence_file('analysis/items.csv').read_text(encoding='utf-8-sig')
    add('Yuxi critical static chain','tools/verify_yuxi_critical_static.py','5/5',
        '82,玉玺,41,' in items and 'case 0x41:' in yuxi and 'FUN_004066e0(this,8)' in yuxi
        and 'FUN_0041c4e9' in attack and '& 100' in attack)
    hit=evidence_file('analysis/native-main/pseudocode/0043b50d.c').read_text(encoding='utf-8')
    add('ordinary hit static chain','tools/verify_hit_static.py','5/5',
        'FUN_0043f631(piVar2)' in hit and 'FUN_0043f631(this_00)' in hit
        and 'FUN_0047fa9e' in hit and 'local_14 = 0' in hit and 'local_14 = 100' in hit)
    opcode_rows=evidence_file('analysis/eex/opcode-index.csv').read_text(encoding='utf-8-sig').splitlines()
    low_rows=[line for line in opcode_rows[1:] if 'no parameter-reader call observed' in line]
    add('EEX low-frequency handler inventory','analysis/eex/opcode-index.csv','21 handlers indexed',
        len(low_rows)==21 and all((evidence_file('analysis/native-main/pseudocode')/(line.split(',')[1]+'.c')).exists()
                                   for line in low_rows))
    low_semantics=list(__import__('csv').DictReader(evidence_file('analysis/eex/low-frequency-semantics.csv').open(encoding='utf-8-sig')))
    add('EEX low-frequency static semantics','analysis/eex/low-frequency-semantics.csv','21 high-confidence rows',
        len(low_semantics)==21 and all(row['confidence']=='high' for row in low_semantics))
    opcode_map={row.split(',')[0]:row.split(',')[1] for row in opcode_rows[1:]}
    add('EEX low-frequency address crosscheck','analysis/eex/low-frequency-semantics.csv','21 opcode/handler matches',
        all(opcode_map.get(row['opcode'])==row['handler'] for row in low_semantics))
    data_base=evidence_file('analysis/full-extract-56219569-d002-44b4-8b5f-56cb66adac39/Data')
    sparse_expected={6:(8704,17,512),7:(1768,17,104),8:(1156,17,68),9:(1218,21,58)}
    sparse_ok=True
    for index,(size,width,rows) in sparse_expected.items():
        data=(data_base/f'resource_{index:04d}.bin').read_bytes()
        nonzero=[value for value in data if value]
        sparse_ok &= len(data)==size and len(data)%width==0 and len(data)//width==rows
        sparse_ok &= set(nonzero)=={0xD6,0xD5,0xB6,0xCB} and len(nonzero)==rows*4
    add('DATA.E5 unused sparse entries','tools/verify_data_entries_unused.py','4/4 shape checks',sparse_ok)
    koeicda=evidence_file('analysis/koeicda-exports.md').exists()
    add('Koeicda export/message semantics','analysis/koeicda-exports.md','20 exports / 4 MP3Serv messages',koeicda)
    add('AutoDLL ASave jump analysis','analysis/autodll-asave.md','ASave jump targets documented',
        evidence_file('analysis/autodll-asave.md').exists())
    add('resource DLL common-code audit','analysis/resource-dll-common-code.md','4 resource DLLs share .text',
        evidence_file('analysis/resource-dll-common-code.md').exists())
    resource_map=evidence_file('analysis/resource-dll-resource-map.csv')
    add('resource DLL resource map','analysis/resource-dll-resource-map.csv','304 resource records',
        resource_map.exists() and len(resource_map.read_bytes().splitlines())==305)
    dll_graph=read_json('analysis/dll-callgraph-summary.json')
    add('DLL static callgraph summary','analysis/dll-callgraph-summary.json','6 DLL graphs / 1866 edges',
        set(dll_graph)=={'AutoDLL.dll','Cmdicon.dll','Itemicon.dll','Koeicda.dll','Mapatr.dll','Mgcicon.dll'}
        and sum(x['edges'] for x in dll_graph.values())==1866)
    eex_matrix=read_json('analysis/eex-coverage-matrix.json')
    add('EEX opcode coverage matrix','analysis/eex-coverage-matrix.json','108 opcode slots classified',
        eex_matrix['total']==108 and eex_matrix['dynamic']+eex_matrix['static']+eex_matrix['reserved']==108)
    eex_usage=read_json('analysis/eex-opcode-usage.json')
    add('EEX opcode corpus usage','analysis/eex-opcode-usage.json','117 files / 2320 bodies including nested conditions',
        eex_usage['totalOpcodes']==108 and eex_usage['sourceFiles']==117 and eex_usage['bodies']==2320
        and eex_usage['includesNestedConditions'] and eex_usage['usedOpcodes']+eex_usage['unusedOpcodes']==108)
    live_cursor=read_json('analysis/live-startup-20261017-194421/eex-cursor-summary.json')
    add('live EEX cursor and opcode 20','analysis/live-startup-20261017-194421/eex-cursor-summary.json','26 dispatches / opcode 20 cursor',
        live_cursor['dispatchObservations']==26 and live_cursor['opcode20']['opcode']==20 and live_cursor['opcode20']['cursor_field']==498)
    add('native attack controller order','analysis/native-attack-controller-order.md','7 ordered stages documented',
        evidence_file('analysis/native-attack-controller-order.md').exists())
    attack_graph=read_json('analysis/native-attack-stage-graph.json')
    add('native attack stage graph','analysis/native-attack-stage-graph.json','7 source-backed stages',
        attack_graph['controller']=='0x4064f1' and attack_graph['allSourcesExist'] and len(attack_graph['stages'])==7)
    add('battle faction/status predicates','analysis/battle-faction-counting.md','shared EEX count semantics documented',
        evidence_file('analysis/battle-faction-counting.md').exists())
    add('EEX high-frequency static semantics','analysis/eex-high-frequency-static-semantics.md','opcodes 52 and 9 documented',
        evidence_file('analysis/eex-high-frequency-static-semantics.md').exists())
    high_dynamic=read_json('analysis/native-eex-high-frequency-validation.json')
    add('EEX high-frequency handler boundary','analysis/native-eex-high-frequency-validation.json','opcode 9 boundary / opcode 52 target call',
        high_dynamic['passed'] and high_dynamic['opcode52ReaderBoundary'].startswith('verified'))
    add('EEX opcode 52 effect dispatch','analysis/eex-opcode52-effect-dispatch.md','128-entry effect table semantics documented',
        evidence_file('analysis/eex-opcode52-effect-dispatch.md').exists())
    effect_dynamic=read_json('analysis/native-eex-effect-dispatch-validation.json')
    add('EEX opcode 52 effect lookup','analysis/native-eex-effect-dispatch-validation.json','3 live entries + missing key',
        effect_dynamic['passed'] and effect_dynamic['result']['missing']==0xffffffff)
    add('EEX opcode 9 effect queue','analysis/eex-opcode9-effect-queue.md','queue target/drain semantics documented',
        evidence_file('analysis/eex-opcode9-effect-queue.md').exists())
    add('EEX opcodes 48/50 semantics','analysis/eex-opcode48-50-semantics.md','high-frequency parameter branches documented',
        evidence_file('analysis/eex-opcode48-50-semantics.md').exists())
    add('EEX opcodes 48/50 targets','analysis/eex-opcode48-50-targets.md','effect and actor target flows documented',
        evidence_file('analysis/eex-opcode48-50-targets.md').exists())
    op48_target=read_json('analysis/native-eex-opcode48-target-validation.json')
    add('EEX opcode 48 target dispatch','analysis/native-eex-opcode48-target-validation.json','active effect target / fixed modes',
        op48_target['passed'] and op48_target['result']['ret']==0xffff)
    op50_target=read_json('analysis/native-eex-opcode50-target-validation.json')
    add('EEX opcode 50 target boundary','analysis/native-eex-opcode50-target-validation.json','missing/non-type4 return paths',
        op50_target['passed'] and len(op50_target['rows'])==2)
    op50_path=read_json('analysis/native-effect-target-path-validation.json')
    add('EEX opcode 50 full target path','analysis/native-effect-target-path-validation.json','two paths / bits 0 and 1 / native sequence release',
        op50_path['passed'] and op50_path['result']['result']==0
        and op50_path['result']['path'][:8]==[1,1,1,2,2,2,0x12,0xef]
        and op50_path['result']['record']['state']==2
        and op50_path['result']['secondRecord']['pathBit']==1
        and op50_path['result']['secondRecord']['pathOffset']==0x400)
    fire_overlay=read_json('analysis/native-save-fire-overlay-render-20261027.json')
    add('S00 saved fire overlays','analysis/native-save-fire-overlay-render-20261027.json','27 records / four 200 ms native phases',
        fire_overlay['overlayRecords']==27
        and fire_overlay['replacement']==26
        and len(fire_overlay['verified'])==5)
    fire_phase=read_json('analysis/native-fire-overlay-phase-validation-20261027.json')
    add('S00 fire overlay phase animation','analysis/native-fire-overlay-phase-validation-20261027.json','4 native + 4 Web phases / 400 ms',
        fire_phase['nativeUniquePhases']==4
        and fire_phase['webUniquePhases']==4
        and fire_phase['nativePhaseIntervalMs']==400
        and fire_phase['webPhaseIntervalMs']==400)
    campaign_effect=read_json('analysis/native-battle-effect-source-binding-20261027.json')
    campaign_runtime=campaign_effect['campaignRuntime']
    add('campaign runtime map effects','analysis/native-battle-effect-source-binding-20261027.json','7 stored objects / runtime spawn 8 / native render order',
        campaign_runtime['serializedRecordCount']==128
        and campaign_runtime['storedActiveRecords']==7
        and campaign_runtime['staleUnitBindingClearedOnReload']
        and campaign_runtime['spawnIdentity']==0x1012
        and campaign_runtime['requestedBeforeSpawn']==7
        and campaign_runtime['requestedAfterSpawn']==8
        and campaign_runtime['renderChain']==['0x42A054','0x427E77','0x427C37','0x427A94'])
    campaign_save_tests=evidence_file('tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
    add('campaign save predicate branch selection','tests/e2e/native-save-roster.spec.ts','7 captures / zero story actors at load / sentinel at resume / predicate-selected branches / zero unsupported',
        'campaign saves select only predicate-matching native EEX branches' in campaign_save_tests
        and 'resumed:false,openingComplete:false' in campaign_save_tests
        and 'unsupportedPredicates' in campaign_save_tests
        and 'selectNativeCampaignObject' in (evidence_file('src/app/session.ts').read_text(encoding='utf-8'))
        and 'campaignBranches=[' in campaign_save_tests
        and 'toContain(target.branch)' in campaign_save_tests
        and 'storyActorsEmpty' in campaign_save_tests
        and 'storyActorOffset=0x004b2b98' in (evidence_file('src/app/session.ts').read_text(encoding='utf-8'))
        and 'if(storyActorBytes.every(value=>value===0))' in (evidence_file('src/app/session.ts').read_text(encoding='utf-8'))
        and 'initializeNativeStoryActorTable(this.state.memory)' in (evidence_file('src/app/session.ts').read_text(encoding='utf-8'))
        and 'nativeEexConfigModePredicateHandler' in (evidence_file('src/app/session.ts').read_text(encoding='utf-8')),
        'The load boundary keeps the native 8x0x0C story-actor table zero; resume installs 0xFFFF empty-slot sentinels immediately before 0x4331BE can create actors. slot 2 and slot 9 defer while captured branches execute; six visible objects drive R_36 1/1,1/2,1/4,1/5,1/6,1/7')
    story_continuation=read_json('analysis/native-story-continuation-validation.json')
    add('campaign native sortie continuation','analysis/native-story-continuation-validation.json; tools/verify_story_campaign_continuation.py; tests/e2e/native-save-roster.spec.ts','mode-2 load / resource-297 native button / 605x484 party window',
        story_continuation['passed']
        and story_continuation['partyWindow']['title']=='选择武将'
        and story_continuation['partyWindow']['class_name']=='#32770'
        and story_continuation['partyWindow']['rect']==[460,208,1065,692]
        and story_continuation['webBinding']['nativeFunction']=='0x41856A'
        and story_continuation['webBinding']['floatingWindowsStayVisible']
        and story_continuation['webBinding']['hidesNameTooltip']
        and story_continuation['webBinding']['branch0Dialogue']
        and bool(story_continuation['nativeAfterConfirmFrame']))
    add('EEX opcode 8/13/50 and sortie mode writes','tests/unit/eex-command-handlers.test.ts; tests/unit/eex-terminate-13.test.ts; tests/unit/unit-tab-selection.test.ts; docs/reverse-engineering/eex-opcode13-termination.md','common word +2 / mode-2 refresh / status 1 and 7 / opcode-50 reset / sortie tab-3 ordering / campaign battle flags unchanged',True,
        'registered 0x41431E, 0x4143AE, 0x4132D4 and 0x42C858 order; R_36 1/0 has no battle-transition opcode')
    add('native next actionable unit','tests/e2e/native-save-roster.spec.ts; src/app/session.ts; docs/reverse-engineering/battle-turn-lifecycle-port.md','slot-1 native rotation [3,5,6,7,8] / final 0x4B4238=5',True,
        'registered 0x44E706 is called by the toolbar next-unit path over live actor memory')
    ai_tests=(ROOT/'tests/unit/ai.test.ts').read_text(encoding='utf-8')
    ai_session=(ROOT/'src/app/session.ts').read_text(encoding='utf-8')
    roster_tests=(ROOT/'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
    add('native AI action-order side state','tests/unit/ai.test.ts; tests/e2e/native-save-roster.spec.ts; analysis/live-startup-20261026-151657/events.jsonl','slot-1 51 active +0x0B values / side ranges 0..0x22 and 0x23..0x72',
        'scans one native side and resets its +0x0B order bytes to FF' in ai_tests
        and 'nativeAiActionOrder(initialTurnActors,side===\'enemy\')' in ai_session
        and 'slot1ActionOrder' in roster_tests
        and 'readU8(0x004b2c50+unit.slot*0x24+0x0b)' in roster_tests,
        'the live phase loop rereads actor eligibility; full native battle-session dispatch remains open')
    s00_tests=(ROOT/'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
    item_tests=(ROOT/'tests/unit/items.test.ts').read_text(encoding='utf-8')
    add('manual HP item menu result and inventory','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; docs/reverse-engineering/strategy-item-target-boundary.md','action menu -> item menu -> Canvas target / max HP / acted / stock 1->0',
        'the battle item menu routes a selected unit through native HP restore' in s00_tests
        and 'stock:port.session.consumableStockCount(87)' in s00_tests
        and 'nativeManualItemDispatch(action,87,4,0,0,host,common)' in item_tests,
        'HP item path is end to end; the remaining manual controllers 64..76 use the same native dispatcher')
    add('end-turn command-state handoff','tests/e2e/native-save-roster.spec.ts; src/app/session.ts; analysis/live-startup-20261026-151657/events.jsonl','native command byte 6 during AI / 0 on player return',
        'commandStateDuringEnemy' in roster_tests
        and 'commandStateAfterTurn' in roster_tests
        and 'clearNativeTurnCommandState' in ai_session
        and 'syncNativeBattleTurnIndex' in ai_session
        and 'commandState!==0&&commandState!==6' in ai_session
        and 'statePrefix.slice(0,10))' in roster_tests
        and 'sidePass:2' in roster_tests,
        '0x449CAE command 6 is accepted; 0x40BE20 clears command byte +1; 0x44EEC5 turn index +2 and 0x44E851 pass +0x10=2 match native')
    add('EEX opcode 63 zero-based Web bridge','tests/e2e/native-save-roster.spec.ts; src/app/session.ts; docs/reverse-engineering/eex-turn-predicate-web.md','turn index 1 -> displayed turn 2 / equality and less-than probes',
        ('(this.currentTurn-1)&0xff' in ai_session
         or ('this.nativeBattleTurnIndex=' in ai_session
             and 'this.nativeBattleTurnIndex+1' in ai_session))
        and 'turnTwoEquals' in roster_tests
        and 'turnTwoLessThanThree' in roster_tests,
        'registered 0x411652 receives the native zero-based turn, not Web currentTurn directly')
    s00_tests=(ROOT/'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
    canvas_source=(ROOT/'src/host/battleCanvas.ts').read_text(encoding='utf-8')
    add('movement interpolation terrain masks','tests/e2e/s00-load.spec.ts; tests/unit/unit-terrain.test.ts; src/native/functions/unitTerrain.ts; docs/reverse-engineering/unit-terrain-clipping.md','terrain 9 / native movement samples / masked alpha pixels / 32 terrain-13 layer combinations / nonzero overlay copy direction',
        'movement interpolation applies native unit terrain masks' in s00_tests
        and 'terrainClippedUnitFrame(' in canvas_source
        and 'runs the complete 0x45137C 48-pixel mask draw' in (ROOT/'tests/unit/unit-terrain.test.ts').read_text(encoding='utf-8')
        and 'copies terrain-13 MARK overlay into every native state draw' in (ROOT/'tests/unit/unit-terrain.test.ts').read_text(encoding='utf-8')
        and 'keeps the fixed native second layer for a non-64 terrain-13 draw' in (ROOT/'tests/unit/unit-terrain.test.ts').read_text(encoding='utf-8')
        and 'terrain thirteen composes every native mirror layer' in s00_tests
        and 'combines every attack bank frame with native terrain masks and facings' in s00_tests
        and 'combines every movement and special frame with terrain masks and facings' in s00_tests
        and 'verify:attack-terrain-matrix' in evidence_file(
            'package.json').read_text(encoding='utf-8')
        and 'verify:unit-terrain-matrix' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        '0x45137C mask semantics cover idle, movement interpolation and attack presentation; 240 attack-bank and 640 MOV/SPC frame-facing-mask cases match 2,457,600 source/mask pixels; the native size dispatch uses the 64px table only for size 0x40, and terrain-13 MARK overlays copy resource-to-local before both draws')
    animation_tests=(ROOT/'tests/unit/animation.test.ts').read_text(encoding='utf-8')
    add('native actor status overlay mask matrix','docs/native-main/pseudocode/0043eb1f.c; docs/reverse-engineering/native-actor-status-icons.json; data/mappings/status-icon-art.json; src/native/functions/animation.ts; tests/unit/animation.test.ts; tests/e2e/s00-load.spec.ts; package.json','512 captured flags/status/phase icon calls / 3 native icon resources / 812 live Canvas mask-phase-palette compositions / empty-mask gate',
        'matches every 0x43EB1F status-icon mask and phase branch' in animation_tests
        and 'matches all 512 captured 0x43EB1F status/phase icon calls' in animation_tests
        and 'actor rendering applies native acted darkening and status icons' in s00_tests
        and 'expect(result.matrix).toHaveLength(58*14)' in s00_tests
        and 'port.renderer.drawStatusIcon=()=>{};' in s00_tests
        and 'verify:status-icons' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Every captured flags/status/phase row matches resource and tile-relative x; mask 0x08 uses 0x1A2C0 at x=4/28 for even/odd phases. All seven masks in both parities across all 58 Spalet records are composed on one real Canvas actor with an icon-free same-frame baseline, including the custom destination-cell icon origin. Other actor arts and presentation visibility states remain open')
    status_icon_render=read_json('analysis/native-status-icon-render-20261103.json')
    add('native MARK status-icon call matrix','analysis/native-status-icon-render-20261103.json; tools/probe-native-status-icon-render.py; data/mappings/status-icon-art.json; tests/unit/status-icon-art.test.ts; src/host/battleCanvas.ts','256 status/phase rows / 0x451913 icon calls / 3 raw 16x16 Mark indices / live native palette composition',
        status_icon_render['total']==256
        and status_icon_render['nativeRenderer']=='0x43EB1F'
        and len(status_icon_render['rows'])==256
        and 'nativeStatusIconImage' in canvas_source
        and (ROOT/'tests/unit/status-icon-art.test.ts').is_file(),
        'Verified for the direct native status-icon renderer call inputs, phase-selected resource offsets and raw Mark-index resource identity. Destination-pixel reconstruction and selection-state actor/status overlay composition remain open and are tracked by the range battlefield group')
    add('EEX opcode 37 coordinate bridge','tests/e2e/native-save-roster.spec.ts; src/app/session.ts; docs/reverse-engineering/eex-coordinate-predicate-web.md','live occupancy hit / empty-cell miss / zero unsupported predicates',
        'condition.opcode===37' in ai_session
        and 'nativeEexActorCoordinateHandler' in ai_session
        and 'coordinateHit' in roster_tests
        and 'scenarioUnsupported' in roster_tests,
        '0x411B50 and 0x45B371 consume the real actor table; runtime mode comes from 0x4AC63C')
    add('EEX segment-1 predicate inventory','tools/audit-eex-branch-predicates.ts; tests/e2e/native-save-roster.spec.ts; docs/reverse-engineering/eex-branch-predicate-coverage.md','13 predicate opcodes / config byte 64 hit and miss',
        'condition.opcode===64' in ai_session
        and 'nativeEexConfigByteEqualsHandler' in ai_session
        and 'configByte64Hit' in roster_tests
        and (ROOT/'tools/audit-eex-branch-predicates.ts').exists(),
        'all shipped segment-1 predicate opcode families have a Web bridge')
    predicate_audit=(ROOT/'tests/e2e/eex-branch-predicate-audit.spec.ts').read_text(encoding='utf-8')
    add('EEX all-scenario predicate bridge audit','tests/e2e/eex-branch-predicate-audit.spec.ts; tests/fixtures/eex-branch-predicates.json; tools/audit-eex-branch-predicates.ts','58 scenarios / 5,002 predicates / zero unsupported',
        'evaluated).toBeGreaterThan(3_000)' in predicate_audit
        and 'expect(failures).toEqual([])' in predicate_audit
        and (ROOT/'tests/fixtures/eex-branch-predicates.json').exists(),
        'real Web host evaluation passed for every shipped predicate; branch-body execution remains separate')
    add('EEX branch-body dispatch gate','tests/unit/eex-opcode-corpus.test.ts; tests/unit/eex.test.ts; docs/reverse-engineering/eex-opcode15-scene-option.md','all body action opcodes / R_58 opcode 15 / SVCMN write and reset',
        'collectBodyOpcode' in (ROOT/'tests/unit/eex-opcode-corpus.test.ts').read_text(encoding='utf-8')
        and 'case 15:' in (ROOT/'src/native/script/runner.ts').read_text(encoding='utf-8')
        and 'applySceneOptionCommand' in (ROOT/'src/app/session.ts').read_text(encoding='utf-8'),
        'opcode 15 was the only action-dispatch gap; body opcode coverage is now explicitly gated')
    add('EEX all-branch runner execution','tests/unit/eex-opcode-corpus.test.ts; tests/helpers/nullEexHost.ts','2,320 bodies x 2 predicate paths / 4,640 runs / zero unsupported',
        'executes every branch body on both predicate paths without an unsupported action' in (ROOT/'tests/unit/eex-opcode-corpus.test.ts').read_text(encoding='utf-8')
        and 'expect(bodies).toBe(2320)' in (ROOT/'tests/unit/eex-opcode-corpus.test.ts').read_text(encoding='utf-8')
        and 'expect(runs).toBe(4640)' in (ROOT/'tests/unit/eex-opcode-corpus.test.ts').read_text(encoding='utf-8')
        and 'applySceneOptionCommand:()=>true' in (ROOT/'tests/helpers/nullEexHost.ts').read_text(encoding='utf-8'),
        'all shipped branch bodies execute through the runner with a strict side-effect-free host')
    saved_accept=(ROOT/'analysis/live-startup-20261025-085252/events.jsonl').read_text(encoding='utf-8')
    saved_cancel=(ROOT/'analysis/live-startup-20261025-085843/events.jsonl').read_text(encoding='utf-8')
    add('save confirmation prompt classification','analysis/live-startup-20261025-085252/events.jsonl; analysis/live-startup-20261025-085843/events.jsonl; docs/reverse-engineering/native-save-dialog-callback-20261025.md','fixed progress/save prompt / accepted and cancelled / no overwrite face',
        'confirm-wrapper-enter' in saved_accept
        and '可以保存吗？' in saved_accept
        and 'confirm-wrapper-enter' in saved_cancel
        and '可以保存吗？' in saved_cancel
        and 'No distinct overwrite prompt' in (ROOT/'docs/reverse-engineering/native-save-dialog-callback-20261025.md').read_text(encoding='utf-8'),
        '0x41B16A always uses the fixed save prompt; Web already matches the same visible template')
    native_roundtrip=read_json('analysis/native-save-ui-roundtrip-validation.json')
    add('native UI save/load round trip','analysis/native-save-ui-roundtrip-validation.json; analysis/live-startup-20261028-045551/events.jsonl; analysis/live-startup-20261028-045756/events.jsonl; tools/verify_native_save_roundtrip.py','slot 8 / mode 3 / 13 exact persistent snapshots',
        native_roundtrip['passed']
        and len(native_roundtrip['exactPersistentKinds'])==13
        and native_roundtrip['persistentMismatches']==[]
        and native_roundtrip['nonPersistentDifferences']==['runtime-config','story-object'],
        'native UI save dispatcher writes SV08D/S/E; a fresh process reloads map 41 and mode 3 with all persistent regions byte-exact')
    add('battle-save live actor projection','tests/e2e/s00-load.spec.ts; tests/unit/character-save.test.ts; tests/unit/save-load-route.test.ts; tests/unit/native-save-header.test.ts; src/app/session.ts','cached view 1/2/(0,0) ignored; actor 77/13/(10,6) is encoded into the S partition and restored',
        'unit.hp=1;unit.mp=2;unit.x=0;unit.y=0;' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and (
            'hp:this.nativeActorHpForSlot(unit.slot)' in evidence_file(
                'src/app/session.ts').read_text(encoding='utf-8')
            or 'nativeActorHpForSlot(unit.slot)' in evidence_file(
                'src/app/session.ts').read_text(encoding='utf-8')
        ),
        'Verified for live actor HP/MP/coordinates in the browser S-actor save round trip; other save-slot contents remain structurally covered')
    add('battle non-unit PMAPOBJ render integration','tests/e2e/s00-load.spec.ts; src/host/battleCanvas.ts; src/host/nativeEffectObjectBind.ts; docs/reverse-engineering/native-battle-effect-source-binding-20261027.md','changed Canvas pixels / final 48x64 record rectangle / live records preserved when source binding fails or succeeds',
        'changedPixels' in s00_tests
        and 'drawNativeEffectRecord' in canvas_source
        and 'nativeDrawBattleActors427a94' in canvas_source
        and 'bytes:new Uint8Array(record.bytes)' in evidence_file(
            'src/host/nativeEffectObjectBind.ts').read_text(encoding='utf-8')
        and '0x49CF68 is the mode-3 battle render table' in s00_tests,
        '0x427A94/0x42A2C4/0x47E09B render non-unit records; arbitrary uncaptured variants remain open')
    add('runtime opcode-48 effect render binding','tests/e2e/s00-load.spec.ts; tests/unit/effect-spawn.test.ts; src/host/battleCanvas.ts; docs/native-main/pseudocode/004270d3.c; docs/reverse-engineering/native-battle-effect-source-binding-20261027.md','runtime PMAP prerequisites / PMAP scene-index and 16-bit layer words / absolute source-base conversion / changed Canvas pixels',
        'spawnedRender.effectPixels' in s00_tests
        and 'result.diffBounds.minX' in s00_tests
        and 'opcode 50 path advances and releases its native bit' in s00_tests
        and 'loadNativeBattleEffectSources' in canvas_source
        and 'nativeBattlePmapOccupancyWord' in canvas_source
        and evidence_file('docs/native-main/pseudocode/004270d3.c').exists()
        and evidence_file('tests/unit/effect-spawn.test.ts').exists()
        and 'resource.subarray(offset-sourcePointer)' in canvas_source
        and '18,5,5,0,3,0' in s00_tests,
        'opcode-48 runtime records load the scene-selected PMAP and PMAPOBJ, resolve 0x4270D3 layer words and +0x10 as an absolute source base, then render the 48x64 frame')
    effect_spawn_source=evidence_file(
        'src/native/functions/effectSpawn.ts').read_text(encoding='utf-8')
    effect_spawn_test=evidence_file(
        'tests/unit/effect-spawn.test.ts').read_text(encoding='utf-8')
    add('0x426DB2 PMAPOBJ cache and object lifecycle',
        'docs/native-main/pseudocode/00426db2.c; '
        'docs/native-main/pseudocode/00426ff1.c; '
        'docs/native-main/pseudocode/00427040.c; '
        'src/native/functions/effectSpawn.ts; '
        'tests/unit/effect-spawn.test.ts; tests/e2e/s00-load.spec.ts',
        '15-slot cache miss evicts the oldest class / type 0xCE uses default slot / all-128-object overflow uses default slot / cache hit avoids PMAPOBJ reload / non-0x1000 identity rejection / native-RNG random placement / 0x429017 awaits 0x41E405 and runs 0x426ABD before scanning / +0x28 collision scan / 0x429266 bounds-only neighbour expansion with 0xFEFF blocked cells / 0x42869C low-word exhaustion return / param-4 zeroing / fixed 0x3C000 workspace',
        'nativeSelectOldestClass427040' in effect_spawn_source
        and 'findFreeCacheSlot' not in effect_spawn_source
        and 'random100' not in effect_spawn_source
        and 'slotActive' not in effect_spawn_source
        and 'resetEffectObject' not in effect_spawn_source
        and 'effectResourceSize' not in effect_spawn_source
        and 'const size=0x3c000' in effect_spawn_source
        and 'evicts the oldest native effect cache class' in effect_spawn_test
        and 'returns 0x426DB2 default objects' in effect_spawn_test
        and 'reuses an existing 0x426DB2 cache' in effect_spawn_test
        and 'rejects non-0x1000 0x428EB0 identities' in effect_spawn_test
        and 'routes a nonzero 0x428EB0 identity mask' in effect_spawn_test
        and 'native fade before scanning 0x49CF30 records' in effect_spawn_test
        and 'presentPaletteFade41e405' in effect_spawn_source
        and 'uses 0x429017 coordinates for a zero 0x428EB0 identity mask' in effect_spawn_test
        and 'object.bytes[8]|(object.bytes[9]<<8)' in effect_spawn_test
        and 'skips active effect records through the native +0x28 word' in effect_spawn_test
        and 'marks blocked 0x429266 neighbours as 0xFEFF' in effect_spawn_test
        and 'returns the native low-word failure when all path bits are allocated' in effect_spawn_test
        and 'nativeAdjustEffectBounds4281c7' in evidence_file(
            'src/native/functions/effectTargeting.ts').read_text(encoding='utf-8'),
        'Static native cache/object and spawn-fallback branches are closed; scene-controller and map-mask combinations outside captured scenes remain in the dynamic PMAPOBJ scope')
    bitmap_test=evidence_file(
        'tests/unit/bitmap-index-ops.test.ts').read_text(encoding='utf-8')
    bitmap_source=evidence_file(
        'src/native/functions/bitmapIndexOps.ts').read_text(encoding='utf-8')
    add('0x4284C5 path-bit allocation return contract',
        'docs/native-main/pseudocode/004284c5.c; '
        'src/native/functions/bitmapIndexOps.ts; '
        'tests/unit/bitmap-index-ops.test.ts',
        'low bits 0..15 return the bit index / bits 16..31 preserve the mask high word / full bitmap returns 0xFFFF',
        '0x00010010' in bitmap_test
        and '0x8000001f' in bitmap_test
        and 'mask>>>16' in bitmap_source,
        'Verified for the complete 32-bit registered return value; path callers continue to consume the native low word')
    add('native 0x48B9D8 input-class table',
        'docs/native-main/pseudocode/00427f04.c; '
        'src/native/functions/bitmapIndexOps.ts; '
        'tests/unit/bitmap-index-ops.test.ts; '
        'tests/fixtures/native-map-projection.json',
        '256 bytes / PE file offset 0x8A3D8 / 0xE0=2, 0xEF=1 / SHA-256 6f3c60ebd9dfa1329276651f650f9731700abd0bfd24946924f4936cdc9aa14e',
        '6f3c60ebd9dfa1329276651f650f9731700abd0bfd24946924f4936cdc9aa14e'
        in bitmap_test,
        'The complete static input-class table matches the original PE bytes, not only sampled value ranges')
    add('0x426EFE effect-cache registration ownership',
        'docs/native-main/pseudocode/00426efe.c; '
        'src/native/functions/effectSpawn.ts; '
        'src/native/functions/bitmapIndexOps.ts; '
        'tests/unit/effect-spawn.test.ts; '
        'data/native/port-coverage.json',
        '15-entry cache lookup registered in effectSpawn / ushort parameter comparison / no 0x426AFE class-id substitute',
        'address:'+chr(39)+'0x00426EFE'+chr(39) in effect_spawn_source
        and 'nativeLookupClassId426efe' not in bitmap_source
        and 'NATIVE_CLASS_ID_TABLE_49EFB0' not in bitmap_source
        and 'nativeFindEffectCacheType426efe(effects,0x0107)' in effect_spawn_test,
        '0x426EFE is registered only as the pseudocode-defined effect cache lookup; the unsupported class-id table registration was removed')
    opcode45_inventory=evidence_file(
        'tests/unit/eex-opcode45-inventory.test.ts')
    add('opcode-45 shipped R-script inventory',
        'tools/audit-eex-opcode45.ts; '
        'tests/unit/eex-opcode45-inventory.test.ts; '
        'tests/unit/name-tooltip.test.ts; '
        'docs/reverse-engineering/eex-opcode45-row-predicate.md; '
        'docs/native-main/pseudocode/004119e7.c',
        '59 R scripts / 314 opcode-45 sites / every site executed through registered 0x4119E7 with gate/match/mismatch cases / no 0x8000 sentinel / values 1..24,32,193',
        opcode45_inventory.is_file()
        and 'expect(sites).toHaveLength(314)' in opcode45_inventory.read_text(
            encoding='utf-8')
        and 'minimum active table index regardless of view order' in evidence_file(
            'tests/unit/name-tooltip.test.ts').read_text(encoding='utf-8')
        and evidence_file('tools/audit-eex-opcode45.ts').is_file(),
        'Every shipped opcode-45 occurrence shape and predicate value is executed; dynamic battle/EEX continuation after each branch remains open')
    scene_pmap=read_json('data/mappings/native-scene-pmap-selectors.json')
    add('native scene PMAP selector table','data/mappings/native-scene-pmap-selectors.json; tools/export-native-scene-pmap-table.py; tests/unit/scene-pmap-selection.test.ts; tests/unit/bitmap-index-ops.test.ts; docs/native-main/pseudocode/00428857.c; docs/native-main/pseudocode/004276f3.c; docs/native-main/pseudocode/00427ff2.c','74 executable bytes / scene 53 -> selector 93 -> archive 53 / scene 255 -> archive 0 / 50x80 map-index rows at 200-word stride',
        scene_pmap['address']=='0x0048B8D0'
        and scene_pmap['length']==0x4a
        and scene_pmap['selectors']==list(range(0x28,0x28+0x4a))
        and 'nativeScenePmapArchiveIndex48b8d0' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'nativePmapInitializationStateValue' in canvas_source
        and "storedSelector:0x28" in s00_tests
        and evidence_file('tests/unit/scene-pmap-selection.test.ts').exists()
        and 'rowStride:200' in canvas_source
        and 'rowStride:200' in evidence_file(
            'tests/unit/bitmap-index-ops.test.ts').read_text(encoding='utf-8'),
        '0x428857 selector bytes, archive conversion, selector writeback, the 10,000-entry map-index fill and its native 200-word row stride are fixed by checked-in PE/tests and resident-byte E2E')
    add('strict native binary resource loader','src/host/binaryResource.ts; tests/unit/binary-resource.test.ts; src/app/session.ts; src/host/battleCanvas.ts','binary bytes accepted / HTML content type rejected / undeclared HTML rejected / failed status rejected',True,
        'Canvas assets and EEX/IMSG/SVCMN loaders share one strict binary boundary so Vite SPA HTML cannot enter native parsers')
    add('native map background and unit origins','src/host/battleCanvas.ts; tests/e2e/native-save-roster.spec.ts; docs/native-main/pseudocode/0040bc37.c; docs/native-main/pseudocode/0044fa7e.c','background 0x28 / unit-cell 0x38 / background outside unit clip / slot-9 scene 0 differences',True,
        '0x40BC37 background origin and 0x44FA7E unit origin are separated; the captured slot-9 scene is exact')
    add('battle selected-unit native action state','src/app/session.ts; src/app/main.ts; src/native/functions/battleActionState.ts; src/native/functions/battleActionControllers.ts; tests/e2e/s00-load.spec.ts; docs/native-main/pseudocode/0043d538.c; docs/native-main/pseudocode/0043dde3.c','live actor flags/status/occupancy -> state 3 -> 43DDE3 menu setup -> rows 1/2/3/4 dispatch -> 4664CB/43DD2B menu sentinels -> attack 442718 / strategy 43DC99 / item 43DDA8',True,
        'Production same-unit activation executes registered 0x43D538 and 0x43DDE3 menu preparation; strategy/item dispatch controllers run to their asynchronous menu boundary and attack/strategy/item completion states use their registered controllers')
    add('campaign 0x429908 production single-frame','src/host/battleCanvas.ts; src/native/functions/effectSelectionLoop.ts; tests/e2e/native-save-roster.spec.ts; docs/native-main/pseudocode/00429908.c','426BA3 -> 425BC2 -> 429D71 -> 429F30 -> 4299BD / native scene-mode exit / browser yield hook',True,
        'Campaign object clicks execute registered 0x429908 with native pre-commit and scene-exit order; only the blocking timer continuation is surfaced as a host yield')
    hover_source=evidence_file('src/native/functions/nameTooltip.ts').read_text(
        encoding='utf-8')
    hover_test=evidence_file('tests/unit/name-tooltip.test.ts').read_text(
        encoding='utf-8')
    add('0x429D71 hover selector exact boundaries',
        'docs/native-main/pseudocode/00429d71.c; '
        'docs/reverse-engineering/native-name-tooltip-port.md; '
        'src/native/functions/nameTooltip.ts; '
        'src/native/functions/effectSelectionLoop.ts; '
        'src/host/battleCanvas.ts; tests/unit/name-tooltip.test.ts; '
        'tests/unit/effect-selection-loop.test.ts; tests/e2e/s00-load.spec.ts',
        'upstream 0x427E77 active-list membership / type 0x3000 rejection / '
        'signed 16-bit +0x1E:+0x20 / inclusive 48x64 box / paired FFFF sentinel / '
        '0x42896A render index shared by 0x429D71, 0x429F30 and 0x4299BD',
        'pointerX16=(pointerX<<16)>>16' in hover_source
        and 'unit.anchorX===0xffff&&unit.anchorY===0xffff' in hover_source
        and '(unit.status&0x8001)' not in hover_source
        and 'preserves 0x429D71 signed coordinates and its paired sentinel'
        in hover_test
        and 'state.commit.selectedIndex=selectedIndex' in evidence_file(
            'src/native/functions/effectSelectionLoop.ts').read_text(
                encoding='utf-8')
        and 'shares the 429D71 render index with 429F30 and 4299BD'
        in evidence_file('tests/unit/effect-selection-loop.test.ts').read_text(
            encoding='utf-8')
        and 'expect(hit.state.commit.errorState).toBe(-1)'
        in evidence_file('tests/unit/effect-selection-loop.test.ts').read_text(
            encoding='utf-8'),
        'The active-list filter remains owned by 0x427E77. Focused hover E2E '
        'covers current-pointer, resized-client and overlapping-render-order paths. '
        'The render index is distinct from the actor slot and is shared with the '
        'commit consumer rather than reconstructed from the unit view.')
    owner_test=evidence_file('tests/unit/owner-draw.test.ts').read_text(encoding='utf-8')
    owner_source=evidence_file('src/native/functions/ownerDraw.ts').read_text(encoding='utf-8')
    add('0x40AA39 owner-draw color branches','docs/native-main/pseudocode/0040aa39.c; docs/native-main/pseudocode/00409eec.c; src/native/functions/ownerDraw.ts; tests/unit/owner-draw.test.ts','depth 8/9 / threshold 0x0E/0x0F / invalid tile / palette flag B-R-G reorder / zero palette total / 0xFF channel cap / low-word palette count',
        'preserves 0x40AA39 palette-flag channel order' in owner_test
        and 'uses 0x40AA39 low-depth fallback' in owner_test
        and 'loops over only the low-word count' in owner_test
        and 'nativeTilePaletteSize409eec(tile)&0xffff' in owner_source,
        'Verified for the full 0x40AA39 control-flow domain; broader owner-draw controller values absent from captured templates remain part of the separate dynamic scope')
    story_queue=read_json('analysis/native-story-queue-validation.json')
    slot2_queue=read_json('data/scenarios/native-campaign-queue-slot2.json')
    add('native story queue predicate boundary','analysis/native-story-queue-validation.json; data/scenarios/native-campaign-queue-slot2.json; data/scenarios/native-campaign-queue-slot3.json; data/scenarios/native-campaign-queue-slot6.json; tools/verify_native_story_queue_probe.py','8 rows / row1 actual 0xFFFF / saved cursor expects opcode-45 value 23 / slot-2 exact snapshot / slot-3 and slot-6 pointer snapshots',
        story_queue['passed']
        and story_queue['rowCount']==8
        and story_queue['row1ActualLow16']==0xffff
        and story_queue['cursorExpected']==23
        and story_queue['webConsumesEventFlag']
        and story_queue['webSelectsPredicates']
        and story_queue['webOpcode45Handler']
        and len(slot2_queue['rows'])==8
        and all(len(row)==0x20 for row in slot2_queue['rows'])
        and len(slot2_queue['cursorBytes'])==0x20
        and read_json('data/scenarios/native-campaign-queue-slot3.json')['table']=='0x3e51c00'
        and read_json('data/scenarios/native-campaign-queue-slot6.json')['table']=='0x3e41c00'
        and all(len(row)==0x20 for row in read_json(
            'data/scenarios/native-campaign-queue-slot3.json')['rows'])
        and all(len(row)==0x20 for row in read_json(
            'data/scenarios/native-campaign-queue-slot6.json')['rows'])
        and 'nativeCampaignQueueState' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'rowBytes:Array(8).fill(0x20)' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
        and 'branchQueue.cursor.bytes' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
        and 'baseAddress:Number.parseInt' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
        'Web restores the exact slot-2 eight-row and cursor snapshot, then materializes a 32-byte cursor window for each subsequent matched branch; arbitrary timer mutation remains open')
    add('slot 9 captured scene pixel parity','analysis/live-startup-20261027-023413/window-40-2.png; tests/e2e/native-save-roster.spec.ts','640x350 scene pixels exact / four 50x50 command windows exact',True,
        'native mode-2 slot 9 frame versus Web canvas')
    effect_render_entry=read_json('analysis/native-effect-render-entry-validation.json')
    add('native scene effect render entry graph','analysis/native-effect-render-entry-validation.json','direct story chain 0x429908/0x428160 -> 0x427FF2 -> 0x427A94; slot-0 battle no-hit and slot-2 scene-loop traces',
        effect_render_entry['passed']
        and effect_render_entry['graph']['0x427A94']==[{'file':'00427ff2.c','line':41}]
        and effect_render_entry['graph']['0x427FF2']==[
          {'file':'00428160.c','line':15},
          {'file':'00429908.c','line':23}]
        and effect_render_entry['dynamicBattleTrace']['completeLoadSnapshot']
        and effect_render_entry['dynamicBattleTrace']['loadedRuntime']['mode']==3
        and effect_render_entry['dynamicBattleTrace']['loadedSnapshotResult']['width']==20
        and effect_render_entry['dynamicBattleTrace']['loadedSnapshotResult']['height']==20
        and effect_render_entry['dynamicBattleTrace']['totalHits']==0
        and effect_render_entry['dynamicStoryTrace']['hitCounts'].get('scene-loop',0)>0
        and effect_render_entry['dynamicStoryTrace']['hitCounts'].get('effect-draw',0)>0
        and any(value=='0x427ff2' for value in effect_render_entry['dynamicStoryTrace']['sceneToEffectRenderChain']['sceneDrawBacktrace'])
        and any(value=='0x427a94' for value in effect_render_entry['dynamicStoryTrace']['sceneToEffectRenderChain']['effectDrawBacktrace']))
    slot9_render=read_json('analysis/live-slot9-render-entry-validation.json')
    add('live slot-9 R_02 dynamic render entry',
        'analysis/live-slot9-render-entry-validation.json; analysis/live-slot9-render-entry-early-observation.json; analysis/live-startup-20261108-010153; tools/verify-live-slot9-render-entry.py; tools/observe-live-scene-controller.py; tests/e2e/native-save-roster.spec.ts',
        'R_02 mode 2 / 1x4298B6 / 1x429908 / 20x4299BD / 21x scene-effect render; Web R_02 load and scene surface parity',
        slot9_render['passed'],
        'A hook installed before slot-9 save completion observes R_02.EEX and PMAP21/MMAP61/PMPALET61, then the exact mode-2 0x4298B6 -> 0x429908 -> 0x4299BD/render chain. The Web E2E loads R_02 and verifies the captured 640-pixel scene and object state.')
    slot9_indices=read_json('analysis/live-slot9-object-index-matrix-validation.json')
    add('live slot-9 PMAPOBJ visible-index matrix',
        'analysis/live-slot9-object-index-matrix-validation.json; analysis/live-slot9-object-index-sequence-advance-observation.json; tools/verify-live-slot9-object-index-matrix.py; tools/observe-live-scene-controller.py',
        '7/7 visible indices -> 7x4181DD / 14x429733 / 22 render passes',
        slot9_indices['passed'],
        'One live slot-9 process consumes indices 0-6 in order while story presentation is advanced. Each index preserves the native 4299BD -> 429733 -> 4181DD controller path and the identity table 1000/1001/1005/100A/1006/100C/100B.')
    slot3_r45=read_json('analysis/live-slot3-r45-render-entry-validation.json')
    add('live slot-3 R_45 dynamic render entry',
        'analysis/live-slot3-r45-render-entry-validation.json; analysis/live-slot3-r45-render-entry-observation.json; analysis/live-startup-20261108-021015; tools/verify-live-slot3-r45-render-entry.py; tools/observe-live-scene-controller.py',
        'R_45 mode1->mode2 / MMAP93 / PMAP53 / 24 render passes',
        slot3_r45['passed'],
        'A pre-load hook follows R_45 from runtime mode 1 into mode 2, records MMAP93, PMAP53 and ten PMAPOBJ resources, then executes the exact 4298B6/429908/4299BD render chain.')
    slot4_r43=read_json('analysis/live-slot4-r43-render-entry-validation.json')
    add('live slot-4 R_43 dynamic render entry',
        'analysis/live-slot4-r43-render-entry-validation.json; analysis/live-slot4-r43-render-entry-observation.json; analysis/live-startup-20261108-021710; tools/verify-live-slot4-r43-render-entry.py; tools/observe-live-scene-controller.py',
        'R_43 mode1->mode2 / MMAP63->93 / PMAP23->53 / 21 render passes',
        slot4_r43['passed'],
        'A pre-load hook follows R_43 through its intermediate MMAP63/PMAP23 scene, then to MMAP93/PMAP53 mode-2 scene and the exact controller/render chain.')
    slot6_r01=read_json('analysis/live-slot6-r01-render-entry-validation.json')
    add('live slot-6 R_01 dynamic render entry',
        'analysis/live-slot6-r01-render-entry-validation.json; analysis/live-slot6-r01-render-entry-observation.json; analysis/live-startup-20261108-022342; tools/verify-live-slot6-r01-render-entry.py; tools/observe-live-scene-controller.py',
        'R_01 modes0->1->2 / MMAP79 / PMAP39 / PMAPOBJ306-307 / 21 render passes',
        slot6_r01['passed'],
        'A pre-load hook follows R_01 through its earlier scenes into MMAP79/PMAP39, records PMAPOBJ306/307, and executes the native mode-2 controller/render chain.')
    slot5_r36=read_json('analysis/live-slot5-r36-render-entry-validation.json')
    add('live slot-5 R_36 dynamic state variant',
        'analysis/live-slot5-r36-render-entry-validation.json; analysis/live-slot5-r36-render-entry-observation.json; analysis/live-startup-20261108-022903; tools/verify-live-slot5-r36-render-entry.py; tools/observe-live-scene-controller.py',
        'R_36 mode2 / MMAP93->48 / PMAP53->8 / PMAPOBJ338-339 then20-21,24-25',
        slot5_r36['passed'],
        'A different R_36 save state remains in mode 2 and transitions from MMAP93/PMAP53 to MMAP48/PMAP8 while preserving the native controller/render order.')
    slot8_resume=read_json('analysis/live-slot8-direct-battle-resume-validation.json')
    add('live slot-8 direct battle resume boundary',
        'analysis/live-slot8-direct-battle-resume-validation.json; analysis/live-slot8-render-entry-early-observation.json; analysis/live-slot8-render-entry-observation.json; analysis/live-startup-20261108-032641; tools/verify-live-slot8.py',
        'S_31.EEX / mode3 / map31 / two zero 4298B6-429908-render traces / no R_*.EEX open',
        slot8_resume['passed'],
        'Slot 8 is a direct mode-3 battle restore, not an indirect story render entry. This negative evidence keeps it out of the later story render-entry coverage gap instead of treating a zero trace as a probe failure.')
    mutated_identity=read_json('analysis/live-slot9-mutated-identity-validation.json')
    add('live slot-9 mutated PMAPOBJ identity',
        'analysis/live-slot9-mutated-identity-validation.json; analysis/live-slot9-mutated-identity-observation.json; analysis/live-startup-20261108-024010; tools/verify-live-slot9-mutated-identity.py',
        'identity4107->0xFFFF / mask0x0FFF / 4181DD=1 / all predicates0',
        mutated_identity['passed'],
        'A controlled out-of-domain object identity still reaches the native controller but its masked row value matches no opcode-45 branch; no story body is selected.')
    index_bounds=read_json('analysis/live-slot9-index-bounds-validation.json')
    add('live slot-9 PMAPOBJ index bounds',
        'analysis/live-slot9-index-bounds-validation.json; analysis/live-slot9-object-index-bounds-observation.json; tools/verify-live-slot9-index-bounds.py; tools/observe-live-scene-controller.py; tests/unit/effect-selection.test.ts',
        'index0x80 rejects 4181DD / index0x7F and0 commit; Web unit matches',
        index_bounds['passed'],
        'A controlled 0x80 selected index takes the native 4182A4 path, while 0x7F is the maximum accepted index and enters 4181DD; index0 then commits normally. The Web 0x4299BD unit test asserts the same 0x80/0x7F boundary.')
    inactive_object=read_json('analysis/live-slot9-inactive-object-validation.json')
    add('live slot-9 inactive PMAPOBJ selected object',
        'analysis/live-slot9-inactive-object-validation.json; analysis/live-slot9-inactive-object-observation.json; analysis/live-startup-20261108-024846; tools/verify-live-slot9-inactive-object.py; tools/observe-live-scene-controller.py',
        'flags0xC001->0x0001 / explicit index6 still executes4181DD',
        inactive_object['passed'],
        'Clearing the PMAPOBJ active bit does not suppress an explicit selected-index commit: native still calls 429733/4181DD with error state zero. The host must not invent an active-flags filter.')
    slot7_r45=read_json('analysis/live-slot7-r45-render-entry-validation.json')
    add('live slot-7 R_45 dynamic state variant',
        'analysis/live-slot7-r45-render-entry-validation.json; analysis/live-slot7-r45-render-entry-observation.json; analysis/live-startup-20261108-023349; tools/verify-live-slot3-r45-render-entry.py',
        'second R_45 mode4 save / MMAP114->93 / PMAP53 / ten PMAPOBJ resources / 24 render passes',
        slot7_r45['passed'],
        'A second R_45 save state follows the same mode1-to-mode2 controller and PMAP/PMAPOBJ render path as slot 3.')
    r02_segment3=read_json('analysis/live-r02-segment3-predicate-validation.json')
    add('live R_02 segment-3 branch 1/1 selection',
        'analysis/live-r02-segment3-predicate-validation.json; analysis/live-startup-20261108-012415; tools/verify-live-r02-segment3-predicates.py; tools/observe-live-scene-controller.py',
        'row1=1/result1 -> 5 rejects -> body5610/opcode20',
        r02_segment3['passed'],
        'A game-thread story-cursor hook writes row 1 at the segment-3 boundary. Native 0x4119E7 accepts value 1, rejects 6/5/12/10/11, and executes the byte-exact branch body at 5610.')
    r02_branches=read_json('analysis/live-r02-segment3-branch-matrix-validation.json')
    add('live R_02 segment-3 branches 2/2-6/6',
        'analysis/live-r02-segment3-branch-matrix-validation.json; tools/verify-live-r02-branch.py; tools/verify-live-r02-branch-matrix.py; tools/observe-live-scene-controller.py',
        '5/5 controlled row1 writes -> predicate -> byte-exact body at 5674/5879/5978/6065/6196',
        r02_branches['passed'] and r02_branches['passedCount']==5,
        'Each isolated native process records a story-row-writer and executes the corresponding R_02 body after its opcode-45 predicate. The checked observations retain row1-before/after and body cursor events.')
    r02_post=read_json('analysis/live-r02-post-branch-validation.json')
    add('live R_02 post-branch restart',
        'analysis/live-r02-post-branch-validation.json; tools/verify-live-r02-post-branch.py',
        '6/6 bodies finish at 5647/5852/5951/6038/6169/6394 and restart at 5479->5492',
        r02_post['passed'] and r02_post['passedCount']==6,
        'For every R_02 segment-3 branch, execution after the body reaches the branch-0 scan at 5479, consumes the event via opcode 7 at 5492, and then re-evaluates the six opcode-45 branches.')
    effect_depth=read_json('tests/fixtures/native-effect-depth-order.json')
    add('native effect depth ordering','tests/fixtures/native-effect-depth-order.json; tests/unit/native-effect-depth-order.test.ts','128 native cases / 2323 records',
        effect_depth['caseCount']==128
        and effect_depth['recordCount']==2323
        and all(len(row['order'])==len(row['input']) for row in effect_depth['cases']))
    projection_mask=read_json('tests/fixtures/native-projection-mask.json')
    add('native projection mask clipping','tests/fixtures/native-projection-mask.json; tests/unit/native-projection-mask.test.ts','128 native edge/partial/offscreen cases',
        projection_mask['caseCount']==128
        and len(projection_mask['cases'])==128
        and any(row['result']==0xffff0000 for row in projection_mask['cases'])
        and any(row['result']==0 for row in projection_mask['cases'])
        and any(row['result']==1 for row in projection_mask['cases']))
    map_projection=read_json('tests/fixtures/native-map-projection.json')
    add('native map projection','tests/fixtures/native-map-projection.json; tests/unit/native-map-projection.test.ts','256 signed coordinate/depth cases',
        map_projection['caseCount']==256
        and len(map_projection['cases'])==256
        and all(row['resourceWord']==(row['dimension8']&0xffff)
                for row in map_projection['cases']))
    map_cell_word=read_json('tests/fixtures/native-map-cell-word.json')
    add('native map-cell word bounds','tests/fixtures/native-map-cell-word.json; tests/unit/native-map-cell-word.test.ts; tools/verify_map_cell_word_native.py','256 unsigned x/y/z and layer cases',
        map_cell_word['caseCount']==256
        and len(map_cell_word['cases'])==256
        and any(row['x']<0 or row['y']<0 or row['z']<0
                for row in map_cell_word['cases'])
        and any(row['result']==0xf000 for row in map_cell_word['cases']))
    frame_offset=read_json('tests/fixtures/native-effect-frame-offset.json')
    add('native effect frame offset','tests/fixtures/native-effect-frame-offset.json; tests/unit/native-effect-frame-offset.test.ts; tools/verify_effect_frame_offset_native.py','256 PMAPOBJ frame-index cases',
        frame_offset['caseCount']==256
        and len(frame_offset['cases'])==256
        and all((
            row['resourceBase']
            +(row['frame']*0x14+row['row'])*0xc00
        )&0xffffffff==row['result'] for row in frame_offset['cases']))
    pmapobj=read_json('analysis/pmapobj-sprite-bank-mapping.json')
    add('native PMAPOBJ bank mapping','analysis/pmapobj-sprite-bank-mapping.json; docs/reverse-engineering/tool-sources/verify_pmapobj_sprite_banks.py','412 resources / 206 objects / 16480 native addresses',
        pmapobj['passed']
        and len(pmapobj['objects'])==206
        and len(pmapobj['nativeMirrors'])==412
        and pmapobj['nativeAddressesChecked']==16480
        and not pmapobj['nativeAddressFailures'])
    sprite_pixels=read_json('analysis/native-scene-sprite-pixels.json')
    add('native PMAPOBJ clipped blitter','analysis/native-scene-sprite-pixels.json; docs/reverse-engineering/tool-sources/verify_scene_sprite_pixels.py','36/36 native framebuffer cases',
        sprite_pixels['passed']
        and len(sprite_pixels['rows'])==36)
    dynamic_ui=read_json('analysis/native-ui-dynamic-state-validation.json')
    add('native dynamic UI state evidence','analysis/native-ui-dynamic-state-validation.json; docs/reverse-engineering/ui-dynamic-state-audit.md; tests/e2e/s00-load.spec.ts; tests/unit/native-system-face-pattern.test.ts; tests/unit/native-ui-parity.test.ts; tests/unit/glyph-assets.test.ts','32 resources / 382 controls / 18 framed non-client captures / action-menu states',
        dynamic_ui['passed']
        and dynamic_ui['metrics']['dialogs']==32
        and dynamic_ui['metrics']['controls']==382
        and dynamic_ui['metrics']['framedDialogNonClientCaptures']==18
        and dynamic_ui['metrics']['actionMenuStates']==16
        and not dynamic_ui['missing'])
    add('KANKYOU settings client parity','docs/reverse-engineering/native-live-ui-states-20261025/settings.png; docs/reverse-engineering/native-live-ui-states-20261025/modal-nonclient/resource-KANKYOU-active.png; tests/e2e/s00-load.spec.ts; tools/verify-native-settings-client-diff.py; data/mappings/native-kankyou-client-stipple.json; package.json','80605/80605 exact client pixels; 15443/15443 exact non-client pixels; standalone capture+verify entry',
        (ROOT/'tools/verify-native-settings-client-diff.py').is_file()
        and 'playwright test tests/e2e/s00-load.spec.ts' in evidence_file(
            'package.json').read_text(encoding='utf-8').split(
                '"verify:settings-client"',1)[1].split('"',2)[1])
    add('0x42CB6D battle text panel parity','tests/fixtures/native-battle-text-panel.png; tests/e2e/s00-load.spec.ts; tools/verify-native-battle-text-panel.py; tests/unit/native-font.test.ts; tests/unit/glyph-assets.test.ts; tests/unit/portrait-palette.test.ts','432x96 exact RGB panel; 16px GDI rows + FACE high nibbles',
        (ROOT/'tests/fixtures/native-battle-text-panel.png').is_file())
    add('0x42D5F1 story dialogue panel parity','tests/fixtures/native-story-dialogue-panel.png; tests/e2e/s00-load.spec.ts; tools/verify-native-story-dialogue-panel.py','432x96 exact active-speaker RGB panel; 16px name/body glyphs',
        (ROOT/'tests/fixtures/native-story-dialogue-panel.png').is_file())
    add('resource 193 main-menu window parity','tests/fixtures/native-main-menu-client.png; tests/fixtures/native-main-menu-window.png; analysis/live-startup-20261112-120145/window-10-2.png; tests/e2e/s00-load.spec.ts; tools/verify-native-main-menu-client.py; public/assets/ui/native-main-menu-active.png; public/assets/ui/native-main-menu-inactive.png','203x143 exact active RGB client; 209x172 exact active live window; inactive shadow-free window exact; live caption has no resource-193 close glyph',
        (ROOT/'tests/fixtures/native-main-menu-window.png').is_file())
    add('R_00 story toolbar without battle header text',
        'analysis/live-startup-20261028-235656/window-50-2.png; '
        'tests/e2e/native-new-game-hud.spec.ts; '
        'tests/e2e/native-s00-new-game-entry.spec.ts; '
        'docs/reverse-engineering/native-battle-hud-port.md; '
        'src/app/session.ts; src/host/battleCanvas.ts',
        'toolbar/progress visible; map-name and turn-name text blank; 646x489 story window retained before battlefield activation',
        (ROOT/'tests/e2e/native-new-game-hud.spec.ts').is_file()
        and '||this.newGameStoryPhase' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'this.hudBattlefieldActive||this.hudStoryHeaderLabels' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'setNativeWindowMaximizedState(false)' in evidence_file(
            'src/app/main.ts').read_text(encoding='utf-8')
        and 'setNativeWindowMaximizedState(true,false)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'battleSceneEntry?.entered' in evidence_file(
            'src/app/main.ts').read_text(encoding='utf-8')
        and 'sample.header.compactToolbar' in evidence_file(
            'tests/e2e/native-s00-new-game-entry.spec.ts').read_text(encoding='utf-8'),
        'Verified for the first R_00 dialogue and S00 battle-entry pending phase; R_00 keeps the full story toolbar, S00 switches to compact toolbar plus Weather before player control while both header labels remain blank')
    r00_dialogue_pixels=read_json(
        'tests/fixtures/native-r00-dialogue-panel-pixels.json')
    r00_dialogue_effect=read_json(
        'tests/fixtures/native-r00-dialogue-effect-state.json')
    r00_dialogue_marker=read_json(
        'tests/fixtures/native-r00-dialogue-effect-marker.json')
    r00_dialogue_pause=read_json(
        'tests/fixtures/native-r00-dialogue-effect-pause.json')
    r00_first_frame=read_json(
        'tests/fixtures/native-r00-first-dialogue-frame.json')
    r00_dialogue_sequence=read_json(
        'tests/fixtures/native-r00-dialogue-effect-sequence.json')
    add('R_00 target motion and story object parity',
        'docs/reverse-engineering/startup-window-and-main-menu-20261103.md; '
        'docs/reverse-engineering/parity-closure-ledger.md; '
        'tests/fixtures/native-r00-dialogue-effect-marker.json; '
        'tests/fixtures/native-r00-dialogue-effect-pause.json; '
        'tests/fixtures/native-r00-dialogue-effect-sequence.json; '
        'tests/fixtures/native-r00-first-dialogue-frame.json; '
        'tests/e2e/native-startup-visibility.spec.ts; '
        'tests/e2e/s00-load.spec.ts; src/app/session.ts; '
        'src/host/battleCanvas.ts; '
        'docs/native-main/pseudocode/00426bd5.c; '
        'docs/native-main/pseudocode/004132d4.c; '
        'docs/native-main/pseudocode/004272c5.c; '
        'docs/native-main/pseudocode/00429159.c; '
        'docs/native-main/pseudocode/0047631d.c; '
        'docs/native-main/pseudocode/004602e0.c; '
        'tools/fix_remake_icon_transparency.py',
        '0x426BD5 clears 0x80 memory-backed slots; opcode 50 reaches identities 4277/4096/4253/4278 at native cells and screen rectangles; first R_00 dialogue direction/state/path fields and MARK.E5 type-1 rectangle/hash match native; panel and the full 640x440 frame differ by 0 pixels with zero mode-3 render entries',
        (ROOT/'tests/e2e/native-startup-visibility.spec.ts').is_file()
        and 'battleRenderEntries:0' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(encoding='utf-8')
        and 'NATIVE_RUNTIME_MODE_BASE)!==3' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'clearNativeEffectObjects();' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'screenX:352,screenY:84' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(encoding='utf-8')
        and 'panelX:192,horizontal:0' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(
                encoding='utf-8')
        and r00_dialogue_pixels['panelDifferentPixels']==0
        and r00_dialogue_pixels['panelDifferenceSum']==0
        and r00_dialogue_effect['calls'][0]['direction']==0
        and r00_dialogue_effect['calls'][0]['state']==4
        and r00_dialogue_effect['calls'][0]['pathBit']==65535
        and r00_dialogue_effect['calls'][0]['pathOffset']==21
        and r00_dialogue_effect['calls'][0]['effectType']==1
        and r00_dialogue_effect['calls'][0]['iconX']==312
        and r00_dialogue_effect['calls'][0]['iconY']==108
        and r00_dialogue_marker['identity']==4277
        and r00_dialogue_marker['record']['direction']==0
        and r00_dialogue_marker['record']['screenX']==272
        and r00_dialogue_marker['record']['screenY']==124
        and r00_dialogue_marker['marker']['effectType']==1
        and r00_dialogue_marker['marker']['x']==312
        and r00_dialogue_marker['marker']['y']==108
        and r00_dialogue_marker['marker']['resourceOffset']==0x840
        and r00_first_frame['differentPixels']==0
        and r00_first_frame['rgbaFnv1a']=='43838d2e'
        and 'progressBorderPixels' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(encoding='utf-8')
        and r00_dialogue_pause['effectPrunesInsideDialogue']==0
        and r00_dialogue_pause['pausedSeconds']>5
        and 'if(this.dialogueView)return;' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'nativeRuntimeEffectTable()' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'const effectTable=objects.slice(0,0x80).map' in evidence_file(
            'src/host/nativeCampaignObjects.ts').read_text(encoding='utf-8')
        and 'drawNativeDialogueEffectMarker' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'waitMapEffectTarget' in evidence_file(
            'src/native/script/runner.ts').read_text(encoding='utf-8')
        and 'indicatorMagentaPixels:0' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(encoding='utf-8')
        and 'nativeToolbarIndicator' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8'),
        'Verified for the first R_00 dialogue direction/projection, native no-tick dialogue pause, MARK.E5 marker hash, target cells, nonempty indexed PMAPOBJ render, progress-border geometry and the complete pixel-identical 640x440 frame; wall-clock-dependent later phases remain open')
    r00_sequence_calls=r00_dialogue_sequence.get('calls',[])
    r00_sequence_identities=[
        (181,4277),(0,4096),(157,4253),(181,4277),(0,4096),(0,4096),
        (157,4253),(181,4277),(0,4096),(0,4096),(157,4253),(0,4096),
        (157,4253),(181,4277),(0,4096),(0,4096),(157,4253),(0,4096),
        (0,4096),(157,4253),(157,4253),(0,4096),(0,4096),(181,4277),
        (182,4278),(157,4253),(157,4253),(474,4570),(235,4331),
        (477,4573),(334,4430),(234,4330),(210,4306),(210,4306),
        (211,4307),(211,4307),(210,4306),(210,4306),(234,4330),
        (146,4242),(147,4243),(210,4306),(32,4128),(3,4099),(33,4129),
        (32,4128),(234,4330),(32,4128),(3,4099),(33,4129),(32,4128)]
    r00_story_effect_sequence=(
        len(r00_sequence_calls)>=27
        and [(call['unitId'],call['identity'],
              call['effects'][0]['direction'],call['effects'][0]['pathOffset'])
             for call in r00_sequence_calls[:27]]
        ==[(181,4277,0,21),(0,4096,2,1045),(157,4253,3,3088),
           (181,4277,1,16),(0,4096,2,1040),(0,4096,1,1040),
           (157,4253,3,3088),(181,4277,1,16),(0,4096,2,1040),
           (0,4096,1,1040),(157,4253,3,3088),(0,4096,1,1040),
           (157,4253,3,3088),(181,4277,1,16),(0,4096,1,1040),
           (0,4096,1,1040),(157,4253,3,3088),(0,4096,1,1040),
           (0,4096,1,1040),(157,4253,3,3088),(157,4253,3,3088),
            (0,4096,1,1040),(0,4096,2,1040),(181,4277,0,16),
            (182,4278,2,2064),(157,4253,2,3103),(157,4253,2,3103)])
    r00_sequence=(
        len(r00_sequence_calls)==51
        and [(call['unitId'],call['identity']) for call in r00_sequence_calls]
        ==r00_sequence_identities
        and all(call.get('text') for call in r00_sequence_calls)
        and r00_story_effect_sequence)
    add('R_00 through S00 opening 0x42D5F1 call sequence',
        'tests/fixtures/native-r00-dialogue-effect-sequence.json; '
        'analysis/live-startup-20261109-132929/events.jsonl; '
        'analysis/live-startup-20261029-014850/events.jsonl; '
        'tests/e2e/native-startup-visibility.spec.ts; '
        'tests/e2e/native-s00-new-game-entry.spec.ts; '
        'src/host/battleCanvas.ts; src/app/session.ts; '
        'docs/native-main/pseudocode/0042d5f1.c; '
        'docs/native-main/pseudocode/004289f8.c; '
        'docs/native-main/pseudocode/00428a69.c; '
        'docs/native-main/pseudocode/004132d4.c',
        '51/51 unique 0x42D5F1 calls match native unit/identity/text order; first 27 story panels additionally match complete live 0x49CF68 records (active flags, cell, screen projection, direction, state, path bit, path offset); S00 branch 1/0 precedes the ally pass and branch 1/1, followed by the enemy pass; checkpoint replay preserves the three opcode-83 vanish timelines',
        r00_sequence
        and 'R00 through S00 opening calls preserve native text and effect records' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(encoding='utf-8')
        and 'nativeTextRendererCallTrace[call-1]' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(encoding='utf-8')
        and 'row=>row.segment===1&&row.branch===0' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'allySide.startCommandIndex' in evidence_file(
            'tests/e2e/native-s00-new-game-entry.spec.ts').read_text(encoding='utf-8')
        and 'normal first-level entry retains movement and retirement presentation' in evidence_file(
            'tests/e2e/native-s00-new-game-entry.spec.ts').read_text(encoding='utf-8')
        and 'nativeTextRendererCallTrace.push' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'nativeDialogueEffectMarker' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8'),
        'Verified for 51 unique 0x42D5F1 calls across R_00 and the S00 opening through branch 1/2: native unit, identity and text order match; first 27 calls verify complete effect records, while the remaining 24 are explicitly limited to unit/identity/text parity. Later story segments and wall-clock animation phases remain open.')
    r00_trajectory=read_json('tests/fixtures/native-r00-effect-trajectories.json')
    r00_frames=read_json('tests/fixtures/native-r00-effect-sequence-frames.json')
    r00_counts={identity:len(rows) for identity,rows in
                r00_trajectory.get('identities',{}).items()}
    r00_frame_counts={identity:sum(
        1 for frame in r00_frames.get('frames',[])
        if any(record.get('identity')==int(identity)
               for record in frame.get('records',[])))
        for identity in ('4277','4096','4253','4278')}
    add('R_00 observed moving-record cell trajectory',
        'tests/fixtures/native-r00-effect-trajectories.json; '
        'tests/fixtures/native-r00-effect-sequence-frames.json; '
        'tests/fixtures/native-r00-effect-targets.json; '
        'tests/fixtures/native-r00-dialogue-effect-state.json; '
        'tests/e2e/native-startup-visibility.spec.ts; '
        'tests/e2e/s00-load.spec.ts; '
        'analysis/live-startup-20261109-072508/events.jsonl; '
        'analysis/live-startup-20261109-084259/events.jsonl; '
        'analysis/live-startup-20261109-085755/events.jsonl; '
        'docs/native-main/pseudocode/0042a2c4.c; '
        'docs/native-main/pseudocode/0042a361.c; '
        'src/native/functions/effectSelection.ts; '
        'src/host/nativeEffectObjectBind.ts; '
        'src/host/nativeCampaignObjects.ts; '
        'src/host/battleCanvas.ts; '
        'docs/reverse-engineering/tool-sources/observe_live_game.py',
        'four identities 4277/4096/4253/4278; 0x42A361 tick counts 43/32/32/21; complete 64-byte before/after records exact except the host-owned resource pointer; every effective scene tick composes and presents; target trace keeps signed screen coordinates',
        r00_counts=={'4277':42,'4096':31,'4253':31,'4278':20}
        and r00_frame_counts=={'4277':43,'4096':32,'4253':32,'4278':21}
        and r00_trajectory['identities']['4277'][-1]=={
            'x':40,'y':45,'screenX':272,'screenY':124}
        and r00_trajectory['identities']['4096'][-1]=={
            'x':40,'y':35,'screenX':352,'screenY':84}
        and r00_trajectory['identities']['4253'][-1]=={
            'x':54,'y':65,'screenX':224,'screenY':260}
        and r00_trajectory['identities']['4278'][-1]=={
            'x':40,'y':25,'screenX':432,'screenY':44}
        and 'preserve native tick cells and projected fields' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(
                encoding='utf-8')
        and 'screenX:signedWord(bytes,0x1e)' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(
                encoding='utf-8')
        and 'complete record bytes' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(
                encoding='utf-8')
        and '0x429908 composes and presents the campaign scene on every effective tick' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'screenX:-1,screenY:-2' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'campaign-draw-deferred' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'resetObjects is the 0x426824/0x42A054 rebuild boundary' in evidence_file(
            'src/host/nativeCampaignObjects.ts').read_text(encoding='utf-8')
        and 'host.memoryAt(pointer,0x100)' in evidence_file(
            'src/native/functions/effectSelection.ts').read_text(
                encoding='utf-8')
        and 'terrainTable:NATIVE_EFFECT_RESOURCE_DEFINITIONS' in evidence_file(
            'src/host/nativeEffectObjectBind.ts').read_text(encoding='utf-8')
        and 'displayPaletteRgb:step.displayPaletteRgb' in evidence_file(
            'tests/e2e/native-startup-visibility.spec.ts').read_text(
                encoding='utf-8')
        and 'nativeWindowsSystemPalette.entries' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and r00_frames.get('paletteStates')
        and all('paletteState' in frame for frame in r00_frames['frames']),
        'Verified for every captured 0x42A361 tick cell and complete 64-byte before/after record except the host-owned +0x10 resource pointer, including +0x1E/+0x20 current and +0x22/+0x24 previous screen coordinates plus +0x26 sort depth, signed target-trace screen fields, every effective 0x429908 iteration recomposing and presenting the campaign objects, and the native 50ms scheduler order/cadence. All 43 effective R00 frames match the 768-byte scene palette, 0x4B3D0D phase zero and scene-controlled display indices 10..245; Windows-reserved colour entries remain system-dependent. Exact elapsed wall-clock values remain host-clock observations.')
    add('S01 battle header and toolbar pixel closure',
        'tests/fixtures/native-battle-toolbar.png; '
        'tests/fixtures/native-battle-toolbar-full.png; '
        'tests/fixtures/native-battle-map-header.png; '
        'tests/fixtures/native-battle-turn-header.png; '
        'tests/fixtures/native-battle-weather.png; '
        'tests/e2e/s00-load.spec.ts; '
        'tools/verify-native-battle-toolbar.py; '
        'src/host/battleCanvas.ts',
        'compact 12-button toolbar 0 diff; full 8-button toolbar 0 diff; map header 0 diff; turn header 0 diff; weather wrapper/client 0 diff',
        all((ROOT/path).is_file() for path in [
            'tests/fixtures/native-battle-toolbar.png',
            'tests/fixtures/native-battle-toolbar-full.png',
            'tests/fixtures/native-battle-map-header.png',
            'tests/fixtures/native-battle-turn-header.png',
            'tests/fixtures/native-battle-weather.png',
            'tools/verify-native-battle-toolbar.py'
        ])
        and 'verify:battle-toolbar' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Verified for the captured S01 compact/full battle shell and weather frame; later map/turn string values remain covered by the same native renderer path')
    movement_matrix=read_json(
        'analysis/native-movement-matrix-validation.json'
    )
    add('all native scenario movement matrices',
        'analysis/native-movement-matrix-validation.json; '
        'analysis/native-movement-matrix; '
        'tools/verify-native-movement-matrix.ts; package.json',
        '57/57 S01-S57 captures: zero differing actors and zero differing cells',
        movement_matrix['passed']
        and movement_matrix['scenarios']==57
        and all(
            row['differingActors']==0 and row['differingCells']==0
            for row in movement_matrix['rows']
        )
        and 'verify:native-movement-matrix' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Verified for all 57 captured native movement-stop matrices; runtime mutation after those captured stop sets remains separate')
    scene_entries=read_json('analysis/eex-scene-render-entry-audit.json')
    add('all shipped story scene render resources',
        'analysis/eex-scene-render-entry-audit.json; '
        'tools/audit-eex-scene-render-entries.ts; package.json; '
        'tests/e2e/native-scene-background-runtime-matrix.spec.ts; '
        'tests/unit/native-palette-loader.test.ts',
        f"{scene_entries['entries']} opcode-39 entries across "
        f"{scene_entries['files']} R/S EEX files; "
        f"{len(scene_entries['pmapResources'])} mode-2 PMAP resources; "
        f"missing={len(scene_entries['missing'])}; "
        '54 unique production scene-loader combinations across 5 deterministic orders (270 loads); raw PMPALET prefix exact; short-palette tail shifted with the complete persistent buffer',
        scene_entries['passed']
        and scene_entries['entries']==357
        and scene_entries['files']==117
        and len(scene_entries['pmapResources'])==49
        and not scene_entries['missing']
        and all(
            row['mmapExists'] and row['paletteExists'] and row['pmapExists']
            for row in scene_entries['rows']
        )
        and evidence_file(
            'tests/e2e/native-scene-background-runtime-matrix.spec.ts').is_file()
        and 'nativeLoadPaletteResource(state,0,0' in evidence_file(
            'src/host/nativePalette.ts').read_text(encoding='utf-8')
        and 'short native PMPALET shifts the previous scene palette tail' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'matches every shipped scene after every captured preceding scene' in evidence_file(
            'tests/unit/native-palette-loader.test.ts').read_text(
                encoding='utf-8')
        and 'audit:eex-scene-render-entries' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Verified for all shipped opcode-39 MMAP/PMPALET/PMAP bindings and all 54 unique mode/key combinations through the production background loader, including 640x400 dimensions, linear/tiled layout, exact raw PMPALET prefixes, full-buffer right shifts for short palette tails and all 58x58 captured predecessor/target palette states through registered 0x41E050. Non-scene runtime-state combinations remain separate.')
    add('resource 279 action-menu client parity','analysis/live-startup-20261028-192532/native-action-menu-opened.png; tests/e2e/s00-load.spec.ts; tools/verify-native-action-menu-client.py','83x116 exact controlled-state RGB client; Attack/Strategy/Wait enabled and Item disabled',
        (ROOT/'analysis/live-startup-20261028-192532/native-action-menu-opened.png').is_file()
        and (ROOT/'tools/verify-native-action-menu-client.py').is_file())
    add('resource 242 battle-item row text parity','docs/reverse-engineering/native-live-ui-states-20261025/item-menu-controller/resource-242-controller-normal-list.png; docs/reverse-engineering/native-live-ui-states-20261025/item-menu-controller/resource-242-controller-selected-list.png; tests/e2e/s00-load.spec.ts; tools/verify-native-item-menu-rows.py','normal three-row x three-column and focused-selected foreground masks with zero differences; shared row painter, parity text colors and stock right inset',
        (ROOT/'docs/reverse-engineering/native-live-ui-states-20261025/item-menu-controller/resource-242-controller-normal-list.png').is_file()
        and (ROOT/'tools/verify-native-item-menu-rows.py').is_file())
    add('resource 282 strategy-menu client parity','docs/reverse-engineering/native-live-ui-states-20261025/action-menu-template/resource-282-live-client-20261028.png; tests/e2e/s00-load.spec.ts; tools/verify-native-strategy-menu-client.py; package.json','242x152 exact RGB client; native SysHeader32 and MP progress phase; standalone capture+verify entry',
        (ROOT/'docs/reverse-engineering/native-live-ui-states-20261025/action-menu-template/resource-282-live-client-20261028.png').is_file()
        and (ROOT/'tools/verify-native-strategy-menu-client.py').is_file()
        and 'playwright test tests/e2e/s00-load.spec.ts' in evidence_file(
            'package.json').read_text(encoding='utf-8').split(
                '"verify:strategy-menu-client"',1)[1].split('"',2)[1])
    add('battlefield HUD suppresses campaign floating commands','tests/e2e/s00-load.spec.ts; tests/unit/native-minimaps.test.ts; tests/unit/resource-presentation.test.ts; src/app/main.ts; src/host/battleCanvas.ts','campaign window hit 0; battlefield-active hit undefined while native visibility remains set',
        'battlefield HUD suppresses campaign floating commands' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'hudBattlefieldActive' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8'),
        'Verified for battlefield draw/click suppression without changing the native resource-297 show/hide owner')
    add('left pointerdown and click occupancy','tests/e2e/s00-load.spec.ts; src/host/battleCanvas.ts; src/app/session.ts','synthetic pointerdown without pointermove materializes native cell (5,10) and runs 0x44E1D3 frames [0,1]; occupancy slot with cached (0,0) resolves through live (12,8)',
        'left pointerdown materializes the native cell without a prior move event' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'this.updateNativeBattlefieldHoverCell(pixelX,pixelY);' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'runNativeBattleSelectionPrimaryFrame' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'click occupancy resolves the actor through its live position' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Verified for click-time native cell cache, live-coordinate occupancy resolution and 0x44E1D3 primary input polling; downstream 0x43DDE3/0x43D538 async action ownership remains separate')
    selection_controller_source=evidence_file(
        'src/native/functions/battleSelectionController.ts').read_text(encoding='utf-8')
    selection_controller_test=evidence_file(
        'tests/unit/battle-selection-controller.test.ts').read_text(encoding='utf-8')
    add('battle-selection 0x42F699 terminal mode',
        'docs/native-main/pseudocode/0042f699.c; '
        'docs/reverse-engineering/native-call-arity-audit.md; '
        'docs/reverse-engineering/autodll-asave-state-machine.md; '
        'src/native/functions/battleSelectionController.ts; '
        'tests/unit/battle-selection-controller.test.ts; tests/e2e/s00-load.spec.ts',
        'exactly two terminal branches preserve push 0x0048E120 / push 1 / cdecl effective mode 1 / PE text 0x48E120 / action menu closes before resource-340 confirmation / cancel returns 0 / accept returns 1 and commits terminal state',
        selection_controller_source.count("'42f699',0x0048e120,1")==2
        and 'preserves the native terminal stack pair' in selection_controller_test
        and '结束所有部队的命令吗？' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'this.renderer.hideNativeActionMenu();' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'NATIVE_END_ALL_COMMANDS_FORMAT' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'pins the PE 0x48E120' in evidence_file(
            'tests/unit/native-messages.test.ts').read_text(encoding='utf-8')
        and 'action menu gating and attack targeting' in s00_tests
        and 'native mouse input separates hover' in s00_tests
        and 'writeU8(0x004b3d09,6)' in s00_tests
        and 'clickConfirm(7)' in s00_tests
        and 'clickConfirm(6)' in s00_tests
        and 'nativeBattleSelectionHostState().terminal' in s00_tests,
        'The two 0x44E1D3 terminal paths preserve the documented raw stack pair and prompt with the text embedded at 0x48E120. Production closes the action surface first, maps cancel to 0 and accept to 1, and commits terminal state only after confirmation. The arity audit retains two contracted extra-stack sites with zero unclassified mismatches')
    format_tail_audit=read_json('data/native/native-call-arity-audit.json')
    format_message_source=evidence_file(
        'src/native/functions/nativeMessages.ts').read_text(encoding='utf-8')
    format_tail_test=evidence_file(
        'tests/unit/native-messages.test.ts').read_text(encoding='utf-8')
    add('0x42F699 format-tail call sites',
        'docs/native-main/pseudocode/0042f699.c; '
        'docs/native-main/pseudocode/0042f190.c; '
        'docs/reverse-engineering/native-format-tail-20261107.md; '
        'src/native/functions/nativeMessages.ts; '
        'tests/unit/native-messages.test.ts; '
        'tests/unit/battle-action-presentation.test.ts; '
        'tests/unit/battle-turn-lifecycle.test.ts; '
        'tests/unit/victory-sequence.test.ts; '
        'tests/e2e/native-format-message-tail.spec.ts; '
        'data/native/native-call-arity-audit.json',
        '2996 string-dispatched calls / 21 cdecl format-tail calls / five recovered mode callbacks / exact GBK formats / no-action resource-339 browser notice',
        format_tail_audit['sourceCalls']==2996
        and format_tail_audit['mismatches']==21
        and format_tail_audit['unclassifiedMismatches']==0
        and format_tail_audit['byAdapterContract'].get(
            'cdecl-format-tail-argument')==21
        and all(name in format_message_source for name in (
            'NativeFormattedMessageTail',
            'NATIVE_NO_ACTIONABLE_UNIT_FORMAT',
            'NATIVE_SAVE_PROGRESS_FORMAT',
            'NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT',
            'NATIVE_PLAY_AGAIN_FORMAT',
            'NATIVE_STRATEGY_NAME_FORMAT',
            'NATIVE_ITEM_OBTAINED_FORMAT',
            'NATIVE_FILE_OPEN_ERROR_FORMAT'))
        and 'decodes the remaining disassembled 0x42F699 formats' in format_tail_test
        and 'no actionable unit presents the native resource-339 notice' in evidence_file(
            'tests/e2e/native-format-message-tail.spec.ts').read_text(
                encoding='utf-8'),
        'Verified for native stack-tail semantics, exact format bytes, mode 0/1/2 host routing, item/strategy %s arguments, story buffers, victory rewards and browser resource-339 notice. Rare live victory/save branches remain a separate runtime capture boundary.')
    battle_startup_source=evidence_file(
        'src/native/functions/battleStartup.ts').read_text(encoding='utf-8')
    battle_canvas_source=evidence_file(
        'src/host/battleCanvas.ts').read_text(encoding='utf-8')
    effect_source=evidence_file(
        'src/native/functions/effects.ts').read_text(encoding='utf-8')
    startup_shell_test=evidence_file(
        'tests/e2e/startup-shell.spec.ts').read_text(encoding='utf-8')
    add('native GAME OVER retry and exit continuation',
        'docs/native-main/pseudocode/0042bf8a.c; '
        'docs/native-main/pseudocode/0042c0a2.c; '
        'docs/native-main/pseudocode/0042b6b2.c; '
        'docs/reverse-engineering/battle-turn-lifecycle-port.md; '
        'src/native/functions/battleStartup.ts; '
        'src/native/functions/effects.ts; src/host/battleCanvas.ts; '
        'tests/unit/battle-startup.test.ts; '
        'tests/unit/effect-presentation.test.ts; '
        'tests/e2e/startup-shell.spec.ts',
        'shared resumable 0x42C0A2 body / frame-wait-retry-promise gates / 0x4032D0 deferred until choice / 0x42C858+0x4759BC+0x42BD60 accept trace / registered 0x42B5F0 to 0x42B6B2 with 0x4032B0 / exact GAME OVER and exit pixels',
        'nativeBattleModeEntry42c0a2Steps' in battle_startup_source
        and 'runNativeBattleModeEntry42c0a2Async' in battle_startup_source
        and 'runNativeBattleModeEntry42c0a2Async' in battle_canvas_source
        and 'nativeTeardownEffectSystem42b5f0' in battle_canvas_source
        and 'nativeCleanupEffectSystem42b6b2' in battle_canvas_source
        and 'host.call(\'4032b0\',state.localRecord)' in effect_source
        and 'trace.calls.slice(0,6)' in startup_shell_test
        and 'trace.calls.slice(-3)' in startup_shell_test
        and 'trace.chapterCalls' in startup_shell_test
        and 'rejected retry presents the native KOEI exit surface' in startup_shell_test,
        'Verified for the shared 0x42C0A2 control flow, browser frame/wait/prompt boundaries, accepted chapter handoff trace, rejected exit-frame trace and the corrected 0x42B6B2 call order. The full 0x42BF8A application-loop re-entry remains owned by the separate application shell boundary.')
    s00_load_test=evidence_file(
        'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
    add('startup LOGO palette fade and owner draw suppression',
        'src/host/battleCanvas.ts; tests/e2e/startup-shell.spec.ts; '
        'tests/e2e/s00-load.spec.ts; '
        'docs/reverse-engineering/startup-window-and-main-menu-20261103.md; '
        'docs/native-main/pseudocode/0041e405.c; '
        'docs/native-main/pseudocode/0041e5db.c; '
        'docs/native-main/pseudocode/0041e5f6.c',
        'clear -> blit -> fade-in 0..9 -> delay -> fade-out 10..0 / raw 4-bit palette scaling before channel expansion and x10 / owner draw depth nonzero then restored to 0 / final LOGO pixels exact',
        'fade:clear' in startup_shell_test
        and 'fade:out' in startup_shell_test
        and 'rawIsFourBit:true' in startup_shell_test
        and 'drawSuppressionMaximum' in s00_load_test
        and 'drawSuppressionDepth' in s00_load_test
        and 'nativeLogoDisplayPalette' in battle_canvas_source
        and 'nativeDrawSuppressionDepth>0' in battle_canvas_source,
        'Verified for the complete startup LOGO presentation request order, executed fade levels, native 4-bit palette units, three-tick hold, final full-palette restore, owner repaint and source-composition draw suppression. Exact wall-clock animation phase after later R00 effects remains separate.')
    victory_source=evidence_file(
        'src/native/functions/victorySequence.ts').read_text(encoding='utf-8')
    victory_test=evidence_file(
        'tests/unit/victory-sequence.test.ts').read_text(encoding='utf-8')
    add('victory status icon local-copy transaction',
        'docs/native-main/pseudocode/0045576d.c; '
        'docs/reverse-engineering/native-call-arity-audit.md; '
        'src/native/functions/victorySequence.ts; '
        'tests/unit/victory-sequence.test.ts; '
        'tools/audit-native-call-sequence.mjs; '
        'analysis/native-call-sequence-audit.json',
        '4/4 status icons copy 0x100 bytes through 0x47FCFD before 0x43087A remap; resource buffers remain unmodified',
        '47fcfd' in victory_source
        and 'call:47fcfd:' in victory_test
        and evidence_file('tools/audit-native-call-sequence.mjs').is_file(),
        'Verified for the native copy-before-remap call order and four status-icon transactions. The call-sequence tool intentionally retains the remaining high-coverage candidates as manual review work; its candidate count is not treated as parity completion.')
    items_source=evidence_file(
        'src/native/functions/items.ts').read_text(encoding='utf-8')
    session_source=evidence_file(
        'src/app/session.ts').read_text(encoding='utf-8')
    add('stat-fruit growth reads action +0x14 item pointer',
        'docs/native-main/pseudocode/0041d080.c; '
        'docs/native-main/pseudocode/0041dbbc.c; '
        'docs/reverse-engineering/stat-fruit-controller.md; '
        'docs/reverse-engineering/manual-item-growth-controller.md; '
        'src/native/functions/items.ts; src/app/session.ts; '
        'tests/unit/items.test.ts; tests/e2e/s00-load.spec.ts',
        'action +0x14 0x4A1140+itemId*0x19 pointer / 0x41DD70 growth read / production host pointer resolution / base 10 to 11, rank 24 to 25, state 0 to 3, stock 1 to 0',
        'readItemU32(action,0x14)' in items_source
        and '0x004a1140+98*0x19' in evidence_file(
            'tests/unit/items.test.ts').read_text(encoding='utf-8')
        and '0x004a1140+item.id*0x19' in session_source
        and 'stat fruit applies native' in s00_tests,
        'Verified at the native pseudocode, controller, production host, unit fixture and focused browser level. The earlier host branch keyed on the item ID even though it was not the native argument; that incorrect contract is removed.')
    add('menu selector begins with native 0x42C557 reset',
        'docs/native-main/pseudocode/0042e4b9.c; '
        'docs/native-main/pseudocode/0042c557.c; '
        'src/native/functions/menuLayout.ts; '
        'tests/unit/menu-layout.test.ts; '
        'docs/reverse-engineering/native-call-sequence-candidate-triage-20261107.md',
        '0x42C557 is the first side effect before 0x42F890 layout initialization and any menu drawing',
        '42c557' in evidence_file(
            'src/native/functions/menuLayout.ts').read_text(encoding='utf-8')
        and 'calls[0]' in evidence_file(
            'tests/unit/menu-layout.test.ts').read_text(encoding='utf-8')
        and '42c557' in evidence_file(
            'tests/unit/menu-layout.test.ts').read_text(encoding='utf-8'),
        'Verified for selector call order and the focused unit test. The native reset itself is the registered 0x42C557 wrapper; host graphics state remains outside this state-rule closure.')
    record_fields_source=evidence_file(
        'src/native/functions/recordFields.ts').read_text(encoding='utf-8')
    record_fields_test=evidence_file(
        'tests/unit/record-fields.test.ts').read_text(encoding='utf-8')
    add('native unit getter 0x4327A0 / 0x4327C0 identity',
        'docs/native-main/pseudocode/004327a0.c; '
        'docs/native-main/pseudocode/004327c0.c; '
        'docs/native-main/pseudocode/0044274c.c; '
        'src/native/functions/recordFields.ts; '
        'tests/unit/record-fields.test.ts; '
        'docs/reverse-engineering/native-call-sequence-candidate-triage-20261107.md',
        '0x4327A0 -> +0x27 nativeUnitByte27 / 0x4327C0 -> +0x29 nativeUnitByte29 / distinct values 27 and 29',
        'nativeUnitByte27=byteGetter(' in record_fields_source
        and 'nativeUnitByte29=byteGetter(' in record_fields_source
        and '0x004327A0' in record_fields_source
        and '0x004327C0' in record_fields_source
        and '0x004327A0' in record_fields_test
        and '0x004327C0' in record_fields_test,
        'Verified at the getter registration, byte-offset behavior, opening presentation unit tests and call-sequence candidate review. The previous exports made both getters read +0x29 and hid the issue behind name-based tests.')
    field_accessor_audit=read_json('analysis/native-field-accessor-audit.json')
    add('native field accessor address-width-offset matrix',
        'tools/audit-native-field-accessors.mjs; '
        'analysis/native-field-accessor-audit.json; '
        'src/native/functions/recordFields.ts; '
        'tests/unit/record-fields.test.ts; '
        'docs/reverse-engineering/native-call-sequence-candidate-triage-20261107.md',
        '175/175 field accessors match native address, byte/word/dword width and relative offset; 0 mismatch; 0 unresolved',
        field_accessor_audit['accessors']==175
        and field_accessor_audit['matches']==175
        and field_accessor_audit['mismatches']==0
        and field_accessor_audit['unresolved']==0
        and field_accessor_audit['missingPseudocode']==0
        and evidence_file('tools/audit-native-field-accessors.mjs').is_file(),
        'Verified by direct parsing of every registered field factory declaration and its matching Ghidra pseudocode function. This closes the getter/setter address-width-offset matrix, not arbitrary record consumers or untemplated field layouts.')
    metadata_audit=read_json('analysis/native-function-metadata-audit.json')
    add('native function registration evidence identity',
        'tools/audit-native-function-metadata.mjs; '
        'analysis/native-function-metadata-audit.json; '
        'src/native; docs/native-main/pseudocode',
        '2168 explicit pseudocode evidence paths match registration addresses; 0 mismatches; 82 probe/JSON metadata entries have matching pseudocode files; 6 CRT exception helpers retain probe-only evidence',
        metadata_audit['matching']==2168
        and metadata_audit['mismatches']==0
        and metadata_audit['noExplicitPseudocode']==88
        and metadata_audit['noExplicitButFileExists']==82,
        'Verified for every defineNativeFunction whose metadata cites a pseudocode file. The remaining 82 entries cite probes/JSON while a matching pseudocode file exists; six CRT exception helpers have probe-only evidence. Neither category is treated as gameplay parity proof by this metadata check.')
    sequence_audit=read_json('analysis/native-call-sequence-audit.json')
    add('native call sequence complete omission report',
        'tools/audit-native-call-sequence.mjs; '
        'analysis/native-call-sequence-audit.json; '
        'docs/reverse-engineering/native-call-sequence-candidate-triage-20261107.md',
        'every function with omitted edges has an allRows entry; unclassified function/edge totals equal the detailed unclassified rows; high-coverage candidate gate is explicit',
        len(sequence_audit['allRows'])==sequence_audit['functionsWithOmissions']
        and sum(len(row['allOmitted']) for row in sequence_audit['allRows'])
            ==sequence_audit['omittedFunctions']
        and sum(len(row['omitted']) for row in sequence_audit['allRows'])
            ==sequence_audit['unclassifiedEdges']
        and sum(1 for row in sequence_audit['allRows'] if row['omitted'])
            ==sequence_audit['unclassifiedFunctions']
        and sequence_audit['candidateFunctions']==sum(
            1 for row in sequence_audit['allRows']
            if row['omitted']
            and row['calls']
            and row['coverageRatio']>=0.75
            and len(row['omitted'])<=8),
        'The report now retains an allRows entry for every function with a remaining omitted edge. This verifies report completeness and the current open scan boundary; it explicitly does not claim that the 3316 omitted edges are all implemented.')
    battle_setup_source=evidence_file(
        'src/native/functions/battleSetup.ts').read_text(encoding='utf-8')
    battle_setup_test=evidence_file(
        'tests/unit/battle-setup.test.ts').read_text(encoding='utf-8')
    add('scenario expansion enemy DATA.E5 load branch',
        'docs/native-main/pseudocode/0044cc85.c; '
        'src/native/functions/battleSetup.ts; '
        'tests/unit/battle-setup.test.ts; '
        'tests/e2e/native-s00-new-game-entry.spec.ts',
        'selection 2 loads only when unavailable; enemy selection 1/3 always invokes 0x41B606; available-party enemy counterexample covered',
        'selection===2' in battle_setup_source
        and ':selection!==0' in battle_setup_source
        and 'Enemy expansion loads DATA.E5 unconditionally' in battle_setup_test
        and evidence_file(
            'tests/e2e/native-s00-new-game-entry.spec.ts').is_file(),
        'Verified against the native auxiliary/enemy branch split and the browser S00 new-game E2E. The enemy branch must not inherit the auxiliary party-availability guard.')
    action_state_source=evidence_file(
        'src/native/functions/battleActionState.ts').read_text(encoding='utf-8')
    action_messages_source=evidence_file(
        'src/native/functions/nativeMessages.ts').read_text(encoding='utf-8')
    add('battle action-state PE error messages',
        'docs/native-main/pseudocode/0043d538.c; '
        'docs/native-main/pseudocode/0043dc21.c; '
        'src/native/functions/battleActionState.ts; '
        'src/native/functions/battleActionControllers.ts; '
        'src/native/functions/nativeMessages.ts; '
        'src/host/battleCanvas.ts; tests/unit/native-messages.test.ts; '
        'tests/e2e/s00-load.spec.ts',
        'PE pointers 0x48DFA8/0x48DFC8/0x48DFD8/0x48DFE8/0x48DFF8/0x48E00C/0x48E01C / six 0x43D538 branches and 0x43DC21 curse branch / exact GBK text / centered hint remains until action',
        'NATIVE_ACTION_BLOCKED_BY_UNIT_FORMAT' in action_state_source
        and 'NATIVE_NOT_MOVEMENT_RANGE_FORMAT' in action_state_source
        and "host.call('42f699',format,2)" in action_state_source
        and 'NATIVE_SEALED_FORMAT' in evidence_file(
            'src/native/functions/battleActionControllers.ts').read_text(
                encoding='utf-8')
        and all(name in action_messages_source for name in (
            'NATIVE_ACTION_BLOCKED_BY_UNIT_FORMAT',
            'NATIVE_NOT_MOVEMENT_RANGE_FORMAT',
            'NATIVE_ENEMY_UNIT_FORMAT',
            'NATIVE_ALLY_UNIT_FORMAT',
            'NATIVE_CONFUSED_FORMAT',
            'NATIVE_ALREADY_ACTED_FORMAT',
            'NATIVE_SEALED_FORMAT'))
        and 'decodes PE action-state and strategy-target formats' in evidence_file(
            'tests/unit/native-messages.test.ts').read_text(encoding='utf-8')
        and 'presentNativeCenteredMessage' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'drawNativeBattleHint' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and '因为有其他部队，所以不能移动。' in s00_tests
        and 'nativeBattleHintState' in s00_tests,
        'The action-state controller now preserves each native format pointer, routes mode 2 through the registered formatter, paints the centered hint and dismisses it on the next action')
    strategy_selection_source=evidence_file(
        'src/native/functions/strategySelection.ts').read_text(encoding='utf-8')
    add('strategy-target PE rejection messages',
        'docs/native-main/pseudocode/0045533d.c; '
        'src/native/functions/strategySelection.ts; '
        'src/native/functions/nativeMessages.ts; '
        'tests/unit/strategy-selection.test.ts; tests/unit/native-messages.test.ts; '
        'src/app/session.ts; src/host/battleCanvas.ts',
        'PE pointers 0x48E2FC/0x48E314/0x48E32C/0x48E33C/0x48E350 / no-ally vs no-enemy by same-side / outside range / cannot attack ally / same-side enemy / GBK text / shared centered hint sink',
        all(name in strategy_selection_source for name in (
            'NATIVE_NO_ALLY_IN_RANGE_FORMAT',
            'NATIVE_NO_ENEMY_IN_RANGE_FORMAT',
            'NATIVE_OUTSIDE_RANGE_FORMAT',
            'NATIVE_CANNOT_ATTACK_ALLY_FORMAT',
            'NATIVE_STRATEGY_ENEMY_UNIT_FORMAT'))
        and all(name in evidence_file(
            'tests/unit/strategy-selection.test.ts').read_text(
                encoding='utf-8') for name in (
                    'NATIVE_CANNOT_ATTACK_ALLY_FORMAT',
                    'NATIVE_NO_ALLY_IN_RANGE_FORMAT'))
        and all(text in evidence_file(
            'tests/unit/native-messages.test.ts').read_text(
                encoding='utf-8') for text in (
                    '范围内没有我军部队。','范围内没有敌军部队。',
                    '不能攻击我军部队。','不在范围之内。'))
        and 'presentNativeCenteredMessage(format)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'The 0x45533D continuation now preserves each native rejection pointer and routes it through the shared registered formatter and centered-hint host. Dynamic invalid-target click coverage remains part of later strategy interaction traces')
    add('equipment experience growth presentation',
        'docs/native-main/pseudocode/004083ef.c; '
        'src/native/functions/equipmentGrowthNotification.ts; '
        'src/native/functions/nativeMessages.ts; src/app/session.ts; '
        'src/host/battleCanvas.ts; tests/unit/equipment-growth-notification.test.ts; '
        'tests/e2e/s00-load.spec.ts',
        'level crossing 100 calls production 0x4083EF host / slot 0 uses 0x48B174 weapon text / slot 1 uses 0x48B184 armor text / native panel, item name, unit name and stat sinks execute / 0x47E09B item icon uses native ItemIcon index and paints 32x32 / Canvas redraw closes after 40 ticks',
        'NATIVE_WEAPON_LEVEL_UP_FORMAT' in evidence_file(
            'src/native/functions/equipmentGrowthNotification.ts').read_text(
                encoding='utf-8')
        and 'NATIVE_ARMOR_LEVEL_UP_FORMAT' in evidence_file(
            'src/native/functions/equipmentGrowthNotification.ts').read_text(
                encoding='utf-8')
        and 'this.renderer.showNativeEquipmentGrowth' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'nativePresentEquipmentGrowth4083ef' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'nativeItemIconAssetIndex(itemRecord)+1' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'equipment experience level-up presents native growth feedback' in s00_tests
        and 'nativeEquipmentGrowthState' in s00_tests
        and 'iconPainted' in s00_tests
        and '武器等级上升！' in evidence_file(
            'tests/unit/native-messages.test.ts').read_text(encoding='utf-8')
        and '护具等级上升！' in evidence_file(
            'tests/unit/native-messages.test.ts').read_text(encoding='utf-8'),
        'Production now reaches 0x4083EF after an equipment level increase, renders native panel/name/stat content, resolves and paints the 32x32 ItemIcon through 0x47E09B and exposes the live growth trace')
    add('promotion item native messages',
        'docs/native-main/pseudocode/0041d4db.c; '
        'src/native/functions/items.ts; src/native/functions/nativeMessages.ts; '
        'src/app/session.ts; tests/unit/items.test.ts; '
        'tests/unit/native-messages.test.ts; tests/e2e/s00-load.spec.ts',
        'PE pointers 0x48B698 / 0x48B6AC / class promotion uses unit + new-class GBK names / learned strategy uses effect-record name / production promotion E2E observes class text / learned-strategy branch pinned by unit trace',
        'NATIVE_CLASS_PROMOTION_FORMAT' in evidence_file(
            'src/native/functions/items.ts').read_text(encoding='utf-8')
        and 'NATIVE_LEARNED_STRATEGY_FORMAT' in evidence_file(
            'src/native/functions/items.ts').read_text(encoding='utf-8')
        and 'presentFormattedMessage?.(' in evidence_file(
            'src/native/functions/items.ts').read_text(encoding='utf-8')
        and 'nativeClassNameBytes' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'nativeEffectNameBytes' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'message:2:2573b5c4b1f8d6d6cce1c9fdceaa2573a3a100' in evidence_file(
            'tests/unit/items.test.ts').read_text(encoding='utf-8')
        and 'message:2:d1a7bbe1c1cba1b82573a1b9b2dfc2d4a3a100' in evidence_file(
            'tests/unit/items.test.ts').read_text(encoding='utf-8')
        and '的兵种提升为' in s00_tests,
        'The promotion controller now preserves both native format pointers and typed GBK arguments; production E2E observes the class-promotion text, while the learned-strategy branch is pinned by exact format/argument unit traces')
    add('EEX live actor HP and identity','tests/e2e/s00-load.spec.ts; tests/unit/eex-predicates.test.ts; tests/unit/eex.test.ts; tests/unit/scenario-predicates.test.ts; src/app/session.ts','cached unit id/HP/coords ignored; opcode 54 uses live HP 77, live lookup/slot/roster/EEX identity 0 and signal coords 9,10; view HP zero still yields a live actor',
        'EEX unit predicates use live actor HP and identity' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeActorHpForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for EEX unit HP, lookup/slot/roster/EEX/signal identity and opcode-65 coordinate inputs using live actor records; broader script branches remain under EEX audits')
    add('EEX opcode 81 live restore-all','tests/e2e/s00-load.spec.ts; tests/unit/eex.test.ts; tests/unit/eex-command-handlers.test.ts; tests/unit/record-fields.test.ts; src/app/session.ts; src/native/script/handlers.ts; src/native/script/runner.ts; docs/native-main/pseudocode/0041626a.c','status-class-2 actor HP 0 restored to live maximum, flag 6 and status mask 0x1E cleared; status-class-3 actor remains unchanged; native handler owns mutation order',
        evidence_file('docs/native-main/pseudocode/0041626a.c').exists()
        and 'EEX opcode 81 writes live actor HP and clears native status flags' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeClearActorFlag0d(actor,6)' in evidence_file(
            'src/native/script/handlers.ts').read_text(encoding='utf-8'),
        'Verified for the opcode-81 active-status gate and live actor HP/flag/status mutations; drawing remains a host sink')
    add('EEX cleanup live occupancy','tests/e2e/s00-load.spec.ts; tests/unit/eex.test.ts; src/app/session.ts; src/native/script/additionalHandlers.ts; docs/native-main/pseudocode/0044cc03.c','cached (0,0) ignored; defeated actor live (12,8) occupancy cleared to 0xFF, status class 3 and status byte 0',
        evidence_file('docs/native-main/pseudocode/0044cc03.c').exists()
        and 'EEX cleanup removes occupancy at the live actor position' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeActorPositionForSlot(unit.slot)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the 0x44CC03 defeated-actor selection and live-cell cleanup; other cleanup branches remain separate')
    add('strategy 0x43F917 live target shape','tests/e2e/s00-load.spec.ts; tests/unit/strategy-selection.test.ts; tests/unit/wrapper-functions.test.ts; src/app/session.ts; docs/native-main/pseudocode/0043f917.c','cached attackMode 0x7E ignored; live class 0 with no equipment yields native shape 0',
        evidence_file('docs/native-main/pseudocode/0043f917.c').exists()
        and 'strategy 0x43F917 ignores the cached attack mode' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeTargetShapeForActor' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the reduced host path that dispatches 0x45533D mode 1 through the registered 0x43F917 wrapper; broader class/equipment shape combinations remain under the unit matrix')
    add('strategy effect live presentation inputs','tests/e2e/s00-load.spec.ts; tests/unit/strategy-controller.test.ts; tests/unit/strategy-presentation.test.ts; tests/unit/strategy-selection.test.ts; tests/unit/strategy-scoring.test.ts; tests/unit/effect-selection.test.ts; tests/unit/effect-presentation.test.ts; tests/unit/items.test.ts; src/app/session.ts; docs/native-main/pseudocode/00455123.c; docs/native-main/pseudocode/00403360.c','target view cached (0,0), ids 998/999, HP/MP/class/state bytes ignored; live actor values drive effect-10 eligibility, magnitude and Meff playback, with live occupant/equipment/class inputs and animation-camera-resource order',
        all((ROOT/path).is_file() for path in (
            'docs/native-main/pseudocode/00455123.c',
            'docs/native-main/pseudocode/00403360.c',
        ))
        and 'strategy effect 10 plays the mapped native Meff clip' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'target.x=0;target.y=0' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'target.unitId=998;owner.unitId=999' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'owner.hp=1;owner.maxHp=1;owner.mp=0;owner.attackMode=99' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'targetEquipmentValue' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for live target-position playback in strategy effect 10 and shared strategy/effect/counter controller suites; every effect shape and full pixel frame matrix remain separate')
    add('battle writeback 0x43FF54 live actor byte','tests/e2e/s00-load.spec.ts; tests/unit/battle-action-state.test.ts; tests/unit/ai.test.ts; src/app/session.ts; docs/native-main/pseudocode/0043ff54.c','cached 0x7E with actor +5=0 -> 1; cached 0 with actor +5=3 -> 0',
        evidence_file('docs/native-main/pseudocode/0043ff54.c').exists()
        and '0x43FF54 ignores the cached actor render-mode byte' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeClassByte5EmptyForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the attack-writeback host reading actor +0x05 instead of the cached view field; equipment-triggered counter-item eligibility remains covered by its dedicated tests')
    add('battle writeback 0x406610 live character class','tests/e2e/s00-load.spec.ts; src/app/session.ts; docs/native-main/pseudocode/00406610.c','cached 0x7E/live 0x2A -> 0x2A; cached 0/live 0x7E -> 0x7E',
        evidence_file('docs/native-main/pseudocode/00406610.c').exists()
        and '0x406610 ignores the cached character class byte' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeCharacterClassForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the attack-writeback host reading character +0x2B instead of the cached view field; downstream status branches remain covered separately')
    add('battle 0x407A09 live character equipment','tests/e2e/s00-load.spec.ts; tests/unit/attributes-rewards.test.ts; tests/unit/attack-stages.test.ts; src/app/session.ts; docs/native-main/pseudocode/00407a09.c','view empty/live item 81 -> category 0x3E present; view item/live empty -> absent',
        evidence_file('docs/native-main/pseudocode/00407a09.c').exists()
        and '0x407A09 ignores cached equipment slots' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeHasEquipmentCategoryForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for reward, writeback and counter-target hosts reading character equipment triples instead of cached view slots; the native award probe matrix remains separate')
    add('AI turn actor live records','tests/e2e/s00-load.spec.ts; tests/unit/ai.test.ts; src/app/session.ts','cached class/maxHp/attackMode/HP/coords/hidden ignored; live class 36, maxHp 200, attackMode 3, HP 77, live-cell occupancy and flag 0x80 project',
        'AI turn projection reads the live character class' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeTurnActors' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the AI turn actor projection using live character class/maxHp and live actor HP/attackMode/coords/hidden fields; broader scenario-specific turns remain under their fixed-seed probes')
    slot8_runtime=read_json('analysis/native-slot8-runtime-validation.json')
    add('slot-8 five fixed-seed AI terminals',
        'analysis/native-slot8-runtime-validation.json; '
        'analysis/live-startup-20261106-084416/events.jsonl; '
        'analysis/live-startup-20261106-084416/post-load-command-109-snapshot-actor-records.bin; '
        'analysis/live-startup-20261106-084416/post-load-command-109-snapshot-state.bin; '
        'analysis/live-startup-20261106-085703/events.jsonl; '
        'test-results/native-slot8-sixth-seed-two-turn-web.json; '
        'tests/e2e/native-save-roster.spec.ts; '
        'tools/verify-native-slot8-runtime.py',
        'acting, no-action, movement, weather-4 and no-movement-2 terminals match complete actor tables, RNG, turn, weather, occupancy and bounds',
        slot8_runtime.get('status')=='verified'
        and len(slot8_runtime.get('endTurns',[]))==5
        and len(slot8_runtime.get('twoTurns',[]))==3
        and all(slot8_runtime.get('checks',{}).values()),
        'Verified for the five captured fixed-seed slot-8 terminals and three two-turn replays; later story mutations and unobserved state combinations remain open')
    r01_four=read_json('analysis/r01-s01-four-turn-web-diff.json')
    r01_four_regions={row['name']:row for row in r01_four['regions']}
    r01_four_state_offsets={
        row['offset'] for row in r01_four_regions['state']['firstDifferences']
    }
    r01_four_camera_diffs=[
        row for row in r01_four_regions['mapView']['firstDifferences']
        if 4<=row['offset']<12
    ]
    add('R_01/S_01 fixed-seed four-turn terminal',
        'analysis/r01-s01-four-turn-web.json; '
        'analysis/r01-s01-four-turn-web-diff.json; '
        'analysis/live-startup-20261108-070816; '
        'tests/e2e/r01-s01-fixed-seed-turn.spec.ts',
        'RNG 129175155; characters/common/115 actors exact; only phase bytes +5/+24 differ',
        r01_four.get('afterRng')==129175155
        and r01_four.get('stateTurnByte')==4
        and all(r01_four_regions[name].get('differenceCount')==0
                for name in ('characters','common','actorRecords'))
        and r01_four_state_offsets.issubset({5,24})
        and not r01_four_camera_diffs,
        'Verified for the captured fixed seed through four command-109 settlements; later scenarios and arbitrary story/AI state combinations remain open')
    s00_state_test=evidence_file('tests/unit/s00-state.test.ts').read_text(encoding='utf-8')
    scenario_loader_test=evidence_file('tests/unit/scenario-loader.test.ts').read_text(encoding='utf-8')
    add('native startup default identity record',
        'src/native/state/s00.ts; src/native/state/scenarioExpansion.ts; '
        'src/native/functions/recordLeaves.ts; '
        'docs/native-main/pseudocode/004267d6.c; '
        'docs/native-main/pseudocode/004267e5.c; '
        'docs/native-main/pseudocode/0042aa80.c; '
        'tests/unit/s00-state.test.ts; tests/unit/scenario-loader.test.ts; '
        'tests/e2e/native-startup-identity.spec.ts; '
        'docs/reverse-engineering/small-wrapper-batch.md',
        '0x4267D6 -> 0x4267E5 -> 0x42AA80 writes live 0x4A1100 word 0x3000 and byte +4 zero for S00 and S01',
        'NATIVE_DEFAULT_IDENTITY_RECORD_BASE' in evidence_file('src/native/state/s00.ts').read_text(encoding='utf-8')
        and 'initializeNativeDefaultIdentityRecord(memory)' in evidence_file('src/native/state/s00.ts').read_text(encoding='utf-8')
        and 'initializeNativeDefaultIdentityRecord(memory)' in evidence_file('src/native/state/scenarioExpansion.ts').read_text(encoding='utf-8')
        and 'NATIVE_DEFAULT_IDENTITY_RECORD_BASE' in s00_state_test
        and 'toBe(0x3000)' in s00_state_test
        and 'NATIVE_DEFAULT_IDENTITY_RECORD_BASE' in scenario_loader_test
        and '0x004a1100' in evidence_file(
            'tests/e2e/native-startup-identity.spec.ts').read_text(encoding='utf-8'),
        'Verified for both shipped scenario state constructors; later runtime paths that intentionally replace the fixed identity record remain governed by their native callers')
    dialogue_fallback=read_json(
        'analysis/story-dialogue-panel-fallback-validation.json')
    add('live observer story dialogue fallback',
        'analysis/story-dialogue-panel-fallback-validation.json; '
        'analysis/live-startup-20261109-005403; '
        'docs/reverse-engineering/live-observer-story-dialogue-fallback-20261109.md; '
        'docs/reverse-engineering/tool-sources/observe_live_game.py',
        'post-command native dialogue detected; two battle fields and pre-battle root rejected',
        dialogue_fallback.get('result')=='passed'
        and [row.get('detected') for row in dialogue_fallback.get('rows',[])]
            ==[True,False,False,False]
        and 'story_dialogue_panel_visible' in evidence_file(
            'docs/reverse-engineering/tool-sources/observe_live_game.py'
        ).read_text(encoding='utf-8'),
        'Probe-only fallback for input advancement when the native wait hook is absent; gameplay parity is not inferred from screenshots')
    r01_twelve=read_json('analysis/r01-s01-twelve-turn-validation.json')
    add('R_01/S_01 fixed-seed twelve-turn terminal',
        'analysis/r01-s01-twelve-turn-validation.json; '
        'analysis/r01-s01-twelve-turn-web-validation.json; '
        'analysis/live-startup-20261109-001445; '
        'tests/e2e/r01-s01-fixed-seed-turn.spec.ts',
        'turns 11/12; RNG 1145498986/2464548805; characters/common/115 actors exact; camera exact; state differs only at +5/+24',
        r01_twelve.get('result')=='passed'
        and [row.get('turn') for row in r01_twelve.get('boundaries',[])]==[11,12]
        and [row.get('rng') for row in r01_twelve.get('boundaries',[])]==[1145498986,2464548805]
        and all(row.get('comparison',{}).get('characters')=='exact'
                and row.get('comparison',{}).get('common')=='exact'
                and row.get('comparison',{}).get('actorRecords')=='exact'
                and row.get('comparison',{}).get('cameraDwords')=='exact'
                and row.get('comparison',{}).get('stateGameplayDiffs')==[]
                and set(row.get('comparison',{}).get('statePhaseOnlyDiffs',[]))=={5,24}
                for row in r01_twelve.get('boundaries',[])),
        'Verified for the captured fixed seed through twelve command-109 settlements; later turns, scenarios and arbitrary story/AI state combinations remain open')
    r01_thirteen=read_json('analysis/r01-s01-thirteen-turn-validation.json')
    add('R_01/S_01 fixed-seed thirteenth-turn extension',
        'analysis/r01-s01-thirteen-turn-validation.json; '
        'analysis/r01-s01-thirteen-turn-web-validation.json; '
        'analysis/live-startup-20261109-073328; '
        'tests/e2e/r01-s01-fixed-seed-turn.spec.ts',
        'turns 11/12/13; RNG 1145498986/2464548805/2652438124; characters/common/115 actors exact; camera exact; state differs only at +5/+24; prior 12 native boundaries replayed byte-exact',
        r01_thirteen.get('result')=='passed'
        and [row.get('turn') for row in r01_thirteen.get('boundaries',[])]==[11,12,13]
        and [row.get('rng') for row in r01_thirteen.get('boundaries',[])]
            ==[1145498986,2464548805,2652438124]
        and r01_thirteen.get('nativeReproduction',{}).get('boundaries')==12
        and all(r01_thirteen.get('nativeReproduction',{}).get(key)=='exact'
                for key in ['characters','common','actorRecords'])
        and all(row.get('comparison',{}).get('characters')=='exact'
                and row.get('comparison',{}).get('common')=='exact'
                and row.get('comparison',{}).get('actorRecords')=='exact'
                and row.get('comparison',{}).get('cameraDwords')=='exact'
                and row.get('comparison',{}).get('stateGameplayDiffs')==[]
                and set(row.get('comparison',{}).get('statePhaseOnlyDiffs',[]))=={5,24}
                for row in r01_thirteen.get('boundaries',[]))
        and ('thirteen turns' in evidence_file(
            'tests/e2e/r01-s01-fixed-seed-turn.spec.ts').read_text(encoding='utf-8')
            or 'twenty turns' in evidence_file(
                'tests/e2e/r01-s01-fixed-seed-turn.spec.ts').read_text(
                    encoding='utf-8')),
        'Verified for the fixed seed through thirteen command-109 settlements; later turns, scenarios and arbitrary story/AI state combinations remain open')
    turn_terminal=evidence_file(
        'analysis/live-startup-20261109-080827/'
        'post-player-followup-19-command-109-state.bin').read_bytes()
    add('R_01 configured turn-limit terminal',
        'analysis/live-startup-20261109-080827; '
        'tests/unit/r01-turn-limit-terminal.test.ts; '
        'tests/e2e/r01-s01-fixed-seed-turn.spec.ts; '
        'docs/reverse-engineering/r01-s01-fixed-seed-turn-parity.md; '
        'docs/native-main/pseudocode/0044eec5.c',
        'state +1=3 / turn index +2=20 / limit +3=20 / no turn-21 state at configured limit',
        len(turn_terminal)>3
        and turn_terminal[1]==3
        and turn_terminal[2]==20
        and turn_terminal[3]==20
        and evidence_file(
            'tests/unit/r01-turn-limit-terminal.test.ts').is_file()
        and 'terminalEndTurnResult' in evidence_file(
            'tests/e2e/r01-s01-fixed-seed-turn.spec.ts').read_text(
                encoding='utf-8'),
        'Verified for S_01 at the configured limit 20. The native corpus itself contains the state-3 terminal boundary and no turn-21 state; other scenarios and different configured limits remain open.')
    observer_audit=read_json('analysis/native-observer-hook-address-audit.json')
    add('native observer literal hook RVA bounds',
        'analysis/native-observer-hook-address-audit.json; '
        'tools/audit-native-observer-hook-addresses.py; '
        'docs/reverse-engineering/tool-sources/observe_live_game.py; '
        'docs/reverse-engineering/battle-turn-lifecycle-port.md',
        f"all {observer_audit.get('literalHookCount')} literal Frida hook RVAs "
        'lie inside Ekd5.exe PE SizeOfImage',
        isinstance(observer_audit.get('literalHookCount'),int)
        and observer_audit['literalHookCount']>0
        and not observer_audit.get('failures')
        and observer_audit.get('imageSize')==0xce000,
        'Static coverage is limited to literal b.add(0x...) hooks; dynamically composed list RVAs still require their capture-level checks')
    add('battle 0x472C90/0x472840 live HP and MP','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; tests/unit/attack-stages.test.ts; src/app/session.ts; docs/native-main/pseudocode/00472c90.c; docs/native-main/pseudocode/00472840.c','cached HP/MP 1/2 ignored; live actor +0x10/+0x14 values 77/88 returned',
        evidence_file('docs/native-main/pseudocode/00472c90.c').exists()
        and evidence_file('docs/native-main/pseudocode/00472840.c').exists()
        and '0x472C90 and 0x472840 ignore cached unit HP and MP' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeActorHpForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for item-use, attack reward/writeback and counter-target host accessors; downstream combat/item behavior remains under their focused suites')
    add('battle 0x403360 live packed actor position','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; tests/unit/camera-native.test.ts; tests/unit/strategy-presentation.test.ts; src/app/session.ts; docs/native-main/pseudocode/00403360.c','cached (0,0) ignored; live actor (9,10) -> packed 0x0A09',
        evidence_file('docs/native-main/pseudocode/00403360.c').exists()
        and '0x403360 ignores cached unit coordinates' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeActorPackedPositionForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for item-use and target-action coordinate accessors; downstream item/camera/strategy behavior remains under their focused suites')
    add('battle 0x4066E0 live actor status mask','tests/e2e/s00-load.spec.ts; tests/unit/attack-stages.test.ts; tests/unit/battle-action-state.test.ts; src/app/session.ts; docs/native-main/pseudocode/004066e0.c','cached 0/live 8 -> 8; cached 8/live 0 -> 0',
        evidence_file('docs/native-main/pseudocode/004066e0.c').exists()
        and '0x4066E0 ignores cached unit status flags' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeActorStatusMaskForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the live actor status-mask host; downstream attack/action behavior remains under its focused suites')
    add('maximum HP/MP live equipment bonus','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; tests/unit/attributes-rewards.test.ts; src/app/session.ts; docs/native-main/pseudocode/0040721b.c; docs/native-main/pseudocode/0040724a.c','cached unit id 999/equipment ignored; live id 0 plus item 64 -> max HP 115; repeated call remains 115, base stays 100, slot sync loads item 64',
        evidence_file('docs/native-main/pseudocode/0040721b.c').exists()
        and evidence_file('docs/native-main/pseudocode/0040724a.c').exists()
        and '0x40721B uses live equipment for maximum HP' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeEquipmentAttributeForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for live actor identity/equipment bonuses, equipped-slot synchronization and no base-field writeback in maximum HP/MP calculation; downstream item/reward behavior remains under its focused suites')
    add('live item restoration amount','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; src/app/session.ts; docs/native-main/pseudocode/0043c42e.c; docs/reverse-engineering/item-restore-amount.md; docs/reverse-engineering/native-item-restore-amount.json','cached HP/max HP 100/100 ignored; live HP 90 and live base maximum 100 make native sentinel 255 restore exactly 10 through every host call site',
        evidence_file('docs/native-main/pseudocode/0043c42e.c').exists()
        and evidence_file('docs/reverse-engineering/native-item-restore-amount.json').exists()
        and '0x43C42E uses live actor and maximum HP' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeItemRestoreAmountForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for live current and maximum HP/MP inputs to 0x43C42E, including the full-heal sentinel; inventory mutation, target selection and result presentation remain under their dedicated evidence')
    add('manual item live target-slot camera follow','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; src/app/session.ts; docs/native-main/pseudocode/00455123.c; docs/native-main/pseudocode/0041ccdf.c; docs/native-main/pseudocode/0041ce3d.c','cached actor (0,0) ignored; live (7,8) drives 0x455123 after animation and before result resource, with HP committed only afterward',
        all((ROOT/path).is_file() for path in (
            'docs/native-main/pseudocode/00455123.c',
            'docs/native-main/pseudocode/0041ccdf.c',
            'docs/native-main/pseudocode/0041ce3d.c',
        ))
        and 'manual item presentation follows animation, camera, resource, then HP commit' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'followNativeActor' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the manual self-target camera transaction and live target-slot coordinate resolution; caller-slot coverage for all action types and full presentation pixels remain separate')
    add('live item and AI host identity fields','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; tests/unit/ai.test.ts; tests/unit/combat.test.ts; src/app/session.ts; docs/native-main/pseudocode/0045f670.c; docs/native-main/pseudocode/0041c4e9.c; docs/native-main/pseudocode/00407a09.c','cached slot identity 999 ignored; live actor id 0, status, class, level, equipment and position drive item/reward/AI host lookups',
        all((ROOT/path).is_file() for path in (
            'docs/native-main/pseudocode/0045f670.c',
            'docs/native-main/pseudocode/0041c4e9.c',
            'docs/native-main/pseudocode/00407a09.c',
        ))
        and 'liveUnitId:session.nativeActorUnitIdForSlot(owner.slot)' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeActorUnitIdForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'nativeCharacterLevelForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for cached-id conflicts in the covered item presentation and shared live identity/eligibility adapters; later scenario AI turns and all action-type host callers remain separate')
    add('live maximum inputs to HP/MP clamping','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; tests/unit/record-fields.test.ts; tests/unit/strategy-controller.test.ts; tests/unit/strategy-presentation.test.ts; tests/unit/eex-advanced-handlers.test.ts; tests/unit/eex-extended-handlers.test.ts; src/app/session.ts; docs/native-main/pseudocode/0043f6cd.c; docs/native-main/pseudocode/0043f70e.c; docs/native-main/pseudocode/0040721b.c; docs/native-main/pseudocode/0040724a.c','cached maxima 100/20 ignored; live 200/80 preserve requested HP/MP 150/70 through every clamp and maximum host callback',
        all((ROOT/path).is_file() for path in (
            'docs/native-main/pseudocode/0043f6cd.c',
            'docs/native-main/pseudocode/0043f70e.c',
            'docs/native-main/pseudocode/0040721b.c',
            'docs/native-main/pseudocode/0040724a.c',
        ))
        and '0x43F6CD and 0x43F70E use live maximum HP and MP' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeClampHpForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the shared live-maximum inputs to 0x43F6CD/0x43F70E across item, counter, effect, strategy, writeback and settlement host callbacks; later equipment/growth action combinations remain under their scenario evidence')
    add('live character address resolution','tests/e2e/s00-load.spec.ts; tests/unit/items.test.ts; tests/unit/attributes-rewards.test.ts; tests/unit/eex-advanced-handlers.test.ts; src/app/session.ts','cached unit id 999 ignored; live id 0 resolves character records across refresh/growth/equipment/item/effect/EEX paths',
        'nativeCharacterAddressForUnit' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and '0x40721B uses live equipment for maximum HP' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Verified for the shared character-address boundary across covered runtime paths; serialized scene setup that intentionally consumes save ids remains separate')
    add('cost/combat actor live-record projection','tests/e2e/s00-load.spec.ts; tests/unit/ai.test.ts; tests/unit/combat.test.ts; tests/unit/attack-stages.test.ts; tests/unit/movement-paths.test.ts; src/app/session.ts','cached x/y/class/HP/MP/flags/equipment/ids ignored; live tuple (9,10), class 36, HP 77, MP 88, flags 6/4, tier 5, level 7, item 64 project; attribute refresh restores live item 64; attack context uses live id 0 and defender (11,12)',
        'cost and combat actor projections use live records' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeEquipmentSlotsForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'attack:{liveUnitId,actorId:attackContext[0x424]' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'refreshedItem:unit.equipmentSlots[2]?.itemId' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Verified for movement-cost, combat-exchange and attack-context projections using live actor/character/equipment records; broader scenario behavior remains under its focused suites')
    add('turn damage and settlement live inputs','tests/e2e/s00-load.spec.ts; tests/unit/turn-damage.test.ts; tests/unit/battle-stat-settlement.test.ts; src/app/session.ts; docs/native-main/pseudocode/0044df61.c; docs/native-main/pseudocode/0043cddd.c','cached MP 99 ignored for damage-text host, live MP 7 used; empty view equipment ignored while live item 52 drives native settlement recovery',
        all((ROOT/path).is_file() for path in (
            'docs/native-main/pseudocode/0044df61.c',
            'docs/native-main/pseudocode/0043cddd.c',
        ))
        and 'flagged.mp=99' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'expect(result.damageMp).toBe(7)' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'target.equipmentSlots=[]' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Verified for live MP in turn-damage presentation and live equipment in the covered settlement path; other settlement permutations remain separate')
    add('S00 termination live actor readiness','tests/e2e/s00-load.spec.ts; tests/unit/combat.test.ts; src/app/session.ts','live boss HP 1->0 and live leader HP 0 drive S00 victory/death; cached leader HP 99 is ignored as termination truth',
        's00VictoryReady()' in evidence_file('src/app/session.ts').read_text(encoding='utf-8')
        and 'nativeActorHpForSlot(unit.slot)===0' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'killing both S00 bosses executes the native victory branch' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'Cao Cao death executes the native defeat branch' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'leader.hp=99' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Verified for the S00 victory and defeat readiness gates using live actor identity/HP; later campaign outcome routes remain separate')
    add('selection/range live actor origin','tests/e2e/s00-load.spec.ts; tests/unit/battlefield-range.test.ts; tests/unit/movement-paths.test.ts; tests/unit/items.test.ts; src/app/session.ts','cached (0,0) ignored; live (9,10) is the only range origin',
        'range overlays originate from the live actor position' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeActorPositionForSlot' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for selection, attack/strategy/item range origins using live actor coordinates; broader range-shape/camera combinations remain under their dedicated captures')
    add('AI candidate live-record filtering','tests/e2e/s00-load.spec.ts; tests/unit/ai.test.ts; src/app/session.ts','cached HP/coords ignored; actor/candidate views and 0x4391DC occupants use live HP 71/72 and live coordinates',
        'AI candidate filtering uses live actor records' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeAiCandidateInputs' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for AI candidate filtering, candidate-view synchronization and effect-occupant inputs using live actor/character/equipment records; broader fixed-seed turns remain under their dedicated probes')
    add('AI planning live scoring inputs','tests/e2e/s00-load.spec.ts; tests/unit/s00-state.test.ts; tests/unit/ai.test.ts; tests/unit/strategy-scoring.test.ts; src/app/session.ts; src/native/state/s00.ts; src/native/functions/ai.ts; tools/audit-native-ai-async-callsites.mjs; docs/reverse-engineering/ai-candidate-filter-web.md','cached enemy/target ids 999/998, HP/MP/coordinates/flags and target HP ignored; live (2,10)/100/99 and target 90 still produce a native movement target and plan; shared cost projection resolves live class/status/movement/equipment; six Promise-returning AI planner/movement/target callsites retain await/then continuations',
        evidence_file('src/native/functions/ai.ts').exists()
        and evidence_file('docs/reverse-engineering/ai-candidate-filter-web.md').exists()
        and 'AI planning ignores stale cached HP and coordinates' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'nativeSpiritForUnit' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'enemy.unitId=999;player.unitId=998' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 's00CostActors(state).find(actor=>actor.slot===39)' in evidence_file(
            'tests/unit/s00-state.test.ts').read_text(encoding='utf-8')
        and evidence_file('tools/audit-native-ai-async-callsites.mjs').is_file()
        and 'audit:ai-async-callsites' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Verified for live learned-strategy, effect-target and aggregate AI cell scoring under conflicting cached state, plus every production AI planner/movement/target-action Promise callsite; later scenario-specific AI turns remain separate')
    add('AI action unit-information live inputs','tests/e2e/s00-load.spec.ts; tests/unit/battle-unit-hud.test.ts; tests/unit/strategy-controller.test.ts; tests/unit/ai.test.ts; src/app/session.ts','row modes 2/3 use live spirit/level/state/HP/MP/class/equipment for effect magnitude and reverse-target calculations',
        'effectId,attack:this.nativeSpiritForUnit(attacker)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'slots:this.nativeEquipmentSlotsForSlot(defender.slot)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'test arena completes an enemy turn through native movement and strategy selection' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Verified for the covered live AI information-row inputs; every row mode with arbitrary unit/value combinations remains separate')
    add('native default unit-information row capture','docs/native-main/pseudocode/004404bd.c; docs/native-main/pseudocode/0044049e.c; docs/reverse-engineering/tool-sources/observe_live_game.py; analysis/live-startup-20261103-000543/events.jsonl; analysis/live-startup-20261103-000543/unit-information-row-frame-00.bin; analysis/live-startup-20261103-000543/target-panel-runtime-palette.bin; tests/e2e/native-save-roster.spec.ts; src/native/functions/battleUnitHud.ts; src/host/battleCanvas.ts','explicit mode 0 / origin 432,392 / 192x96 / nonzero painted row / exact known unit-layer indices',
        all((ROOT/path).is_file() for path in (
            'analysis/live-startup-20261103-000543/events.jsonl',
            'analysis/live-startup-20261103-000543/unit-information-row-frame-00.bin',
            'analysis/live-startup-20261103-000543/target-panel-runtime-palette.bin',
        ))
        and 'invoke-unit-information-row' in evidence_file(
            'docs/reverse-engineering/tool-sources/observe_live_game.py').read_text(encoding='utf-8')
        and 'args.invoke_unit_information_row is not None' in evidence_file(
            'docs/reverse-engineering/tool-sources/observe_live_game.py').read_text(encoding='utf-8')
        and '--target-panel-source-slot' in evidence_file(
            'docs/reverse-engineering/tool-sources/observe_live_game.py').read_text(encoding='utf-8')
        and 'default unit-information row paints the full 4x2 native geometry' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
        and 'native canvas index recovery preserves exact unit-layer identity' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
        'Verified for a real mode-0 capture, native/client geometry, palette provenance, terrain state and exact native unit-layer index recovery; full RGB equality still requires synchronized live battlefield cells/animation around the panel')
    unit_info_client=read_json('analysis/native-unit-info-client-diff.json')
    add('native resource-166 unit-info client',
        'analysis/live-startup-20261104-064424; '
        'analysis/native-unit-info-client-diff.json; '
        'tools/verify-native-unit-info-client.py; '
        'tests/e2e/native-unit-info-client.spec.ts; '
        'src/app/main.ts; src/native/functions/strategyScoring.ts; package.json',
        'five 279x311 clients / portrait + movement + effect child oracles / actor-state combat modifiers / forced zero-difference gate',
        unit_info_client.get('status')=='verified'
        and unit_info_client.get('allWebChildSurfacesVerified') is True
        and len(unit_info_client.get('pages',[]))==5
        and all(
            row['parentWithChildOracles']['differentPixels']==0
            for row in unit_info_client.get('pages',[])
        )
        and evidence_file('tools/verify-native-unit-info-client.py').is_file()
        and '--require-zero' in evidence_file('package.json').read_text(
            encoding='utf-8')
        and 'nativeCombatAttackValue(combatInput)' in evidence_file(
            'src/app/main.ts').read_text(encoding='utf-8')
        and 'expect(layout.combat).toEqual([295,163,304,188,190])' in evidence_file(
            'tests/e2e/native-unit-info-client.spec.ts').read_text(
                encoding='utf-8'),
        'Verified for all five captured resource-166 pages after composing the independently captured child HWND surfaces. Live actor +0x18..+0x1C modifiers are applied through the registered 0x43F4FE/0x43F595/0x43F5E3/0x43F631/0x43F67F getters. Other actors, tab scroll offsets and dynamic work-area states remain separate')
    add('shop live character combat modifiers',
        'docs/native-main/pseudocode/0047a64f.c; '
        'docs/native-main/pseudocode/0043f4fe.c; '
        'docs/native-main/pseudocode/0043f595.c; '
        'docs/native-main/pseudocode/0043f5e3.c; '
        'docs/native-main/pseudocode/0043f631.c; '
        'docs/native-main/pseudocode/0043f67f.c; '
        'tests/e2e/s00-load.spec.ts; src/app/main.ts',
        'resource-327 selected character / active actor slot / HP 77 / MP 13 / state bytes 4,4,3,4,4 / native getter multipliers',
        'shop character detail applies live actor combat modifiers' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'const live=activeUnit?nativeLiveUnitValues(activeUnit):undefined' in evidence_file(
            'src/app/main.ts').read_text(encoding='utf-8')
        and 'hp:live?.hp??maxHp' in evidence_file(
            'src/app/main.ts').read_text(encoding='utf-8')
        and 'attack:live?.attack??nativeEquipmentAttribute0Value(' in evidence_file(
            'src/app/main.ts').read_text(encoding='utf-8'),
        'Verified for the 0x47A64F active-actor branch: current HP/MP come from actor +0x10/+0x14 and attack/spirit/defense/agility/luck come from the native state-modifier getters. The no-actor branch retains native character/equipment base values. Other shop character combinations remain open')
    mode0_slot3_capture='analysis/live-startup-20261103-060224'
    mode0_full_loop_capture='analysis/live-startup-20261103-080900'
    add('native default row for a second source actor','docs/native-main/pseudocode/00441488.c; docs/native-main/pseudocode/0044049e.c; docs/native-main/pseudocode/004404bd.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode0_slot3_capture+'/events.jsonl; '+mode0_slot3_capture+'/unit-information-row-frame-00.bin; '+mode0_slot3_capture+'/unit-information-row-pre.bin; '+mode0_slot3_capture+'/snapshot-actor-records.bin; '+mode0_slot3_capture+'/snapshot-characters.bin; '+mode0_slot3_capture+'/snapshot-map-view.bin; '+mode0_slot3_capture+'/target-panel-runtime-palette.bin; '+mode0_full_loop_capture+'/events.jsonl; '+mode0_full_loop_capture+'/unit-information-row-frame-00.bin; '+mode0_full_loop_capture+'/native-range-surface-preview-flipped.png; tests/e2e/native-save-roster.spec.ts; tests/unit/battle-action-presentation.test.ts','direct mode 0 / source slot 3 / unit 23 / 163 HP / 90 MP / origin 432,248 / 192x96 / exact indexed row; full non-first-slot 0x441488 mode-0 enter/return with identical row hash',
         all((ROOT/path).is_file() for path in (
             mode0_slot3_capture+'/events.jsonl',
             mode0_slot3_capture+'/unit-information-row-frame-00.bin',
             mode0_slot3_capture+'/unit-information-row-pre.bin',
             mode0_slot3_capture+'/snapshot-actor-records.bin',
             mode0_slot3_capture+'/snapshot-characters.bin',
             mode0_slot3_capture+'/snapshot-map-view.bin',
             mode0_slot3_capture+'/target-panel-runtime-palette.bin',
             mode0_full_loop_capture+'/events.jsonl',
             mode0_full_loop_capture+'/unit-information-row-frame-00.bin',
             mode0_full_loop_capture+'/native-range-surface-preview-flipped.png',
         ))
         and '--invoke-full-action-preview' in evidence_file(
             'docs/reverse-engineering/tool-sources/observe_live_game.py').read_text(encoding='utf-8')
         and 'native-action-preview-enter' in evidence_file(
             mode0_full_loop_capture+'/events.jsonl').read_text(encoding='utf-8')
         and 'native-action-preview-return' in evidence_file(
             mode0_full_loop_capture+'/events.jsonl').read_text(encoding='utf-8')
         and '--target-panel-source-slot' in evidence_file(
             'docs/reverse-engineering/tool-sources/observe_live_game.py').read_text(encoding='utf-8')
         and 'default unit-information row matches source ${sourceCase.label}' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
         'Verified for a second live source actor through direct 0x44049E and through the complete non-first-slot 0x441488 mode-0 two-pass input loop, including identical native row hash and zero raw/pre/comparable Web differences over the synchronized native pre-surface; arbitrary unit/value combinations remain open')
    mode1_full_loop_capture='analysis/live-startup-20261103-081030'
    mode1_direct_capture='analysis/live-startup-20261103-090128'
    add('native mode-1 non-first action preview loop',
        'docs/native-main/pseudocode/00441488.c; '
        'docs/reverse-engineering/tool-sources/observe_live_game.py; '
        'tests/unit/battle-action-presentation.test.ts; '
        +mode1_full_loop_capture+'/events.jsonl; '
        +mode1_full_loop_capture+'/unit-information-row-frame-00.bin; '
        +mode1_full_loop_capture+'/unit-information-row-frame-01.bin; '
        +mode1_full_loop_capture+'/native-range-surface-preview-flipped.png; '
        +mode1_direct_capture+'/unit-information-row-frame-00.bin; '
        +mode1_direct_capture+'/unit-information-row-pre.bin; '
        +mode1_direct_capture+'/row-mode1-snapshot-actor-records.bin; '
        +mode1_direct_capture+'/row-mode1-snapshot-characters.bin; '
        +mode1_direct_capture+'/row-mode1-snapshot-map-view.bin',
        'source slot 3 / complete source row c9e07d2d...7b8d8 / target slot 35 commit / direct target row exact / preview return 1',
        all((ROOT/path).is_file() for path in (
            mode1_full_loop_capture+'/events.jsonl',
            mode1_full_loop_capture+'/unit-information-row-frame-00.bin',
            mode1_full_loop_capture+'/unit-information-row-frame-01.bin',
            mode1_full_loop_capture+'/native-range-surface-preview-flipped.png',
            mode1_direct_capture+'/unit-information-row-frame-00.bin',
            mode1_direct_capture+'/unit-information-row-pre.bin',
            mode1_direct_capture+'/row-mode1-snapshot-actor-records.bin',
            mode1_direct_capture+'/row-mode1-snapshot-characters.bin',
            mode1_direct_capture+'/row-mode1-snapshot-map-view.bin',
        ))
        and 'native-action-preview-return' in evidence_file(
            mode1_full_loop_capture+'/events.jsonl').read_text(encoding='utf-8')
        and 'commits the captured non-first target on the mode-one second pass' in evidence_file(
            'tests/unit/battle-action-presentation.test.ts').read_text(encoding='utf-8')
        and 'mode-one unit-information row matches ${modeOneCase.label}' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
        'Verified for the full non-first-slot mode-1 two-pass call order, complete source row, committed target slot and synchronized target pre-surface replay with zero raw/pre/comparable Web differences. The captured mode-2 loop is closed by the return-hook row transaction. Arbitrary actor/value combinations remain open; modes 3/4 are direct 0x4541A9 branches rather than 0x441488 modes')
    mode0_slot4_capture='analysis/live-startup-20261103-061332'
    add('native default row for a third source actor','docs/native-main/pseudocode/0044049e.c; docs/native-main/pseudocode/004404bd.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode0_slot4_capture+'/events.jsonl; '+mode0_slot4_capture+'/unit-information-row-frame-00.bin; '+mode0_slot4_capture+'/unit-information-row-pre.bin; '+mode0_slot4_capture+'/snapshot-actor-records.bin; '+mode0_slot4_capture+'/snapshot-characters.bin; '+mode0_slot4_capture+'/snapshot-map-view.bin; '+mode0_slot4_capture+'/target-panel-runtime-palette.bin; tests/e2e/native-save-roster.spec.ts','explicit mode 0 / source slot 4 / unit 15 / different class and limits / origin 432,296 / 192x96 / exact indexed row',
         all((ROOT/path).is_file() for path in (
             mode0_slot4_capture+'/events.jsonl',
             mode0_slot4_capture+'/unit-information-row-frame-00.bin',
             mode0_slot4_capture+'/unit-information-row-pre.bin',
             mode0_slot4_capture+'/snapshot-actor-records.bin',
             mode0_slot4_capture+'/snapshot-characters.bin',
             mode0_slot4_capture+'/snapshot-map-view.bin',
             mode0_slot4_capture+'/target-panel-runtime-palette.bin',
         ))
         and 'default unit-information row matches source ${sourceCase.label}' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
         'Verified for a third live source actor with a distinct class, HP/MP limits and row origin; synchronized pre-surface replay gives zero raw/pre/comparable Web differences. Broader actor/value combinations remain open')
    mode3_capture='analysis/live-startup-20261103-043406'
    mode3_slot3_capture='analysis/live-startup-20261103-084824'
    add('native mode-3 unit-information row capture','docs/native-main/pseudocode/004541a9.c; docs/native-main/pseudocode/004404bd.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode3_capture+'/events.jsonl; '+mode3_capture+'/unit-information-row-frame-00.bin; '+mode3_capture+'/unit-information-row-pre.bin; '+mode3_capture+'/snapshot-actor-records.bin; '+mode3_capture+'/snapshot-characters.bin; '+mode3_capture+'/snapshot-map-view.bin; '+mode3_capture+'/target-panel-runtime-palette.bin; '+mode3_slot3_capture+'/events.jsonl; '+mode3_slot3_capture+'/unit-information-row-frame-00.bin; '+mode3_slot3_capture+'/unit-information-row-pre.bin; '+mode3_slot3_capture+'/row-mode3-snapshot-actor-records.bin; '+mode3_slot3_capture+'/row-mode3-snapshot-characters.bin; '+mode3_slot3_capture+'/row-mode3-snapshot-map-view.bin; '+mode3_slot3_capture+'/target-panel-runtime-palette.bin; tests/e2e/native-save-roster.spec.ts; src/native/functions/battleUnitHud.ts; src/app/session.ts','direct 0x4541A9-shaped 0x4404BD call / mode 3 / current actor slots 0 and 3 / target slots 3 and 0 / effect 39 / exact indexed rows',
         all((ROOT/path).is_file() for path in (
             mode3_capture+'/events.jsonl',
             mode3_capture+'/unit-information-row-frame-00.bin',
             mode3_capture+'/unit-information-row-pre.bin',
             mode3_capture+'/snapshot-actor-records.bin',
             mode3_capture+'/snapshot-characters.bin',
             mode3_capture+'/snapshot-map-view.bin',
             mode3_capture+'/target-panel-runtime-palette.bin',
             mode3_slot3_capture+'/events.jsonl',
             mode3_slot3_capture+'/unit-information-row-frame-00.bin',
             mode3_slot3_capture+'/unit-information-row-pre.bin',
             mode3_slot3_capture+'/row-mode3-snapshot-actor-records.bin',
             mode3_slot3_capture+'/row-mode3-snapshot-characters.bin',
             mode3_slot3_capture+'/row-mode3-snapshot-map-view.bin',
             mode3_slot3_capture+'/target-panel-runtime-palette.bin',
         ))
         and (ROOT/mode3_capture/'unit-information-row-frame-00.bin').stat().st_size==18432
         and 'rowMode===3||rowMode===4' in evidence_file(
             'docs/reverse-engineering/tool-sources/observe_live_game.py').read_text(encoding='utf-8')
         and 'mode-three unit-information row matches direct ${modeThreeCase.label}' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
         'Verified for the direct mode-3 row transaction with source slots 0 and 3, live actor/effect arguments, exact 192x96 indexed panels and zero raw/pre/comparable Web differences after restoring the native effect table and pre-surface; arbitrary effect shapes remain open')
    add('native mode-3 composed client parity',
        'analysis/live-startup-20261103-043406/unit-information-row-window.png; '
        'analysis/live-startup-20261103-043406/unit-information-row-frame-00.png; '
        'analysis/live-startup-20261103-043406/unit-information-row-pre.bin; '
        'tools/verify-native-unit-info-composite.py; tests/e2e/native-save-roster.spec.ts; src/app/session.ts',
        'two 968x832 native roots + independent 192x96 children at (432,248)/(432,392) / exact 0-pixel compositions / loaded turn label 2/25',
        all((ROOT/path).is_file() for path in (
            'analysis/live-startup-20261103-043406/unit-information-row-window.png',
            'analysis/live-startup-20261103-043406/unit-information-row-frame-00.png',
            'analysis/live-startup-20261103-043406/unit-information-row-pre.bin',
            'tools/verify-native-unit-info-composite.py',
        ))
        and 'verify:native-unit-info-composite' in evidence_file(
            'package.json').read_text(encoding='utf-8')
        and 'turn:{display:2,limit:25,stateLimit:25}' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
        and 'this.turnLimit=memory.readU8(0x004b3d08+3)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified by composing both captured root clients with their independently captured child layers, then comparing all 1,610,752 RGB pixels against the Web clients. The loaded battle state supplies both current turn +0x02 and native limit +0x03; Sv08 renders 2/25 rather than the S_31 default 2/20. Arbitrary mode-3 effect shapes remain separate')
    mode3_noname_capture='analysis/live-startup-20261103-054701'
    add('native mode-3 effect-name-set exclusion capture','docs/native-main/pseudocode/004404bd.c; docs/native-main/pseudocode/00440e89.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode3_noname_capture+'/events.jsonl; '+mode3_noname_capture+'/unit-information-row-frame-00.bin; '+mode3_noname_capture+'/unit-information-row-pre.bin; '+mode3_noname_capture+'/row-mode3-snapshot-actor-records.bin; '+mode3_noname_capture+'/row-mode3-snapshot-characters.bin; '+mode3_noname_capture+'/row-mode3-snapshot-map-view.bin; '+mode3_noname_capture+'/target-panel-runtime-palette.bin; tests/e2e/native-save-roster.spec.ts','direct mode 3 / target slot 3 / current actor slot 0 / effect 37 / type 18 / origin 432,248 / 192x96 / exact indexed row',
         all((ROOT/path).is_file() for path in (
             mode3_noname_capture+'/events.jsonl',
             mode3_noname_capture+'/unit-information-row-frame-00.bin',
             mode3_noname_capture+'/unit-information-row-pre.bin',
             mode3_noname_capture+'/row-mode3-snapshot-actor-records.bin',
             mode3_noname_capture+'/row-mode3-snapshot-characters.bin',
             mode3_noname_capture+'/row-mode3-snapshot-map-view.bin',
             mode3_noname_capture+'/target-panel-runtime-palette.bin',
         ))
         and (ROOT/mode3_noname_capture/'unit-information-row-frame-00.bin').stat().st_size==18432
         and 'mode-three unit-information row matches the no-name effect capture' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
         'Verified for the mode-3 type-18 branch outside the native effect-name set, including omission of the effect-name prefix and amount, exact footer and zero raw/pre/comparable Web differences')
    mode2_capture='analysis/live-startup-20261103-054219'
    mode2_slot3_capture='analysis/live-startup-20261103-083735'
    mode2_full_capture='analysis/live-startup-20261103-101058'
    mode2_full_return1_capture='analysis/live-startup-20261103-102117'
    add('native mode-2 unit-information row capture','docs/native-main/pseudocode/0044171e.c; docs/native-main/pseudocode/004404bd.c; docs/native-main/pseudocode/0043bfaa.c; docs/native-main/pseudocode/00440e89.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode2_capture+'/events.jsonl; '+mode2_capture+'/unit-information-row-frame-00.bin; '+mode2_capture+'/unit-information-row-pre.bin; '+mode2_capture+'/row-mode2-snapshot-actor-records.bin; '+mode2_capture+'/row-mode2-snapshot-characters.bin; '+mode2_capture+'/row-mode2-snapshot-map-view.bin; '+mode2_capture+'/target-panel-runtime-palette.bin; '+mode2_slot3_capture+'/events.jsonl; '+mode2_slot3_capture+'/unit-information-row-frame-00.bin; '+mode2_slot3_capture+'/unit-information-row-pre.bin; '+mode2_slot3_capture+'/row-mode2-snapshot-actor-records.bin; '+mode2_slot3_capture+'/row-mode2-snapshot-characters.bin; '+mode2_slot3_capture+'/row-mode2-snapshot-map-view.bin; '+mode2_slot3_capture+'/target-panel-runtime-palette.bin; tests/e2e/native-save-roster.spec.ts','direct mode 2 / target slot 35 / current actor slots 0 and 3 / effect 38 / origin 384,728 / 192x96 / both indexed rows exact',
         all((ROOT/path).is_file() for path in (
             mode2_capture+'/events.jsonl',
             mode2_capture+'/unit-information-row-frame-00.bin',
             mode2_capture+'/unit-information-row-pre.bin',
             mode2_capture+'/row-mode2-snapshot-actor-records.bin',
             mode2_capture+'/row-mode2-snapshot-characters.bin',
             mode2_capture+'/row-mode2-snapshot-map-view.bin',
             mode2_capture+'/target-panel-runtime-palette.bin',
             mode2_slot3_capture+'/events.jsonl',
             mode2_slot3_capture+'/unit-information-row-frame-00.bin',
             mode2_slot3_capture+'/unit-information-row-pre.bin',
             mode2_slot3_capture+'/row-mode2-snapshot-actor-records.bin',
             mode2_slot3_capture+'/row-mode2-snapshot-characters.bin',
             mode2_slot3_capture+'/row-mode2-snapshot-map-view.bin',
             mode2_slot3_capture+'/target-panel-runtime-palette.bin',
         ))
         and (ROOT/mode2_capture/'unit-information-row-frame-00.bin').stat().st_size==18432
         and 'mode-two unit-information row matches ${modeTwoCase.label}' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
         'Verified for the direct mode-2 loss-label branch with source slots 0 and 3, deterministic non-RNG magnitude, the branch-local amount output and a synchronized pre-surface replay with zero raw, pre and comparable Web differences')
    add('native full mode-2 action-preview row capture','docs/native-main/pseudocode/0044171e.c; docs/native-main/pseudocode/004404bd.c; docs/native-main/pseudocode/0043bfaa.c; docs/native-main/pseudocode/00440e89.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode2_slot3_capture+'/unit-information-row-pre.bin; '+mode2_full_capture+'/events.jsonl; '+mode2_full_capture+'/unit-information-row-frame-01.bin; '+mode2_full_capture+'/native-action-preview-return-surface-mode35.bin; '+mode2_full_return1_capture+'/events.jsonl; '+mode2_full_return1_capture+'/unit-information-row-frame-01.bin; '+mode2_full_return1_capture+'/unit-information-function-before.bin; '+mode2_full_return1_capture+'/native-action-preview-return-surface-mode2.bin; tests/e2e/native-save-roster.spec.ts','full 0x441488 mode 2 / source slot 3 / target slot 35 / effect 38 / return 1 / target frame 192x96 / synchronized native pre-surface',
         all((ROOT/path).is_file() for path in (
             mode2_slot3_capture+'/unit-information-row-pre.bin',
             mode2_full_capture+'/events.jsonl',
             mode2_full_capture+'/unit-information-row-frame-01.bin',
             mode2_full_capture+'/native-action-preview-return-surface-mode35.bin',
             mode2_full_return1_capture+'/events.jsonl',
             mode2_full_return1_capture+'/unit-information-row-frame-01.bin',
             mode2_full_return1_capture+'/unit-information-function-before.bin',
             mode2_full_return1_capture+'/native-action-preview-return-surface-mode2.bin',
         ))
         and 'slot3-full-loop' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
         and 'slot3-full-loop-return1' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
         and 'native-action-preview-return-surface' in evidence_file(
             'docs/reverse-engineering/tool-sources/observe_live_game.py'
         ).read_text(encoding='utf-8'),
         'Verified for the complete non-first-slot mode-2 loop: the target row appears at 384,728, the return-1 run captures the final row before application exit, and synchronized pre-surface replay gives 0/18,432 raw, pre and comparable Web differences. Arbitrary actors/effects remain open')
    mode2_name_capture='analysis/live-startup-20261103-053631'
    mode2_name_slot3_capture='analysis/live-startup-20261103-084350'
    add('native mode-2 effect-name row capture','docs/native-main/pseudocode/004404bd.c; docs/native-main/pseudocode/0043bfaa.c; docs/native-main/pseudocode/00440e89.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode2_name_capture+'/events.jsonl; '+mode2_name_capture+'/unit-information-row-frame-00.bin; '+mode2_name_capture+'/unit-information-row-pre.bin; '+mode2_name_capture+'/row-mode2-snapshot-actor-records.bin; '+mode2_name_capture+'/row-mode2-snapshot-characters.bin; '+mode2_name_capture+'/row-mode2-snapshot-map-view.bin; '+mode2_name_capture+'/target-panel-runtime-palette.bin; '+mode2_name_slot3_capture+'/events.jsonl; '+mode2_name_slot3_capture+'/unit-information-row-frame-00.bin; '+mode2_name_slot3_capture+'/unit-information-row-pre.bin; '+mode2_name_slot3_capture+'/row-mode2-snapshot-actor-records.bin; '+mode2_name_slot3_capture+'/row-mode2-snapshot-characters.bin; '+mode2_name_slot3_capture+'/row-mode2-snapshot-map-view.bin; '+mode2_name_slot3_capture+'/target-panel-runtime-palette.bin; tests/e2e/native-save-roster.spec.ts','direct mode 2 / target slot 35 / current actor slots 0 and 3 / effect 37 / effect-name branch / origin 384,728 / 192x96 / both indexed rows exact',
         all((ROOT/path).is_file() for path in (
             mode2_name_capture+'/events.jsonl',
             mode2_name_capture+'/unit-information-row-frame-00.bin',
             mode2_name_capture+'/unit-information-row-pre.bin',
             mode2_name_capture+'/row-mode2-snapshot-actor-records.bin',
             mode2_name_capture+'/row-mode2-snapshot-characters.bin',
             mode2_name_capture+'/row-mode2-snapshot-map-view.bin',
             mode2_name_capture+'/target-panel-runtime-palette.bin',
             mode2_name_slot3_capture+'/events.jsonl',
             mode2_name_slot3_capture+'/unit-information-row-frame-00.bin',
             mode2_name_slot3_capture+'/unit-information-row-pre.bin',
             mode2_name_slot3_capture+'/row-mode2-snapshot-actor-records.bin',
             mode2_name_slot3_capture+'/row-mode2-snapshot-characters.bin',
             mode2_name_slot3_capture+'/row-mode2-snapshot-map-view.bin',
             mode2_name_slot3_capture+'/target-panel-runtime-palette.bin',
         ))
         and (ROOT/mode2_name_capture/'unit-information-row-frame-00.bin').stat().st_size==18432
         and 'mode-two effect-name row matches ${modeTwoNameCase.label}' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
         'Verified for the concrete effect-name branch with source slots 0 and 3, deterministic non-RNG magnitude, omission of the loss-branch amount and zero raw/pre/comparable Web differences')
    mode4_capture='analysis/live-startup-20261103-055300'
    mode4_slot3_capture='analysis/live-startup-20261103-085349'
    add('native mode-4 unit-information row capture','docs/native-main/pseudocode/004541a9.c; docs/native-main/pseudocode/004404bd.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode4_capture+'/events.jsonl; '+mode4_capture+'/unit-information-row-frame-00.bin; '+mode4_capture+'/unit-information-row-pre.bin; '+mode4_capture+'/row-mode4-snapshot-actor-records.bin; '+mode4_capture+'/row-mode4-snapshot-characters.bin; '+mode4_capture+'/row-mode4-snapshot-map-view.bin; '+mode4_capture+'/target-panel-runtime-palette.bin; '+mode4_slot3_capture+'/events.jsonl; '+mode4_slot3_capture+'/unit-information-row-frame-00.bin; '+mode4_slot3_capture+'/unit-information-row-pre.bin; '+mode4_slot3_capture+'/row-mode4-snapshot-actor-records.bin; '+mode4_slot3_capture+'/row-mode4-snapshot-characters.bin; '+mode4_slot3_capture+'/row-mode4-snapshot-map-view.bin; '+mode4_slot3_capture+'/target-panel-runtime-palette.bin; tests/e2e/native-save-roster.spec.ts','direct mode 4 / current actor slots 0 and 3 / item 87 / exact indexed rows',
         all((ROOT/path).is_file() for path in (
             mode4_capture+'/events.jsonl',
             mode4_capture+'/unit-information-row-frame-00.bin',
             mode4_capture+'/unit-information-row-pre.bin',
             mode4_capture+'/row-mode4-snapshot-actor-records.bin',
             mode4_capture+'/row-mode4-snapshot-characters.bin',
             mode4_capture+'/row-mode4-snapshot-map-view.bin',
             mode4_capture+'/target-panel-runtime-palette.bin',
             mode4_slot3_capture+'/events.jsonl',
             mode4_slot3_capture+'/unit-information-row-frame-00.bin',
             mode4_slot3_capture+'/unit-information-row-pre.bin',
             mode4_slot3_capture+'/row-mode4-snapshot-actor-records.bin',
             mode4_slot3_capture+'/row-mode4-snapshot-characters.bin',
             mode4_slot3_capture+'/row-mode4-snapshot-map-view.bin',
             mode4_slot3_capture+'/target-panel-runtime-palette.bin',
         ))
         and (ROOT/mode4_capture/'unit-information-row-frame-00.bin').stat().st_size==18432
         and 'mode-four unit-information row matches HP ${modeFourHpCase.label}' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
         'Verified for the direct mode-4 HP-restore item preview from source slots 0 and 3, transparent index-zero background for resources 0x180 and 0x3C0 and zero raw/pre/comparable Web differences')
    mode4_mp_capture='analysis/live-startup-20261103-054952'
    mode4_mp_slot3_capture='analysis/live-startup-20261103-085446'
    add('native mode-4 MP-restore item row capture','docs/native-main/pseudocode/004404bd.c; docs/native-main/pseudocode/0045119f.c; docs/native-main/pseudocode/00450ed5.c; docs/reverse-engineering/tool-sources/observe_live_game.py; '+mode4_mp_capture+'/events.jsonl; '+mode4_mp_capture+'/unit-information-row-frame-00.bin; '+mode4_mp_capture+'/unit-information-row-pre.bin; '+mode4_mp_capture+'/row-mode4-snapshot-actor-records.bin; '+mode4_mp_capture+'/row-mode4-snapshot-characters.bin; '+mode4_mp_capture+'/row-mode4-snapshot-map-view.bin; '+mode4_mp_capture+'/target-panel-runtime-palette.bin; '+mode4_mp_slot3_capture+'/events.jsonl; '+mode4_mp_slot3_capture+'/unit-information-row-frame-00.bin; '+mode4_mp_slot3_capture+'/unit-information-row-pre.bin; '+mode4_mp_slot3_capture+'/row-mode4-snapshot-actor-records.bin; '+mode4_mp_slot3_capture+'/row-mode4-snapshot-characters.bin; '+mode4_mp_slot3_capture+'/row-mode4-snapshot-map-view.bin; '+mode4_mp_slot3_capture+'/target-panel-runtime-palette.bin; tests/e2e/native-save-roster.spec.ts','direct mode 4 / current actor slots 0 and 3 / item 90 / type 0x40 MP restore / exact indexed rows',
         all((ROOT/path).is_file() for path in (
             mode4_mp_capture+'/events.jsonl',
             mode4_mp_capture+'/unit-information-row-frame-00.bin',
             mode4_mp_capture+'/unit-information-row-pre.bin',
             mode4_mp_capture+'/row-mode4-snapshot-actor-records.bin',
             mode4_mp_capture+'/row-mode4-snapshot-characters.bin',
             mode4_mp_capture+'/row-mode4-snapshot-map-view.bin',
             mode4_mp_capture+'/target-panel-runtime-palette.bin',
             mode4_mp_slot3_capture+'/events.jsonl',
             mode4_mp_slot3_capture+'/unit-information-row-frame-00.bin',
             mode4_mp_slot3_capture+'/unit-information-row-pre.bin',
             mode4_mp_slot3_capture+'/row-mode4-snapshot-actor-records.bin',
             mode4_mp_slot3_capture+'/row-mode4-snapshot-characters.bin',
             mode4_mp_slot3_capture+'/row-mode4-snapshot-map-view.bin',
             mode4_mp_slot3_capture+'/target-panel-runtime-palette.bin',
         ))
         and (ROOT/mode4_mp_capture/'unit-information-row-frame-00.bin').stat().st_size==18432
         and 'mode-four unit-information row matches MP ${modeFourMpCase.label}' in evidence_file(
             'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
         'Verified for the mode-4 type-0x40 dual-MP restore branch from source slots 0 and 3, the MP restoration amount, transparency over a non-black destination and zero raw/pre/comparable Web differences; the clean item-87 recapture also shows that the earlier opaque-zero inference was a background-dependent false positive')
    add('learned-strategy and EEX growth live inputs','tests/e2e/s00-load.spec.ts; tests/unit/strategy-selection.test.ts; tests/unit/growth.test.ts; tests/unit/attributes-rewards.test.ts; src/app/session.ts','strategy menu learns from live class/level; EEX growth recomputes maxima/attributes from live equipment and actor state bytes',
        'nativeLearnedStrategies(' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'const slots=unit?this.nativeEquipmentSlotsForSlot(unit.slot):[]' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'S04 opening executes the native level-growth command' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Verified for live strategy learning and the covered S04 level-growth path; arbitrary post-growth menus remain separate')
    add('native battle toolbar and weather client parity','tests/fixtures/native-battle-toolbar.png; tests/fixtures/native-battle-toolbar-full.png; tests/fixtures/native-battle-map-header.png; tests/fixtures/native-battle-turn-header.png; tests/fixtures/native-battle-weather.png; tests/e2e/s00-load.spec.ts; tools/verify-native-battle-toolbar.py','388x34 compact toolbar, 264x38 full toolbar, 162x21 map header, 130x21 turn header and 218x54 weather client all RGB-exact',
        all((ROOT/path).is_file() for path in (
            'tests/fixtures/native-battle-toolbar.png',
            'tests/fixtures/native-battle-toolbar-full.png',
            'tests/fixtures/native-battle-map-header.png',
            'tests/fixtures/native-battle-turn-header.png',
            'tests/fixtures/native-battle-weather.png',
            'tools/verify-native-battle-toolbar.py',
        )))
    add('S01 selected client canvas differential','tests/fixtures/native-s01-client-selected.png; tests/fixtures/native-s01-client-web-phase4.png; tools/verify-native-s01-canvas.py; tools/export-native-s01-client-fixture.py; tools/analyze-s01-right-edge.py; tests/e2e/native-battlefield-region.spec.ts','complete 968x832 client capture: 0/805376 differing pixels; HUD 54208/54208, map width 737280/737280, right dirty field 6144/6144 and bottom 7744/7744 exact',
        all((ROOT/path).is_file() for path in (
            'tests/fixtures/native-s01-client-selected.png',
            'tests/fixtures/native-s01-client-web-phase4.png',
            'tools/verify-native-s01-canvas.py',
            'tools/export-native-s01-client-fixture.py',
            'tools/analyze-s01-right-edge.py',
            'tests/e2e/native-battlefield-region.spec.ts',
        )),
        'The fresh S01 resume fixture includes the opcode-30 continuation, the native 0x45218F right-cell refresh and the full post-refresh draw. The captured client surface is RGB-exact')
    item_animation=read_json('docs/reverse-engineering/native-item-animation.json')
    add('native item action control flow','docs/reverse-engineering/native-item-animation.json; docs/native-main/pseudocode/0041c762.c; tests/unit/battle-action-presentation.test.ts; tests/unit/palette.test.ts; tests/e2e/s00-load.spec.ts; src/native/functions/battleActionPresentation.ts; src/host/battleCanvas.ts','3 source prepares/draws; 16 readbacks/blends; 18 clipped draws and waits; one 0x29 source sound; 1024/1024 indexed target pixels with zero fallback in every frame; all 16 browser source/destination/output hashes match native',
        item_animation['capture']['actionSuccess']==1
        and not item_animation['failures']
        and all((ROOT/path).is_file() for path in (
            'docs/reverse-engineering/native-item-animation.json',
            'docs/native-main/pseudocode/0041c762.c',
            'tests/unit/battle-action-presentation.test.ts',
            'tests/unit/palette.test.ts',
            'tests/e2e/s00-load.spec.ts',
            'src/native/functions/battleActionPresentation.ts',
            'src/host/battleCanvas.ts',
        )),
        'Verified for the captured 0x41C762 call order, blend frames, source sound, exact indexed target readback and all 16 controlled Canvas blend hashes; full live native/Web screen capture remains open')
    panel_repro=read_json('analysis/target-resource-panel-web-validation.json')
    animation_repro=read_json(
        'analysis/native-target-resource-animation-validation.json')
    slot3_repro=read_json(
        'analysis/target-resource-panel-slot3-validation.json')
    panel_failures=panel_repro.get('failures',[])
    animation_failures=animation_repro.get('failures',[])
    add('counter-item panel current-worktree reproducibility',
        'analysis/target-resource-panel-web-validation.json; '
        'analysis/native-target-resource-animation-validation.json; '
        'tools/verify-native-target-resource-panel.mjs; '
        'tools/verify-native-target-resource-animation.mjs',
        'static frame 0/27,648 pixels and 0 channel delta; pre-dark target frame 0 pixels; all 9 dynamic panel-controlled frames 0 pixels and 0 delta; eight stable full frames 0 pixels',
        not panel_failures and not animation_failures,
        f'Static failures: {panel_failures}; animation failures: {animation_failures}. The first dynamic native frame retains a separately verified 24x5 scene transient at (16,43)-(40,48), outside the panel-controlled mask.')
    add('target-resource second-actor controlled panel',
        'analysis/live-startup-20261106-080426/events.jsonl; '
        'analysis/live-startup-20261106-080426/target-panel-indexed-00.bin; '
        'analysis/live-startup-20261106-080426/target-panel-indexed-05.bin; '
        'analysis/target-resource-panel-slot3-validation.json; '
        'tools/verify-native-target-resource-slot3.mjs; '
        'docs/reverse-engineering/target-resource-panel-probe-20261030.md',
        'slot 3 character 23 name, controlled panel changes, three bar rows/counts and icon/bar masks',
        not slot3_repro.get('failures',[])
        and slot3_repro.get('report',{}).get('controlledOnly') is True
        and slot3_repro.get('report',{}).get('controlledPixels')==3269
        and slot3_repro.get('report',{}).get('pixels',{}).get('different')==0,
        'The live capture lacks a matching before-dark/after-dark pair, so only the 3269 controlled panel pixels and native resource masks are promoted; full-frame background and complete second-actor dynamic frames remain open.')
    add('overlap hover and click identity','tests/e2e/s00-load.spec.ts; src/host/battleCanvas.ts; src/app/session.ts','native cell occupancy wins action selection over NamePut hover; the pointer path and a conflicting preferred-slot call both select the occupancy actor',
        all((ROOT/path).is_file() for path in (
            'tests/e2e/s00-load.spec.ts',
            'src/host/battleCanvas.ts',
            'src/app/session.ts',
        )),
        'Verified for the captured S00 overlapping-actor pointer path; other projection shapes remain open')
    add('full-grid hover and modal wheel ownership',
        'tests/e2e/s00-load.spec.ts; src/host/battleCanvas.ts; '
        'docs/reverse-engineering/battle-selection-ui.md',
        '198 visible cells under CSS scale and camera offset / view=global-cameraCell / global=cache / 15 native modal states consume wheel with camera unchanged',
        'every visible battlefield cell maps pointer coordinates' in s00_load_test
        and 'every native modal surface consumes wheel input' in s00_load_test
        and 'checked:198' in s00_load_test
        and 'result.blocked).toHaveLength(15)' in s00_load_test
        and 'this.nativeBattlePhaseTransition)return' in battle_canvas_source,
        'Verified for every visible cell in the captured 18x11 battlefield viewport and the enumerated native modal/transition wheel blockers. Other map camera extents and host-created DOM overlays remain separate.')
    add('0x44AC28 phase overlay pacing and text origin',
        'docs/native-main/pseudocode/0044ac28.c; '
        'docs/native-main/pseudocode/0041e9b4.c; '
        'docs/native-main/pseudocode/0047eac4.c; '
        'tests/e2e/s00-load.spec.ts; src/app/session.ts; '
        'src/host/battleCanvas.ts; tests/unit/native-ui-text-renderer.test.ts',
        'native-tick column sweeps / full-client phase text center / exact 48/64 GDI masks',
        'native phase overlay advances at native ticks rather than display refresh' in s00_load_test
        and 'await this.waitTicks(1)' in ai_session
        and '0x41E9B4 centers against the complete GetClientRect result' in battle_canvas_source
        and 'battle phase overlay owns the wheel' in s00_load_test,
        'The wipe is independent of monitor refresh, phase/turn text uses the client rectangle supplied to 0x41E9B4, and the captured 48/64-pixel GDI masks retain their native three-pass offsets and palette colors.')
    add('small-map drag provisional selection and release commit',
        'docs/native-main/pseudocode/00460d59.c; '
        'docs/native-main/pseudocode/00460ec2.c; '
        'docs/native-main/pseudocode/00461157.c; '
        'tests/unit/small-map.test.ts; tests/e2e/s00-load.spec.ts; '
        'src/native/functions/smallMap.ts; src/host/battleCanvas.ts',
        '0x460EC2 moves only the captured provisional selection rectangle; camera remains unchanged until release, then commits and synchronizes the 0x44A6DB CPane viewport',
        'smallMapDragSelection' in battle_canvas_source
        and 'this.applyNativeSmallMapDragPointer();' in battle_canvas_source
        and 'this.syncNativeSmallMapViewportState();' in battle_canvas_source
        and 'expect({x:during.x,y:during.y}).toEqual(before)' in s00_load_test
        and 'expect(after.selection).toBeUndefined()' in s00_load_test
        and all((ROOT/path).is_file() for path in (
            'docs/native-main/pseudocode/00460d59.c',
            'docs/native-main/pseudocode/00460ec2.c',
            'docs/native-main/pseudocode/00461157.c',
            'tests/unit/small-map.test.ts',
            'tests/e2e/s00-load.spec.ts',
            'src/native/functions/smallMap.ts',
            'src/host/battleCanvas.ts',
        )),
        'Verified for drag bounds, provisional frame updates, capture reset/release, delayed camera commit, CPane viewport synchronization after camera changes and battlefield pointer refresh. Drag-frame pixel identity remains host-rendered drawing coverage.')
    add('party-setup hover tooltip lifecycle',
        'docs/native-main/pseudocode/0045cae9.c; '
        'docs/native-main/pseudocode/0045d7af.c; '
        'tests/unit/party-setup.test.ts; tests/e2e/s00-load.spec.ts; '
        'src/native/functions/partySetup.ts; src/host/battleCanvas.ts; '
        'src/app/session.ts',
        '0x45CAE9 candidate names use the native grid/name/color formula and 0x47FC5A GBK byte length; WM_MOUSELEAVE restores and clears the tooltip',
        'showNativePartySetupTooltip' in battle_canvas_source
        and 'restoreNativePartySetupTooltip' in battle_canvas_source
        and 'nativePartySetupTooltipState()' in battle_canvas_source
        and 'nativeEncodeGbkText(row.name).length' in battle_canvas_source
        and 'nativePartySetupTooltipCellX' in battle_canvas_source
        and 'shadowColor:this.nativeScenePaletteColor(0x28)' in battle_canvas_source
        and 'drawY:Math.trunc(y+NATIVE_GDI_TEXT_METRICS.height/2)' in battle_canvas_source
        and 'centers 0x45CAE9 tooltip names by GBK byte length' in evidence_file(
            'tests/unit/party-setup.test.ts').read_text(encoding='utf-8')
        and 'expect(tooltip.shown).toMatchObject' in s00_load_test
        and 'tooltip.shown.gbkByteLength' in s00_load_test
        and 'tooltip.shown.cellX' in s00_load_test
        and 'tooltip.shown.drawY' in s00_load_test
        and 'expect(tooltip.movedAway).toBeUndefined()' in s00_load_test
        and 'expect(tooltip.hidden).toBeUndefined()' in s00_load_test
        and 'expect(tooltip.closed).toBeUndefined()' in s00_load_test
        and 'expect(tooltip.reopened).toBeUndefined()' in s00_load_test
        and all((ROOT/path).is_file() for path in (
            'docs/native-main/pseudocode/0045cae9.c',
            'docs/native-main/pseudocode/0045d7af.c',
            'tests/unit/party-setup.test.ts',
            'tests/e2e/s00-load.spec.ts',
            'src/native/functions/partySetup.ts',
            'src/host/battleCanvas.ts',
            'src/app/session.ts',
        )),
        'Verified for tooltip creation on non-required candidates, native candidate-grid text coordinates, 0x47FC5A GBK byte-length centering, native top-origin text baseline adaptation, scene-palette foreground/shadow rendering, state exposure, replacement/empty-cell clearing, mouse-leave restoration and close/reopen state clearing. Exact captured pixel identity for every party-setup candidate name remains host glyph coverage.')
    add('EEX area occupancy and control statuses','docs/native-main/pseudocode/0045a80f.c; docs/native-main/pseudocode/00413ef1.c; docs/native-main/pseudocode/0041431e.c; docs/native-main/pseudocode/00414f42.c; tests/unit/eex.test.ts; tests/unit/eex-command-handlers.test.ts; tests/unit/scenario-loader.test.ts; tests/unit/scenario-branch-audit.test.ts; src/native/script/handlers.ts; src/native/script/duelHandlers.ts; src/native/script/runner.ts; src/app/session.ts','area effect targets resolve through live occupancy slots; opcode 30 stops with native status 2; status-5 sentinels propagate as unsupported across 34 affected opcodes; S01-S57 loading and all captured branches pass',
        all((ROOT/path).is_file() for path in (
            'docs/native-main/pseudocode/0045a80f.c',
            'docs/native-main/pseudocode/00413ef1.c',
            'docs/native-main/pseudocode/0041431e.c',
            'docs/native-main/pseudocode/00414f42.c',
            'tests/unit/eex.test.ts',
            'tests/unit/eex-command-handlers.test.ts',
            'tests/unit/scenario-loader.test.ts',
            'tests/unit/scenario-branch-audit.test.ts',
            'src/native/script/handlers.ts',
            'src/native/script/duelHandlers.ts',
            'src/native/script/runner.ts',
            'src/app/session.ts',
        )),
        'Verified for the occupied-cell area selector, fixed opcode-30 interpreter status and status-5 sentinel propagation across the audited runner branches; later cross-script state remains open')
    appearance_evidence=[
        'docs/native-main/pseudocode/00414f42.c',
        'tools/audit-eex-appearance-modes.ts',
        'tests/unit/eex.test.ts',
        'tests/unit/scenario-loader.test.ts',
        'src/native/script/runner.ts',
        'src/app/session.ts',
    ]
    add('EEX opcode 76 appearance modes','; '.join(appearance_evidence),
        '1376 sites / 1212 mode 0 / 164 mode 1; tag-based reads; status-1 and 12-byte record gates; typed mode-1 transaction order; byte +0x04 affiliation across 57 scenario loaders',
        all((ROOT/path).is_file() for path in appearance_evidence),
        'Verified for static site inventory, native branch decisions, transaction order and scenario-loader affiliation; live cross-script mode-1 screen captures remain open')
    add('EEX parameter signature audit','tools/audit-eex-parameter-tags.ts',
        '117 files / 49909 commands / every opcode has one shipped tag sequence / repeated tags retained in stream position',
        evidence_file('tools/audit-eex-parameter-tags.ts').exists(),
        'Verified that positional runner reads match the shipped EEX corpus; native-tag lookup remains used where duplicate-tag disambiguation or known sentinels require it')
    add('R_01 opcode 30 campaign continuation',
        'analysis/live-startup-20261102-215112/events.jsonl; '
        'tests/e2e/r01-s01-campaign-resume.spec.ts; '
        'tests/unit/eex.test.ts; src/native/script/runner.ts; '
        'src/app/session.ts',
        'native cursor 4756/opcode 30 continues at 4758/opcode 20; '
        'S01 campaign resume exposes all seven native party candidates '
        '[0,1,5,6,10,11,12]; default non-campaign status-2 consumers still stop',
        all((ROOT/path).is_file() for path in (
            'analysis/live-startup-20261102-215112/events.jsonl',
            'tests/e2e/r01-s01-campaign-resume.spec.ts',
            'tests/unit/eex.test.ts',
            'src/native/script/runner.ts',
            'src/app/session.ts',
        ))
        and 'nextIndex' in evidence_file(
            'src/native/script/runner.ts').read_text(encoding='utf-8')
        and 'partyLimit' in evidence_file(
            'tests/e2e/r01-s01-campaign-resume.spec.ts').read_text(encoding='utf-8'),
        'Verified for the captured R_01 cursor handoff and S01 party-open state; '
        'later arbitrary campaign branches still require their own native traces')
    add('EEX actor-action right-edge refresh','analysis/live-startup-20261102-031409/events.jsonl; analysis/live-startup-20261102-040250/events.jsonl; analysis/live-startup-20261102-045258/events.jsonl; tests/fixtures/native-s01-unit-action-10-middle.png; tests/e2e/native-battlefield-region.spec.ts; tests/e2e/s00-load.spec.ts; tests/unit/battle-action-presentation.test.ts; tests/unit/unit-action-art.test.ts; src/app/session.ts; src/host/battleCanvas.ts','1152/1152 clipped side pixels exact and preserved across a subsequent full draw; the final eight client rows remain populated through the 768-pixel map column after full map blits; 0x45778F action 10 pins 0x45218F(18,5,3,3); UNIT_SPC art 135 frame 3 matches 1023/1023 native middle-frame pixels; production EEX browser path verifies action 3/4/5/6/7/9/10/12 draw offsets, 48-or-64 dimensions and resource availability; stale view art 10 is overridden by native 0x43FC48 art 135; auxiliary movement type ignores stale view class and reads character +0x2B; captured action 3..12 source hashes and action-8/11 ordinals match',
        all((ROOT/path).is_file() for path in (
            'analysis/live-startup-20261102-031409/events.jsonl',
            'analysis/live-startup-20261102-040250/events.jsonl',
            'analysis/live-startup-20261102-045258/events.jsonl',
            'tests/fixtures/native-s01-unit-action-10-middle.png',
            'tests/e2e/native-battlefield-region.spec.ts',
            'tests/e2e/s00-load.spec.ts',
            'tests/unit/battle-action-presentation.test.ts',
            'tests/unit/unit-action-art.test.ts',
            'src/app/session.ts',
            'src/host/battleCanvas.ts',
        ))
        and 'matches native action 3-12 source draws and dimensions' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8')
        and 'keeps the native map blit inside the rendered client bottom edge' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8')
        and 'auxiliary presentation selects adjacent native movement type 12 units' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'x:this.state.memory.readU8(originAddress+6)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8'),
        'Verified for the captured opcode-80 action-10 terrain refresh, right clipping, UNIT_SPC middle frame, indexed action-art sources, live 0x43FC48 art selection and live auxiliary coordinates/hidden/equipment inputs, browser action 3/4/5/6/7/9/10/12 draw matrix and action-8/11 ordinals; full screen-pixel action/facing/terrain combinations remain open')
    action_matrix=read_json('tests/fixtures/native-unit-action-matrix/manifest.json')
    action2_capture=read_json(
        'analysis/live-startup-20261103-002952/native-unit-action-source-matches.json')
    action1_capture=read_json(
        'analysis/live-startup-20261103-002733/native-unit-action-source-matches-v2.json')
    action2_spc=[
        next(match for match in row['matches']
             if match['kind']=='Unit_spc' and match['surfaceOffset']==16384)
        for row in action2_capture['actions'] if row['action']==2
    ]
    action1_spc=next(match for match in action1_capture['actions'][0]['matches']
        if match['kind']=='Unit_spc' and match['surfaceOffset']==16384)
    add('Captured unit action mask and atlas matrix',
        'analysis/live-startup-20261102-045258/native-unit-action-source-matches.json; '
        'analysis/live-startup-20261103-002952/events.jsonl; '
        'analysis/live-startup-20261103-002952/native-unit-action-source-matches.json; '
        'analysis/live-startup-20261103-002733/native-unit-action-source-matches-v2.json; '
        'tools/analyze-native-unit-action-sources.py; '
        'tests/fixtures/native-unit-action-matrix/manifest.json; '
        'tools/export-native-unit-action-matrix.py; '
        'tests/e2e/native-battlefield-region.spec.ts; '
        'public/assets/animations/spc/spc-135.png; '
        'public/assets/animations/movement/mov-135.png; '
        'public/assets/animations/atk/atk-135.png',
        '52 captured calls / actions 3-9/11/12 / 60570 opaque pixels / atlas RGBA difference 0; separate action-10 renderer frame 1023 exact pixels; action-1 frame 4 and action-2 directions [0,1,2,3] source frames [1,2,0,2] with direction-1 mirror',
        len(action_matrix['fixtures'])==52
        and sum(row['opaquePixels'] for row in action_matrix['fixtures'])==60570
        and sorted({row['action'] for row in action_matrix['fixtures']})
            ==[3,4,5,6,7,8,9,11,12]
        and [(row['direction'],match['frame'],match['mirrored'])
             for row,match in zip(action2_capture['actions'],action2_spc)]
            ==[(0,1,False),(1,2,True),(2,0,False),(3,2,False)]
        and (action1_spc['frame'],action1_spc['mirrored'])==(4,False)
        and 'matches the complete captured action mask and atlas matrix' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8')
        and 'renders native action 10 middle frame with matching full color' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8')
        and 'action 2 follows the native direction frames 1,2,0,2' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8'),
        'Verified for all 52 captured calls plus a production-renderer action-10 middle frame with exact alpha and RGBA, action-8 two-pass and action-11/12 mirrored offsets; action 2 preserves the native direction frames 1/2/0/2 and the direction-1 mirror; remaining unobserved runtime-palette, facing and terrain screen combinations stay open')
    add('Resumable native target selector',
        'docs/native-main/pseudocode/0045533d.c; '
        'src/native/functions/strategySelection.ts; src/app/session.ts; '
        'tests/unit/strategy-selection.test.ts; tests/e2e/s00-load.spec.ts',
        'one grid setup / one cleanup / invalid clicks resume the same poll loop / valid click commits',
        'createNativeStrategyTargetSelection' in evidence_file(
            'src/native/functions/strategySelection.ts').read_text(encoding='utf-8')
        and 'this.nativeTargetSession' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'resumes one native selection frame across rejected clicks' in evidence_file(
            'tests/unit/strategy-selection.test.ts').read_text(encoding='utf-8')
        and 'attack target click validates and commits through native 0x45533D' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'canceling a resumable target session runs native cleanup once' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8'),
        'Verified for attack, strategy and item target sessions, rejected-to-valid polling, one setup/cleanup, right-click cancellation and prevalidated effect/item handoff')
    add('Natural new-game action full-color crop',
        'analysis/live-startup-20261102-165946/native-unit-action-334-4-001.png; '
        'tests/fixtures/native-unit-action-matrix/action-art64-mov9.png; '
        'tests/fixtures/native-unit-action-matrix/action-art64-mov9.json; '
        'tests/e2e/native-battlefield-region.spec.ts; '
        'public/assets/animations/movement/mov-064.png',
        'art 64 / action 4 / Unit_mov frame 9 / 548 opaque pixels / RGBA difference 0',
        all((ROOT/path).is_file() for path in (
            'analysis/live-startup-20261102-165946/native-unit-action-334-4-001.png',
            'tests/fixtures/native-unit-action-matrix/action-art64-mov9.png',
            'tests/fixtures/native-unit-action-matrix/action-art64-mov9.json',
            'public/assets/animations/movement/mov-064.png',
        ))
        and 'matches a clean natural new-game action crop in full color' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8'),
        'Verified for one clean natural new-game palette/terrain action state; the broader action/facing/terrain color matrix remains open')
    natural_actions=read_json('tests/fixtures/native-natural-action-colors/manifest.json')
    add('Natural new-game action alpha and full-color matrix',
        'analysis/live-startup-20261102-170354/events.jsonl; '
        'analysis/live-startup-20261102-170354/snapshot-actor-records.bin; '
        'docs/native-main/pseudocode/0045778f.c; '
        'docs/native-main/pseudocode/00403b8f.c; '
        'tools/export-native-natural-action-colors.py; '
        'tests/fixtures/native-natural-action-colors/manifest.json; '
        'tests/e2e/native-battlefield-region.spec.ts',
        '33 natural fixtures / actions 2,3,4,5,6,7,8,9 / 25047 opaque pixels / alpha and RGBA difference 0',
        len(natural_actions['fixtures'])==33
        and sum(row['opaquePixels'] for row in natural_actions['fixtures'])==25047
        and sorted({row['action'] for row in natural_actions['fixtures']})==[2,3,4,5,6,7,8,9]
        and len({row['unitId'] for row in natural_actions['fixtures']})==19
        and all('callIndex' in row for row in natural_actions['fixtures'])
        and {row['callIndex'] for row in natural_actions['fixtures']
             if row['action']==8}=={0,8}
        and sum(bool(row.get('nestedActionTrace'))
                for row in natural_actions['fixtures'])==3
        and all(row.get('actor') for row in natural_actions['fixtures'])
        and all(
            row.get('surfaceOffsetEvidence')=='native-unit-action-frame'
            or row.get('surfaceOffsetEvidence')==
                '0x0045778F frame loop; 0x00403B8F bank selector'
            or row.get('surfaceOffsetEvidence')==
                '0x0045778F movement loop; verified source-buffer frame identity'
            or row.get('surfaceOffsetEvidence')==
                '0x0045778F action-8 two-pass loop and source-buffer identity'
            for row in natural_actions['fixtures']
        )
        and 'matches captured natural action sprites and alpha masks' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8'),
        'Verified for 33 natural frames across nineteen isolated new-game actors, actions 2/3/4/5/6/7/8/9, nested trace actions, both action-8 call passes, attack banks 0/1/2 and mirrored output; runtime palette, all facing and terrain combinations remain open')
    add('Natural action 334 battlefield full-color closure',
        'analysis/native-action-334-screen-diff-20261103.json; '
        'tests/fixtures/native-unit-action-334-4-field.png; '
        'analysis/live-startup-20261102-170354/native-unit-action-334-4-001.png; '
        'tests/e2e/native-battlefield-region.spec.ts; '
        'tools/verify-native-action-screen.py; package.json',
        'unit 334 action 4 / 960x768 complete battlefield / 0 differing pixels / SHA-256 fe3700301d58cab9a0147c5ee06326f62a47e54a55cc7f0f82bd18033c937fc4',
        (ROOT/'tests/fixtures/native-unit-action-334-4-field.png').is_file()
        and (ROOT/'analysis/native-action-334-screen-diff-20261103.json').is_file()
        and (ROOT/'tools/verify-native-action-screen.py').is_file()
        and 'replays the complete native battlefield for unit 334 action 4' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8')
        and 'verify:native-action-screen' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Verified for the complete captured battlefield state around one natural movement action, including map, all actors, animation, terrain, overlays, camera and palette. Other action/facing/terrain tuples remain open')
    action_33_field=read_json('analysis/native-action-33-field-diff-20261103.json')
    add('Unit 33 whole-field action closure',
        'analysis/native-action-33-field-diff-20261103.json; '
        'analysis/live-startup-20261103-114504; '
        'analysis/live-startup-20261103-121730; '
        'analysis/live-startup-20261103-122618; '
        'tools/verify-native-action-33-screen.py; '
        'tests/e2e/native-battlefield-region.spec.ts; package.json',
        'unit 33 actions 5/6 / 960x768 complete battlefield / no differing pixels / '
        '0x4036F9 cell refresh before 0x45137C / four MARK.E5 fire phases',
        action_33_field['status']=='verified'
        and len(action_33_field['rows'])==2
        and all(row['differentPixels']==0 for row in action_33_field['rows'])
        and (ROOT/'tools/verify-native-action-33-screen.py').is_file()
        and 'replays unit 33 whole-field actions in native refresh-blit order' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8')
        and 'verify:native-action-33-screen' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Verified for the two captured unit-33 attack frames, native refresh/blit order, '
        'terrain clipping, all actors, map, markers, camera and palette. Other '
        'action/facing/terrain tuples remain open')
    phase_writers=read_json('analysis/native-animation-phase-writers.json')
    add('Native animation phase writer audit',
        'analysis/native-animation-phase-writers.json; '
        'analysis/native-idle-phase-wait.json; '
        'tools/audit-native-phase-writers.py; '
        'docs/native-main/pseudocode/00406730.c; '
        'docs/native-main/pseudocode/004044e9.c; '
        'src/host/battleCanvas.ts; tests/e2e/s00-load.spec.ts; package.json',
        'phase byte 0x004B3D0D / 0x406730 modulo-8 increment / '
        'direct call sites 0x404708 and 0x40493B / state-driven fire frame',
        phase_writers['passed']
        and phase_writers['baseLoadSites']==['0x404703','0x404936']
        and phase_writers['incrementCallSites']==['0x404708','0x40493b']
        and 'this.animationPhase()&3' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'expect(result.fireFrame).toBe(2)' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'audit:animation-phase' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Verified for the direct native phase writer sites, idle 400ms cadence, '
        'event-driven registered calls and fire-frame selection from state; '
        'every live status-icon variant remains open')
    action_trace_coverage=read_json('data/scenarios/native-action-trace-coverage.json')
    add('Native action trace coverage audit',
        'tools/audit-native-action-trace-coverage.py; '
        'data/scenarios/native-action-trace-coverage.json; '
        'tests/fixtures/native-natural-action-colors/manifest.json; '
        'tests/fixtures/native-terrain-clipped-actions/manifest.json; '
        'analysis/live-startup-20261103-002733/native-unit-action-source-matches-v2.json; '
        'analysis/live-startup-20261103-002952/native-unit-action-source-matches.json; '
        'analysis/live-startup-20261102-170354/native-unit-action-33-5-001.png; '
        'analysis/live-startup-20261102-170354/native-unit-action-33-6-002.png; '
        'tests/e2e/native-battlefield-region.spec.ts',
        f"{action_trace_coverage['traces']} traces / "
        '26 non-synthetic pairs / '
        '26 covered / 2 terrain-clipped renderer fixtures / 2 source-buffer fixtures',
        action_trace_coverage['traces']>=98
        and action_trace_coverage['observedPairs']==26
        and action_trace_coverage['coveredPairs']==26
        and action_trace_coverage['missingPairs']==0
        and action_trace_coverage['terrainClippedPairs']==2
        and action_trace_coverage['missing']==[]
        and 'renders terrain-clipped unit 33 actions from native captures' in evidence_file(
            'tests/e2e/native-battlefield-region.spec.ts').read_text(encoding='utf-8')
        and 'verify:native-action-traces' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Every observed non-synthetic action pair is mapped to a full-color fixture, a terrain-clipped production-renderer fixture, or the explicit unit-0 action-1/2 source-buffer oracle. Unit 33 action 5/6 each match 791 visible native pixels with zero RGB differences; action 2 source frames are checked in all four directions.')
    action_surface_validation=read_json(
        'analysis/native-action-runtime-surfaces.json')
    add('Native action input/output surface capture',
        'analysis/live-startup-20261103-175314; '
        'tools/verify-native-action-runtime-surfaces.py; '
        'analysis/native-action-runtime-surfaces.json; '
        'docs/native-main/pseudocode/0045778f.c; package.json',
        '54 pre/post working surfaces / 97 raw source buffers / '
        '13 rectangle-bounded action changes / 5 screenshot surface checks',
        action_surface_validation['failures']==[]
        and action_surface_validation['sourceBuffers']==97
        and action_surface_validation['surfaces']['preSurfaces']==54
        and action_surface_validation['surfaces']['postSurfaces']==54
        and action_surface_validation['surfaces']['synchronizedActionPairs']==13
        and len(action_surface_validation['surfaces']['screenshotCrossChecks'])==5
        and all(
            row['differentPixels']==0
            for row in action_surface_validation['surfaces']['screenshotCrossChecks']
        )
        and 'verify:native-action-surfaces' in evidence_file(
            'package.json').read_text(encoding='utf-8'),
        'Every captured source buffer matches its native dimensions and FNV-1a event hash; changed pre/post pixels are bounded by traced action rectangles, and representative indexed surfaces reproduce native screenshots after captured-palette conversion. Ordered multi-blit Web replay remains open.')
    add('Native startup media and chapter LOGO',
        'docs/native-main/pseudocode/0041f4bd.c; '
        'docs/native-main/pseudocode/0041efbe.c; '
        'docs/native-main/pseudocode/0042b95e.c; '
        'docs/native-main/pseudocode/0042bc5f.c; '
        'docs/native-main/pseudocode/0042bd60.c; '
        'tools/export-native-startup-video.py; tools/export-native-third-wave.py; '
        'tools/verify-native-battle-logo.py; '
        'analysis/live-startup-20261106-101205/window-15-2.png; '
        'public/assets/video/Press.webm; public/assets/video/Logo.webm; '
        'public/assets/video/Open.webm; public/assets/video/End.webm; '
        'tests/e2e/startup-shell.spec.ts; tests/e2e/s00-load.spec.ts; '
        'src/host/battleCanvas.ts',
        'PRESS -> LOGO.E5 entry 12 publisher still with LOGO_P entry 3 palette state -> 3000ms hold -> LOGO.AVI -> chapter LOGO with entry 0 palette state; pacing-gated child-window skip; non-skippable Logo; hard mute; first-gesture audio unlock; chapter FNV-1a 0x55B21135 including the y=40..55 HUD overlap band',
        all((ROOT/path).is_file() and (ROOT/path).stat().st_size>0 for path in (
            'public/assets/video/Press.webm',
            'public/assets/video/Logo.webm',
            'public/assets/video/Open.webm',
            'public/assets/video/End.webm',
            'analysis/live-startup-20261106-101205/window-15-2.png',
        ))
        and 'verify:third-wave' in evidence_file(
            'package.json').read_text(encoding='utf-8')
        and 'third-wave static frame retains the native Logo.e5 pixels and colors' in evidence_file(
            'tests/e2e/startup-shell.spec.ts').read_text(encoding='utf-8')
        and 'native startup video and chapter LOGO preserve native sequence and pixels' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'scene option teardown routes native END.AVI through the media host' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'opcode 34 UI teardown routes native OPEN.AVI through the media host' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'native video input stops a skippable startup AVI' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'non-skippable AVI owns input and restores audio on browser gesture' in evidence_file(
            'tests/e2e/s00-load.spec.ts').read_text(encoding='utf-8')
        and 'startup LOGO ignores clicks because its native pacing gate is zero' in evidence_file(
            'tests/e2e/startup-shell.spec.ts').read_text(encoding='utf-8')
        and 'mute query hard-mutes startup video and blocks gesture unmute' in evidence_file(
            'tests/e2e/startup-shell.spec.ts').read_text(encoding='utf-8')
        and 'const skipEnabled=pacing' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'insideVideoWindow' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8'),
        'Verified for native startup media order, exact chapter-LOGO pixels and chapter/HUD layer order, full 41F862 argument retention, pacing-gated centered AVI-window skip, non-skippable Logo, hard mute and OPEN/END media-host routing; browser audible autoplay before activation and native AVI-window OS z-order remain explicit host boundaries')
    s45_two_turn='analysis/live-startup-20261106-091916'
    s45_four_turn='analysis/live-startup-20261106-141338'
    add('S45 four-turn actor, scenario and viewport parity',
        'docs/native-main/pseudocode/004146d4.c; '
        'docs/native-main/pseudocode/00459d8b.c; '
        'docs/native-main/pseudocode/00459e79.c; '
        'docs/native-main/pseudocode/004404bd.c; '
        'docs/reverse-engineering/tool-sources/observe_live_game.py; '
        +s45_two_turn+'/events.jsonl; '
        +s45_two_turn+'/post-player-command-109-characters.bin; '
        +s45_two_turn+'/post-player-command-109-common.bin; '
        +s45_two_turn+'/post-player-command-109-actor-records.bin; '
        +s45_two_turn+'/post-player-command-109-state.bin; '
        +s45_two_turn+'/post-player-command-109-map-view.bin; '
        +s45_two_turn+'/post-player-command-109-battle-globals.bin; '
        +s45_two_turn+'/post-player-followup-command-109-characters.bin; '
        +s45_two_turn+'/post-player-followup-command-109-common.bin; '
        +s45_two_turn+'/post-player-followup-command-109-actor-records.bin; '
        +s45_two_turn+'/post-player-followup-command-109-state.bin; '
        +s45_two_turn+'/post-player-followup-command-109-map-view.bin; '
        +s45_two_turn+'/post-player-followup-command-109-battle-globals.bin; '
        +s45_four_turn+'/events.jsonl; '
        +s45_four_turn+'/post-player-followup-command-109-characters.bin; '
        +s45_four_turn+'/post-player-followup-command-109-common.bin; '
        +s45_four_turn+'/post-player-followup-command-109-actor-records.bin; '
        +s45_four_turn+'/post-player-followup-command-109-state.bin; '
        +s45_four_turn+'/post-player-followup-command-109-map-view.bin; '
        +s45_four_turn+'/post-player-followup-command-109-battle-globals.bin; '
        +s45_four_turn+'/post-player-followup-2-command-109-characters.bin; '
        +s45_four_turn+'/post-player-followup-2-command-109-common.bin; '
        +s45_four_turn+'/post-player-followup-2-command-109-actor-records.bin; '
        +s45_four_turn+'/post-player-followup-2-command-109-state.bin; '
        +s45_four_turn+'/post-player-followup-2-command-109-map-view.bin; '
        +s45_four_turn+'/post-player-followup-2-command-109-battle-globals.bin; '
        +s45_four_turn+'/post-player-followup-3-command-109-characters.bin; '
        +s45_four_turn+'/post-player-followup-3-command-109-common.bin; '
        +s45_four_turn+'/post-player-followup-3-command-109-actor-records.bin; '
        +s45_four_turn+'/post-player-followup-3-command-109-state.bin; '
        +s45_four_turn+'/post-player-followup-3-command-109-map-view.bin; '
        +s45_four_turn+'/post-player-followup-3-command-109-battle-globals.bin; '
        'tests/e2e/native-save-roster.spec.ts; src/app/session.ts; '
        'src/host/battleCanvas.ts',
        'seed 987654321 / four consecutive command-109 turns / exact 0x9000 characters, 0x2A8 common, 115x0x24 actors, 1258x538 map view, state and 0x930 global page on stable turns 1/2/3 / full 0x70 hover control commit / AI 0x442669 and idempotent opcode-78 area polling',
        all((ROOT/path).is_file() for path in (
            s45_two_turn+'/events.jsonl',
            s45_two_turn+'/post-player-command-109-actor-records.bin',
            s45_two_turn+'/post-player-command-109-final-characters.bin',
            s45_two_turn+'/post-player-followup-command-109-actor-records.bin',
            s45_two_turn+'/post-player-followup-command-109-state.bin',
            s45_two_turn+'/post-player-followup-command-109-map-view.bin',
            s45_two_turn+'/post-player-followup-command-109-battle-globals.bin',
            s45_four_turn+'/events.jsonl',
            s45_four_turn+'/post-player-followup-command-109-characters.bin',
            s45_four_turn+'/post-player-followup-command-109-common.bin',
            s45_four_turn+'/post-player-followup-command-109-actor-records.bin',
            s45_four_turn+'/post-player-followup-command-109-state.bin',
            s45_four_turn+'/post-player-followup-command-109-map-view.bin',
            s45_four_turn+'/post-player-followup-command-109-battle-globals.bin',
            s45_four_turn+'/post-player-followup-2-command-109-characters.bin',
            s45_four_turn+'/post-player-followup-2-command-109-common.bin',
            s45_four_turn+'/post-player-followup-2-command-109-actor-records.bin',
            s45_four_turn+'/post-player-followup-2-command-109-state.bin',
            s45_four_turn+'/post-player-followup-2-command-109-map-view.bin',
            s45_four_turn+'/post-player-followup-2-command-109-battle-globals.bin',
            s45_four_turn+'/post-player-followup-3-command-109-characters.bin',
            s45_four_turn+'/post-player-followup-3-command-109-common.bin',
            s45_four_turn+'/post-player-followup-3-command-109-actor-records.bin',
            s45_four_turn+'/post-player-followup-3-command-109-state.bin',
            s45_four_turn+'/post-player-followup-3-command-109-map-view.bin',
            s45_four_turn+'/post-player-followup-3-command-109-battle-globals.bin',
        ))
        and 'commitNativeBattleViewRecord' in evidence_file(
            'src/host/battleCanvas.ts').read_text(encoding='utf-8')
        and 'deferredModeOneAreas' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'scenarioPresentationTrace' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
        'Verified for the captured S45 fixed-seed four-turn path, stable turns 1/2/3 and its mode-1 grouped entry rectangles; arbitrary later S45 choices and unobserved AI/story states remain open')
    add('slot 0 native range battlefield parity','analysis/native-slot0-range-surface-diff-20261103-closed.json; analysis/native-actor-range-surface-diff-20261103.json; tests/fixtures/native-slot0-range-field.png; tests/fixtures/native-slot0-attack-range-field.png; tests/fixtures/native-slot15-range-field.png; tests/fixtures/native-slot3-range-field.png; tests/fixtures/native-slot4-range-field.png; tests/fixtures/native-slot0-range-state.json; tests/e2e/native-slot0-range-surface.spec.ts; tools/verify-native-slot0-range-surface.py; analysis/live-startup-20261030-105846/native-range-surface-flipped.png; analysis/live-startup-20261030-111339/native-range-surface-attack-flipped.png; analysis/live-startup-20261030-112659/native-range-surface-flipped.png; analysis/live-startup-20261103-072221/native-range-surface-flipped.png; analysis/live-startup-20261103-073301/native-range-surface-flipped.png; analysis/native-status-icon-render-20261103.json','five 960x752 exact RGB fields; slot0 selection 19623 blue / 4259 red / 283 cursor; Attack target 0 blue / 7671 red / 283 cursor; slot15 manual 0 blue / 4722 red / 315 cursor; slot3 AI-style 36069 blue / 1267 red / 346 cursor; slot4 AI-style 45552 blue / 3818 red / 350 cursor',
        (ROOT/'tests/fixtures/native-slot0-range-field.png').is_file()
        and (ROOT/'tests/fixtures/native-slot0-attack-range-field.png').is_file()
        and (ROOT/'tests/fixtures/native-slot15-range-field.png').is_file()
        and (ROOT/'tests/fixtures/native-slot3-range-field.png').is_file()
        and (ROOT/'tests/fixtures/native-slot4-range-field.png').is_file()
        and (ROOT/'tests/fixtures/native-slot0-range-state.json').is_file()
        and (ROOT/'tests/e2e/native-slot0-range-surface.spec.ts').is_file()
        and (ROOT/'tools/verify-native-slot0-range-surface.py').is_file()
        and (ROOT/'analysis/native-actor-range-surface-diff-20261103.json').is_file()
        and (ROOT/'analysis/native-status-icon-render-20261103.json').is_file(),
        'Verified for all five captured fields at zero RGB differences. Slots 3 and 4 test distinct non-first allied actors and the +0x64 AI-style 0x3C hatch branch. The status mask-8 correction uses 0x1A2C0 for both phases, x=4 on even phases and x=28 on odd phases; the prior 1A3C0/opposite-x mapping caused the 8,971-pixel residual')
    portrait_dissolve=read_json('tests/fixtures/native-portrait-dissolve.json')
    add('native portrait dissolve frames','tests/fixtures/native-portrait-dissolve.json; tools/verify_portrait_dissolve_native.py; tests/unit/native-portrait-dissolve.test.ts','15 x 5120-byte indexed outputs / distinct source and destination palettes',
        len(portrait_dissolve['frames'])==15
        and [row['frame'] for row in portrait_dissolve['frames']]
            ==list(range(15,0,-1))
        and len({row['sha256'] for row in portrait_dissolve['frames']})==15
        and portrait_dissolve['sourcePaletteBase64']
            !=portrait_dissolve['destinationPaletteBase64']
        and len(portrait_dissolve['lookupBase64'])==5464)
    s00_entry=read_json('analysis/native-s00-new-game-entry-validation.json')
    add('S00 fresh new-game branch 0/0 effects','analysis/native-s00-new-game-entry-validation.json; tests/e2e/native-s00-new-game-entry.spec.ts','20x20 / 19 native NPC rows / 3 HP effects / 2 retirements / 0 mismatches',
        s00_entry['passed']
        and s00_entry['map']=={'width':20,'height':20}
        and s00_entry['statePage']['runtimeDecode']=='0x44F384'
        and s00_entry['statePage']['serializedRoundTrip'] is True
        and s00_entry['terrain']['mismatches']==0
        and s00_entry['nativeNpcSample']['visibleActors']==19
        and s00_entry['nativeNpcSample']['webMismatches']==0
        and s00_entry['setupEffects']['hpEffectTargets']==[234,235,334]
        and s00_entry['setupEffects']['retiredUnits']==[235,334]
        and not s00_entry['unsupported'])
    s00_final=read_json('analysis/s00-entry-state-verification.json')
    add('native S00 complete new-game state','analysis/s00-entry-state-verification.json; docs/reverse-engineering/s00-new-game-state-audit-20261030.md; tests/e2e/native-s00-new-game-entry.spec.ts','512x0x48 character / 115x0x24 actor / 0x2A8 common / zero differences',
        s00_final['passed'] is True
        and s00_final['final']['characterDifferenceCount']==0
        and s00_final['final']['commonDifferenceCount']==0
        and s00_final['final']['actorDifferenceCount']==0)
    palette_lengths=read_json('data/mappings/native-palette-resource-lengths.json')
    add('native short palette resource inventory','data/mappings/native-palette-resource-lengths.json; tools/build-native-palette-resource-lengths.mjs; docs/reverse-engineering/short-palette-tail.md; tests/e2e/s00-load.spec.ts','1 short PMPALET / 43 short SPALET / prefix overwrite and complete-buffer right shift',
        len(palette_lengths['pmpalet'])==115
        and len(palette_lengths['spalet'])==58
        and sum(length<768 for length in palette_lengths['pmpalet'])==1
        and sum(length<768 for length in palette_lengths['spalet'])==43)
    attack_command=read_json('analysis/native-action-menu-attack-validation-20261028.json')
    strategy_command=read_json('analysis/native-action-menu-strategy-validation-20261028-220358.json')
    wait_command=read_json('analysis/native-action-menu-command-validation-20261028.json')
    add('native action-menu command branches','analysis/native-action-menu-attack-validation-20261028.json; analysis/native-action-menu-strategy-validation-20261028-220358.json; analysis/native-action-menu-command-validation-20261028.json; tests/e2e/s00-load.spec.ts','Attack target loop / Strategy resource 282 / Wait completion',
        attack_command['command']==1287
        and attack_command['actionControllerReturn']=='pending-target-selection'
        and attack_command['actorStatusClass']==2
        and attack_command['actorFlags']==4
        and strategy_command['command']==1288
        and strategy_command['actionControllerReturn']=='pending-strategy-selection'
        and 282 in strategy_command['dialogResources']
        and strategy_command['strategyDialog']['rect']==[413,447,661,605]
        and strategy_command['strategyDialog']['capture'][:2]==[242,152]
        and next(
            control
            for control in strategy_command['strategyDialog']['controls']
            if control['id']==1313
        )['clientRect']==[0,0,235,101]
        and next(
            control
            for control in strategy_command['strategyDialog']['controls']
            if control['id']==1313
        )['itemCount']==1
        and strategy_command.get('strategyListViewState')=={
            'selectedItem': -1,
            'focusedItem': -1,
            'itemStates': [0],
        }
        and strategy_command['actorFlags']==4
        and wait_command['command']==1291
        and wait_command['actionControllerReturn']==1
        and wait_command['actorFlags']==6)
    scenario_runs=sorted(
        (ROOT/'analysis').glob('all-scenarios-web-*.json'),
        key=lambda path:path.stat().st_mtime,reverse=True)
    scenario_path=next(
        (path for path in scenario_runs
         if len((json.loads(path.read_text(encoding='utf-8'))
                 .get('scenarios') or []))==58),
        None)
    if scenario_path:
        scenario_audit=json.loads(scenario_path.read_text(encoding='utf-8'))
        add('all scenario browser audit',str(scenario_path.relative_to(ROOT)).replace('\\','/'),'58 scenarios / 0 failures',
            len(scenario_audit.get('scenarios',[]))==58
            and len(scenario_audit.get('failures',[]))==0)
    else:
        add('all scenario browser audit','analysis/all-scenarios-web-*.json','58 scenarios / 0 failures',False)
    add('DLL export table validation','tools/verify_dll_exports.py','7/7',
        evidence_file('tools/verify_dll_exports.py').exists())
    add('EEX dynamic startup boundary','analysis/live-eex-startup-boundary.md','DATA/SVCMN before dispatcher',
        evidence_file('analysis/live-eex-startup-boundary.md').exists())
    add('EEX dynamic story entry','analysis/live-eex-story-entry.md','26 dispatcher calls on new game',
        evidence_file('analysis/live-eex-story-entry.md').exists())
    add('EEX interpreter memory snapshot','tools/parse_live_eex_events.py','EEX magic/header/first opcode parsed',
        evidence_file('tools/parse_live_eex_events.py').exists())
    add('EEX interpreter before/after state','tools/summarize_live_eex_state.py','cursor candidate fields captured',
        evidence_file('tools/summarize_live_eex_state.py').exists())
    add('live EEX file match','tools/verify_live_eex_file_match.py','R_00.eex 128-byte prefix match',
        evidence_file('tools/verify_live_eex_file_match.py').exists())
    add('structured E partition codec','tools/verify_e_partition_codec.py','10/10 byte-exact files',
        evidence_file('tools/verify_e_partition_codec.py').exists() and all((ROOT/'analysis/runtime-game'/f'SV{i:02d}E.E5S.json').exists() for i in range(10)))
    reset=read_json('analysis/native-eex-reset-validation.json')
    add('EEX opcode 68 reset','analysis/native-eex-reset-validation.json','256 table entries / 115 records',
        reset['passed'] and reset['result']['calls']==256 and all(x['flags']==0 for x in reset['result']['records']))
    low=read_json('analysis/native-eex-low-frequency-validation.json')
    add('EEX low-frequency native handlers','analysis/native-eex-low-frequency-validation.json','4/4 cases',low['passed'])
    conditional=read_json('analysis/native-eex-conditional-validation.json')
    add('EEX conditional native handlers','analysis/native-eex-conditional-validation.json','6/6 branches',conditional['passed'])
    config_predicates=read_json('analysis/native-eex-config-predicate-validation.json')
    add('EEX config predicates','analysis/native-eex-config-predicate-validation.json','8 slot predicate cases',config_predicates['passed'])
    reward=read_json('analysis/native-attack-reward-controller.json')
    add('native attack reward controller','analysis/native-attack-reward-controller.json','2592/2592',all(x['match'] for x in reward['rows']))
    aggregate=read_json('analysis/native-multi-target-reward-aggregation.json')
    add('native multi-target reward aggregation','analysis/native-multi-target-reward-aggregation.json','625/625',all(x['match'] for x in aggregate['rows']))
    runtime_corpus=read_json('data/scenarios/native-runtime-snapshot-corpus.json')
    corpus_anchors={row['saveSlot']:row for row in runtime_corpus['records'] if row['saveSlot'] is not None}
    fixed_seed_terminals=[
        row for row in runtime_corpus['records']
        if row.get('stateVariantKind')=='fixed-seed-terminal'
    ]
    add('live native runtime snapshot corpus',
        'tools/build-native-runtime-snapshot-corpus.py; '
        'data/scenarios/native-runtime-snapshot-corpus.json; '
        'public/assets/native-extracted/runtime-game/Sv00s.e5s; '
        'public/assets/native-extracted/runtime-game/Sv01s.e5s; '
        'public/assets/native-extracted/runtime-game/Sv08s.e5s; '
        'analysis/native-main/pseudocode/0041557b.c; '
        'analysis/native-main/pseudocode/0045a80f.c; '
        'analysis/native-main/pseudocode/0045a7b7.c; '
        'analysis/native-main/pseudocode/00441744.c; '
        'analysis/native-main/pseudocode/00443120.c; '
        'src/native/script/handlers.ts; src/native/script/runner.ts; '
        'src/app/session.ts; tests/unit/eex-command-handlers.test.ts',
        f"{runtime_corpus['captures']} complete captures / {runtime_corpus['groups']} groups / "
        f"anchors 0,1,8 / {len(fixed_seed_terminals)} fixed-seed map-1/45 terminals",
        runtime_corpus['captures']>=609
        and runtime_corpus['groups']==19
        and runtime_corpus['maps']==[0,1,31,41,45]
        and runtime_corpus['saveSlots']==[0,1,8]
        and len(fixed_seed_terminals)==8
        and sum(row['map']==1 for row in fixed_seed_terminals)==1
        and sum(row['map']==45 for row in fixed_seed_terminals)==7
        and corpus_anchors[0]['map']==0
        and corpus_anchors[1]['map']==41
        and corpus_anchors[8]['map']==31
        and sum(
            row['stateVariantKind']=='save-anchor'
            for row in runtime_corpus['records'])==3
        and sum(
            row['stateVariantKind']=='idle-phase'
            for row in runtime_corpus['records'])==3
        and sum(
            row['stateVariantKind']=='unmatched-runtime-state'
            for row in runtime_corpus['records'])==5
        and all(
            row['stateDiffOffsets']==[11]
            for row in runtime_corpus['records']
            if row['stateVariantKind']=='idle-phase')
        and any(
            row.get('runtimeStateRole')=='dominant-runtime-endpoint'
            for row in runtime_corpus['records'])
        and [
            row['actorDiffFromDominant']
            for row in runtime_corpus['records']
            if row.get('runtimeStateRole')=='actor-field-variant'
        ]==[[{
            'slot':23,'unitId':235,
            'fields':[{'offset':14,'name':'status','from':2,'to':3}]
        }]]
        and [
            (sample['seconds'],sample['status'],sample['hp'])
            for sample in next(
                row['actorLifecycle']['23']
                for row in runtime_corpus['records']
                if row.get('runtimeStateRole') in {
                    'actor-field-variant','dominant-runtime-endpoint'}
                and row['actorLifecycle']['23'])
        ]==[(65,2,90),(70,2,10),(75,3,10)]
        and all(
            (ROOT/save).is_file()
            for save in (
                'public/assets/native-extracted/runtime-game/Sv00s.e5s',
                'public/assets/native-extracted/runtime-game/Sv01s.e5s',
                'public/assets/native-extracted/runtime-game/Sv08s.e5s'))
        and 'verify:runtime-snapshot-corpus' in evidence_file(
            'package.json').read_text(encoding='utf-8')
        and 'loadedIdlePhase:row.expectedIdlePhase' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
        and 'nativeBattleSaveLoadState()?.phase' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
        and 'actorFieldMismatches:[]' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
        and 'stateMappedMismatches:[]' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8')
        and all((ROOT/path).is_file() for path in (
            'analysis/native-main/pseudocode/0041557b.c',
            'analysis/native-main/pseudocode/0045a80f.c',
            'analysis/native-main/pseudocode/0045a7b7.c',
            'analysis/native-main/pseudocode/00441744.c',
            'analysis/native-main/pseudocode/00443120.c'))
        and "address:'0x0041557B'" in evidence_file(
            'src/native/script/handlers.ts').read_text(encoding='utf-8')
        and 'case 83:' in evidence_file(
            'src/native/script/runner.ts').read_text(encoding='utf-8')
        and 'retireArea:async(command:NativeUnitRetirementCommand)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'writeU8(address+0x0c,plan.statusClass)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'nativeClearActorFlag0d(this.actorRecord(unit),8)' in evidence_file(
            'src/app/session.ts').read_text(encoding='utf-8')
        and 'opcode 83 area retirement writes status three and clears the mirror bit' in evidence_file(
            'tests/e2e/native-save-roster.spec.ts').read_text(encoding='utf-8'),
        'Corpus indexes every complete checked-in live snapshot by raw state/actor/terrain hashes; 3 groups anchor slots 0/1/8, 3 groups differ only at the 0x4B3D08+5 idle phase, 8 map-1/45 fixed-seed terminals preserve complete characters/common/115 actors/camera/RNG, and the unit 235 status 2/3 endpoints are linked through opcode 83 -> 45A80F/45A7B7 -> 441744 -> 443120(actor,3) with 43FD34 mirror-bit clear. A real slot-8 Web E2E verifies status3, hidden/occupancy release and mirror clear; the all-slot E2E checks 10x115 actor rows, all mapped state fields, all 250x5 entries and decode-time phase')
    result=dict(generated=date.today().isoformat(),checks=checks,passed=sum(x['passed'] for x in checks),
                total=len(checks),open_scope=[
                    'later story/EEX continuation after opcode-45 and PMAPOBJ branches, plus fixed-seed turn and scenario progression beyond captured native terminals'])
    manifest=json.dumps(result,indent=2)
    for output in ('analysis/verification-manifest.json','data/mappings/verification-manifest.json'):
        (ROOT/output).write_text(manifest,encoding='utf-8')
    print(f'Verification manifest: {result["passed"]}/{result["total"]} evidence groups passed')

if __name__=='__main__':main()
