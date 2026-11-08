import {defineNativeFunction} from '../registry';
import {
  nativeMessageBoxDispatch484ad0,
  nativeStringCopy484b60,
  type NativeMessageBoxState
} from './crtSupportLeaves';

const encoder=new TextEncoder();

const NATIVE_RUNTIME_MESSAGES:readonly {
  id:number;
  message:Uint8Array;
}[]=[
  {id:0x02,message:encoder.encode('R6002\r\n- floating point not loaded\r\n')},
  {id:0x08,message:encoder.encode('R6008\r\n- not enough space for arguments\r\n')},
  {id:0x09,message:encoder.encode('R6009\r\n- not enough space for environment\r\n')},
  {id:0x0a,message:encoder.encode('\r\nabnormal program termination\r\n')},
  {id:0x10,message:encoder.encode(
    'R6016\r\n- not enough space for thread data\r\n'
  )},
  {id:0x11,message:encoder.encode(
    'R6017\r\n- unexpected multithread lock error\r\n'
  )},
  {id:0x12,message:encoder.encode(
    'R6018\r\n- unexpected heap error\r\n'
  )},
  {id:0x13,message:encoder.encode(
    'R6019\r\n- unable to open console device\r\n'
  )},
  {id:0x18,message:encoder.encode(
    'R6024\r\n- not enough space for _onexit/atexit table\r\n'
  )},
  {id:0x19,message:encoder.encode(
    'R6025\r\n- pure virtual function call\r\n'
  )},
  {id:0x1a,message:encoder.encode(
    'R6026\r\n- not enough space for stdio initialization\r\n'
  )},
  {id:0x1b,message:encoder.encode(
    'R6027\r\n- not enough space for lowio initialization\r\n'
  )},
  {id:0x1c,message:encoder.encode(
    'R6028\r\n- unable to initialize heap\r\n'
  )},
  {id:0x78,message:encoder.encode('DOMAIN error\r\n')},
  {id:0x79,message:encoder.encode('SING error\r\n')},
  {id:0x7a,message:encoder.encode('TLOSS error\r\n')},
  {id:0xfc,message:encoder.encode('\r\n')},
  {id:0xff,message:encoder.encode('runtime error ')}
];

const RUNTIME_PREFIX=encoder.encode('Runtime Error!\n\nProgram: ');
const PROGRAM_UNKNOWN=encoder.encode('<program name unknown>');
const RUNTIME_SUFFIX=encoder.encode('\n\n');
const RUNTIME_TITLE=encoder.encode(
  'Microsoft Visual C++ Runtime Library'
);
const ELLIPSIS=encoder.encode('...');

export interface NativeRuntimeErrorState {
  /** DAT_004BCCA0: forced console mode 1, automatic mode 0, dialog otherwise. */
  consoleMode:number;
  /** DAT_0048F324, used only while consoleMode is zero. */
  tableConsoleMode:number;
  /** DAT_004BD780; slot two at +0x10 is consulted for stderr. */
  handlePages:Uint8Array[];
  dialog:NativeMessageBoxState;
}

export interface NativeRuntimeErrorHost {
  getStdHandle(descriptor:number):number;
  writeFile(
    handle:number,data:Uint8Array,count:number,written:{value:number}
  ):number;
  getModuleFileNameA(destination:Uint8Array,size:number):number;
  loadLibrary(name:string):unknown;
  getProcAddress(module:unknown,name:string):unknown;
}

function appendBytes(target:number[],source:ArrayLike<number>):void{
  for(let index=0;index<source.length;index++)target.push(source[index]!);
}

/**
 * Original 0x483C40 CRT runtime-error dispatcher.
 *
 * The captured eighteen-entry table is scanned through its end marker. In
 * console mode the selected message is written verbatim. Otherwise, except for
 * message 0xFC, the program path is captured, the native long-path overwrite is
 * applied, and the composed runtime-error text is sent through 0x484AD0.
 */
export const nativeReportRuntimeError483c40=defineNativeFunction(
  {
    address:'0x00483C40',
    name:'FUN_00483c40',
    evidence:
      'docs/native-main/pseudocode/00483c40.c; original disassembly ' +
      'Ekd5.exe:0x00483c40; message table 0x0048F4D8..0x0048F568'
  },
  (
    code:number,
    state:NativeRuntimeErrorState,
    host:NativeRuntimeErrorHost
  ):void=>{
    const entry=NATIVE_RUNTIME_MESSAGES.find(
      candidate=>candidate.id===(code|0)
    );
    if(!entry)return;

    if(
      state.consoleMode===1
      ||(state.consoleMode===0&&state.tableConsoleMode===1)
    ){
      const firstPage=state.handlePages[0];
      const handle=firstPage&&firstPage.length>=0x14
        ?new DataView(
          firstPage.buffer,firstPage.byteOffset,firstPage.byteLength
        ).getUint32(0x10,true)
        :0xffffffff;
      const outputHandle=handle===0xffffffff
        ?host.getStdHandle(-12)>>>0
        :handle;
      const written={value:0};
      host.writeFile(
        outputHandle,entry.message,entry.message.length,written
      );
      return;
    }

    if(code===0xfc)return;

    const programName=new Uint8Array(0x104);
    if(host.getModuleFileNameA(programName,0x104)===0){
      programName.set(PROGRAM_UNKNOWN,0);
    }
    const programEnd=programName.indexOf(0);
    if(programEnd<0){
      throw new RangeError('Native module filename is not NUL-terminated');
    }
    const programLength=programEnd;
    if(programLength>0x3c){
      nativeStringCopy484b60(
        programName.subarray(programLength-0x3b),ELLIPSIS,3
      );
    }
    const finalEnd=programName.indexOf(0);
    if(finalEnd<0){
      throw new RangeError('Native program name is not NUL-terminated');
    }

    const output:number[]=[];
    appendBytes(output,RUNTIME_PREFIX);
    appendBytes(output,programName.subarray(0,finalEnd));
    appendBytes(output,RUNTIME_SUFFIX);
    appendBytes(output,entry.message);
    output.push(0);
    nativeMessageBoxDispatch484ad0(
      Uint8Array.from(output),RUNTIME_TITLE,0x12010,state.dialog,host
    );
  }
);
