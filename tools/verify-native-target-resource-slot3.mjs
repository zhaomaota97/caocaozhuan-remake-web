import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';

const ROOT=resolve(import.meta.dirname,'..');
const result=spawnSync(process.execPath,[
  resolve(ROOT,'tools/verify-native-target-resource-panel.mjs'),
  'analysis/live-startup-20261106-080426',
  'http://127.0.0.1:5175',
  'analysis/target-resource-panel-slot3-validation.json'
],{
  cwd:ROOT,stdio:'inherit',env:{
    ...process.env,
    NATIVE_TARGET_SLOT:'3',
    NATIVE_TARGET_HP:'163',
    NATIVE_TARGET_MP:'90',
    NATIVE_TARGET_STATUS:'25',
    NATIVE_TARGET_FRAME_CELL_Y:'1',
    NATIVE_TARGET_CLIENT_Y:'104',
    NATIVE_TARGET_CAMERA_X:'0',
    NATIVE_TARGET_CAMERA_Y:'144',
    NATIVE_TARGET_FRAME_INDEX:'5',
    NATIVE_TARGET_COMPARE_INDEX:'0',
    NATIVE_TARGET_DARK_DIR:'analysis/live-startup-20261106-080426'
  }
});
if(result.error)throw result.error;
process.exit(result.status??1);
