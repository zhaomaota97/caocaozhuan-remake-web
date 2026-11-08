import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const templatesPath=path.join(root,'data/mappings/native-ui-templates.json');
const bindingsPath=path.join(
  root,'data/mappings/native-ui-resource-bindings.json'
);
const cursorsPath=path.join(
  root,'data/mappings/native-cursor-manifest.json'
);
const buttonThemePath=path.join(
  root,'data/mappings/native-button-theme.json'
);
const appMenuPath=path.join(
  root,'data/mappings/native-appmenu.json'
);
const dialogThemePath=path.join(
  root,'data/mappings/native-dialog-theme.json'
);
const dialogCaptureManifestPath=path.join(
  root,'docs/reverse-engineering/native-dialog-references/manifest.json'
);
const openingChildrenPath=path.join(
  root,'data/mappings/native-opening-children.json'
);
const liveWindowOverridesPath=path.join(
  root,'data/mappings/native-live-window-overrides.json'
);
const outputPath=path.join(root,'data/mappings/native-ui-parity.json');

const templates=JSON.parse(fs.readFileSync(templatesPath,'utf8'));
const bindings=JSON.parse(fs.readFileSync(bindingsPath,'utf8'));
const cursors=JSON.parse(fs.readFileSync(cursorsPath,'utf8'));
const buttonTheme=JSON.parse(fs.readFileSync(buttonThemePath,'utf8'));
const appMenu=JSON.parse(fs.readFileSync(appMenuPath,'utf8'));
const dialogTheme=JSON.parse(fs.readFileSync(dialogThemePath,'utf8'));
const dialogCaptures=fs.existsSync(dialogCaptureManifestPath)
  ?JSON.parse(fs.readFileSync(dialogCaptureManifestPath,'utf8'))
  :{captures:[]};
const openingChildren=JSON.parse(fs.readFileSync(openingChildrenPath,'utf8'));
const liveWindowOverrides=JSON.parse(
  fs.readFileSync(liveWindowOverridesPath,'utf8')
);

function walk(directory){
  return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const target=path.join(directory,entry.name);
    return entry.isDirectory()?walk(target):[target];
  });
}

const sourceFiles=[
  ...walk(path.join(root,'src')).filter(file=>/\.(ts|css)$/.test(file)),
  path.join(root,'src/styles.css')
];
const source=sourceFiles.map(file=>fs.readFileSync(file,'utf8')).join('\n');
const styleNames=new Map([
  [128,'BUTTON'],
  [129,'EDIT'],
  [130,'STATIC'],
  [131,'SCROLLBAR'],
  [132,'COMBOBOX'],
  [133,'COMBOBOX'],
  [135,'SYSBUTTON'],
  [136,'SYSEDIT'],
  [137,'SYSSTATIC'],
  [139,'SYSLISTBOX'],
  [140,'SYSSCROLLBAR'],
  [141,'SYSCOMBOBOX'],
  [142,'SYSBUTTON']
]);
const trackedControlStyleBits={
  visible:0x10000000,
  disabled:0x08000000,
  group:0x00020000,
  tabStop:0x00010000,
  border:0x00800000,
  vertical:0x00001000,
  readonly:0x00000800,
  autoHScroll:0x00000040,
  autoVScroll:0x00000080,
  hScroll:0x00100000,
  vScroll:0x00200000
};

function resourceKey(dialog){
  return dialog.resourceId??dialog.resourceName;
}

function controlClass(control){
  const value=control.windowClass;
  if(typeof value==='string')return {name:value,ordinal:null};
  if(value&&typeof value==='object'&&Number.isInteger(value.ordinal)){
    return {
      name:styleNames.get(value.ordinal)??`ordinal-${value.ordinal}`,
      ordinal:value.ordinal
    };
  }
  return {name:'unknown',ordinal:null};
}

function styleBits(style){
  return Object.fromEntries(
    Object.entries(trackedControlStyleBits).map(([name,bit])=>[
      name,(style&bit)!==0
    ])
  );
}

const errors=[];
const dialogBindings=bindings.dialogs??{};
const templateByKey=new Map(templates.dialogs.map(row=>[String(resourceKey(row)),row]));
const captureByKey=new Map(dialogCaptures.captures.map(row=>[
  String(row.resourceId??row.resourceName),row
]));
// Resource 166's older synthetic modal capture uses the incorrect 295x350
// DPI mapping. The live game creates a 279x311 client inside a 285x340 outer
// window; retain the current live client capture and label its geometry kind.
const liveCaptureOverrides=new Map([[
  '166',{
    capture:'docs/reverse-engineering/native-dialog-references/166-live-client.png',
    width:279,height:311,kind:'client'
  }
]]);
const bindingKeys=new Set(Object.keys(dialogBindings));
const templateKeys=new Set(templateByKey.keys());
for(const key of templateKeys){
  if(!bindingKeys.has(key))errors.push(`Dialog ${key} has no parity binding`);
}
for(const key of bindingKeys){
  if(!templateKeys.has(key))errors.push(`Dialog binding ${key} has no template`);
}
for(const key of templateKeys){
  if(!captureByKey.has(key))errors.push(`Dialog ${key} has no native capture`);
}

const dialogs=[];
let controlCount=0;
let unmeasuredControlCount=0;
for(const key of [...templateKeys].sort((left,right)=>{
  const a=Number(left),b=Number(right);
  if(Number.isFinite(a)&&Number.isFinite(b))return a-b;
  return left.localeCompare(right);
})){
  const template=templateByKey.get(key);
  const binding=dialogBindings[key];
  if(!binding)continue;
  const capture=liveCaptureOverrides.get(key)??captureByKey.get(key);
  const liveOverride=liveWindowOverrides.dialogs?.[key];
  if(capture){
    const capturePath=path.join(root,capture.capture??'');
    if(!capture.capture||!fs.existsSync(capturePath)){
      errors.push(`Dialog ${key} native capture file is missing`);
    }
    const expected=liveOverride?.window??template.nativeWindowPixels??[];
    if(!liveOverride&&(
      capture.width!==expected[0]
      ||capture.height!==expected[1]
    ))errors.push(
      `Dialog ${key} native capture ${capture.width}x${capture.height} `
      +`does not match ${expected[0]}x${expected[1]}`
    );
  }
  const controls=(template.controls??[]).map(control=>{
    const cls=controlClass(control);
    if(!control.nativeRectPixels)unmeasuredControlCount++;
    const rect=control.nativeRectPixels;
    if(rect&&rect.some(value=>!Number.isFinite(value)||value<0)){
      errors.push(`Dialog ${key} control ${control.id} has invalid geometry`);
    }
    return {
      id:control.id,
      className:cls.name,
      classOrdinal:cls.ordinal,
      style:control.style>>>0,
      styleHex:`0x${(control.style>>>0).toString(16)}`,
      exStyle:control.exStyle>>>0,
      exStyleHex:`0x${(control.exStyle>>>0).toString(16)}`,
      styleBits:styleBits(control.style>>>0),
      rectDlu:control.rectDlu,
      rectPixels:control.nativeRectPixels??null,
      text:typeof control.text==='string'?control.text:control.text,
      nativeItemHeightPixels:control.nativeItemHeightPixels??null,
      nativeTabDisplayRect:control.nativeTabDisplayRect??null,
      nativeTabSelectionRects:control.nativeTabSelectionRects??null
    };
  });
  controlCount+=controls.length;
  for(const renderer of binding.browserRenderers??[]){
    if(!source.includes(renderer)){
      errors.push(`Dialog ${key} renderer token ${renderer} is absent`);
    }
  }
  if(
    !['ported','partial','open','unreferenced'].includes(binding.status)
  )errors.push(`Dialog ${key} has invalid status ${binding.status}`);
  if(binding.status!=='ported'&&!(binding.open?.length>0)){
    errors.push(`Dialog ${key} is ${binding.status} without explicit gaps`);
  }
  dialogs.push({
    key,
    resourceId:template.resourceId??null,
    resourceName:template.resourceName??null,
    role:binding.role,
    status:binding.status,
    nativeEntrypoints:binding.nativeEntrypoints??[],
    browserRenderers:binding.browserRenderers??[],
    lifecycle:binding.lifecycle,
    evidence:binding.evidence??[],
    open:binding.open??[],
    resourceBytes:template.resourceBytes??null,
    title:template.title??'',
    style:template.style>>>0,
    styleHex:`0x${(template.style>>>0).toString(16)}`,
    exStyle:template.exStyle>>>0,
    exStyleHex:`0x${(template.exStyle>>>0).toString(16)}`,
    rectDlu:template.rectDlu,
    nativeClientPixels:template.nativeClientPixels,
    nativeWindowPixels:template.nativeWindowPixels,
    nativeClientOriginPixels:template.nativeClientOriginPixels,
    nativeLiveWindowOverride:liveOverride??null,
    dialogBasePixels:template.dialogBasePixels,
    font:template.font,
    nativeCapture:capture?{
      path:capture.capture,
      width:capture.width,
      height:capture.height,
      kind:capture.kind??'window'
    }:null,
    controls
  });
}

const templateMenus=new Map(
  (templates.menus??[]).map(menu=>[menu.resourceName,menu])
);
const menuBindings=bindings.menus??{};
for(const key of templateMenus.keys()){
  if(!(key in menuBindings))errors.push(`Menu ${key} has no parity binding`);
}
const menus=[];
for(const [key,binding] of Object.entries(menuBindings)){
  const menu=templateMenus.get(key);
  if(!menu){
    errors.push(`Menu binding ${key} has no resource`);
    continue;
  }
  for(const renderer of binding.browserRenderers??[]){
    if(!source.includes(renderer)){
      errors.push(`Menu ${key} renderer token ${renderer} is absent`);
    }
  }
  if(binding.status!=='ported'&&!(binding.open?.length>0)){
    errors.push(`Menu ${key} is ${binding.status} without explicit gaps`);
  }
  menus.push({
    key,
    role:binding.role,
    status:binding.status,
    nativeEntrypoints:binding.nativeEntrypoints??[],
    browserRenderers:binding.browserRenderers??[],
    lifecycle:binding.lifecycle,
    evidence:binding.evidence??[],
    open:binding.open??[],
    resourceBytes:menu.resourceBytes,
    parsedBytes:menu.parsedBytes,
    items:menu.items,
    measured:key==='APPMENU'?{
      barRect:appMenu.barRect,
      roots:appMenu.roots,
      popups:appMenu.popups
    }:undefined
  });
}

if(
  appMenu.roots.length!==3
  ||appMenu.popups.reduce((sum,popup)=>sum+popup.items.length,0)!==15
){
  errors.push(
    `APPMENU measurement has ${appMenu.roots.length} roots and `
    +`${appMenu.popups.reduce((sum,popup)=>sum+popup.items.length,0)} items`
  );
}

const statusCounts={};
for(const row of [...dialogs,...menus]){
  statusCounts[row.status]=(statusCounts[row.status]??0)+1;
}
const gaps=[...dialogs,...menus]
  .filter(row=>row.status!=='ported')
  .flatMap(row=>row.open.map(gap=>({
    resource:row.key,status:row.status,gap
  })));
const cursorModes=cursors.modes.map(mode=>({
  mode:mode.mode,
  resourceHex:mode.resourceHex,
  source:mode.source,
  asset:mode.asset??null,
  systemCursor:mode.systemCursor??null
}));
if(cursorModes.length!==0x18)errors.push(
  `Cursor manifest has ${cursorModes.length} modes, expected 24`
);
if(openingChildren.children.length!==4)errors.push(
  `Opening child manifest has ${openingChildren.children.length} assets`
);
for(const child of openingChildren.children??[]){
  const assetPath=path.join(
    root,'public',(child.asset??'').replace(/^\//,'')
  );
  if(!fs.existsSync(assetPath))errors.push(
    `Opening child ${child.resourceHex} asset is missing`
  );
}

const report={
  schemaVersion:1,
  generatedFrom:{
    executable:cursors.source,
    executableSha256:cursors.sourceSha256,
    templates:path.relative(root,templatesPath).replaceAll('\\','/'),
    templatesSha256:crypto.createHash('sha256')
      .update(fs.readFileSync(templatesPath)).digest('hex')
  },
  summary:{
    dialogs:dialogs.length,
    nativeDialogCaptures:dialogs.filter(row=>row.nativeCapture).length,
    dialogControls:controlCount,
    unmeasuredControls:unmeasuredControlCount,
    menus:menus.length,
    cursorModes:cursorModes.length,
    floatingChildWindows:openingChildren.children.length,
    buttonThemeStates:buttonTheme.states.length,
    statusCounts,
    unexplainedGaps:gaps.length
  },
  cursors:cursorModes,
  floatingChildren:openingChildren,
  dialogTheme,
  buttonTheme:{
    themeClass:buttonTheme.themeClass,
    part:buttonTheme.part,
    nineSlice:buttonTheme.nineSlice,
    states:buttonTheme.states,
    controlGroups:buttonTheme.controlGroups
  },
  dialogs,
  menus,
  gaps,
  errors
};
fs.writeFileSync(outputPath,`${JSON.stringify(report,null,2)}\n`);

console.log(
  `Native UI parity: ${dialogs.length} dialogs, ${controlCount} controls, `
  +`${menus.length} menus, ${cursorModes.length} cursor modes, ${gaps.length} open gaps`
);
if(errors.length){
  for(const error of errors)console.error(`ERROR ${error}`);
  process.exitCode=1;
}
