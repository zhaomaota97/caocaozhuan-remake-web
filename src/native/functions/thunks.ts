import {defineNativeFunction} from '../registry';
import {
  nativeRegisterProcessCallback,type NativeCallbackHost
} from './processCallbackRegistry';

export interface NativeThunkHost {
  call(address:string,...args:number[]):number;
}

export type NativeThunkDispatchHost=NativeThunkHost&NativeCallbackHost;

function evidence(address:string):string{
  return `docs/native-main/pseudocode/${address.slice(2)}.c`;
}

function defineThunk(
  address:string,
  name:string,
  target:string,
  ...args:number[]
){
  return defineNativeFunction(
    {address,name,evidence:evidence(address)},
    (host:NativeThunkHost):number=>host.call(target,...args)
  );
}

function defineCallbackThunk(
  address:string,
  name:string,
  callback:string
){
  return defineNativeFunction(
    {address,name,evidence:evidence(address)},
    (host:NativeCallbackHost):number=>
      nativeRegisterProcessCallback(Number(`0x${callback}`),host)
  );
}

export const nativeThunk403188=defineCallbackThunk(
  '0x00403188','FUN_00403188','40319a'
);
export const nativeThunk4031c7=defineCallbackThunk(
  '0x004031C7','FUN_004031c7','4031d9'
);
export const nativeThunk41ef5e=defineCallbackThunk(
  '0x0041EF5E','FUN_0041ef5e','41ef70'
);
export const nativeThunk41ef9d=defineCallbackThunk(
  '0x0041EF9D','FUN_0041ef9d','41efaf'
);
export const nativeThunk425b8e=defineCallbackThunk(
  '0x00425B8E','FUN_00425b8e','425ba0'
);
export const nativeThunk42b08e=defineCallbackThunk(
  '0x0042B08E','FUN_0042b08e','42b0a0'
);
export const nativeThunk42b0de=defineCallbackThunk(
  '0x0042B0DE','FUN_0042b0de','42b0f0'
);
export const nativeThunk42b137=defineCallbackThunk(
  '0x0042B137','FUN_0042b137','42b149'
);
export const nativeThunk42b18d=defineCallbackThunk(
  '0x0042B18D','FUN_0042b18d','42b19f'
);
export const nativeThunk42b1e3=defineCallbackThunk(
  '0x0042B1E3','FUN_0042b1e3','42b1f5'
);
export const nativeThunk42b239=defineCallbackThunk(
  '0x0042B239','FUN_0042b239','42b24b'
);
export const nativeThunk42b28f=defineCallbackThunk(
  '0x0042B28F','FUN_0042b28f','42b2a1'
);
export const nativeThunk42b2d7=defineCallbackThunk(
  '0x0042B2D7','FUN_0042b2d7','42b2e9'
);
export const nativeThunk42b410=defineCallbackThunk(
  '0x0042B410','FUN_0042b410','42b422'
);
export const nativeThunk42b44f=defineCallbackThunk(
  '0x0042B44F','FUN_0042b44f','42b461'
);
export const nativeThunk42b48e=defineCallbackThunk(
  '0x0042B48E','FUN_0042b48e','42b4a0'
);
export {
  nativeQueryBattleHoverCell453ee3 as nativeThunk453ee3,
  nativeQueryBattleHoverCell454003 as nativeThunk454003
} from './battleHoverCell';
export {nativeDrawListRow4646af as nativeThunk4646af} from './listRowDrawer';
export {
  nativeInitializeUnitInfoTabs478f7b as nativeThunk478f7b
} from './unitInfoTabs';

export const nativeThunk40b5a1=defineCallbackThunk(
  '0x0040B5A1','FUN_0040b5a1','40b5b3'
);
export const nativeThunk40b5ed=defineCallbackThunk(
  '0x0040B5ED','FUN_0040b5ed','40b5ff'
);
export const nativeThunk40b639=defineCallbackThunk(
  '0x0040B639','FUN_0040b639','40b64b'
);
export const nativeThunk40b685=defineCallbackThunk(
  '0x0040B685','FUN_0040b685','40b697'
);
export const nativeThunk40b6d1=defineCallbackThunk(
  '0x0040B6D1','FUN_0040b6d1','40b6e3'
);
export const nativeThunk40b71d=defineCallbackThunk(
  '0x0040B71D','FUN_0040b71d','40b72f'
);
export const nativeThunk4109ce=defineCallbackThunk(
  '0x004109CE','FUN_004109ce','4109e0'
);
export const nativeThunk41958e=defineCallbackThunk(
  '0x0041958E','FUN_0041958e','4195a0'
);
export const nativeThunk4267ac=defineCallbackThunk(
  '0x004267AC','FUN_004267ac','4267be'
);
export const nativeThunk4267f4=defineCallbackThunk(
  '0x004267F4','FUN_004267f4','426806'
);
export const nativeThunk426844=defineCallbackThunk(
  '0x00426844','FUN_00426844','426856'
);
export const nativeThunk43e4ac=defineCallbackThunk(
  '0x0043E4AC','FUN_0043e4ac','43e4be'
);
export const nativeThunk449aae=defineCallbackThunk(
  '0x00449AAE','FUN_00449aae','449ac0'
);
export const nativeThunk44f9fe=defineCallbackThunk(
  '0x0044F9FE','FUN_0044f9fe','44fa10'
);
export const nativeThunk47436e=defineCallbackThunk(
  '0x0047436E','FUN_0047436e','474380'
);
export const nativeThunk4743ad=defineCallbackThunk(
  '0x004743AD','FUN_004743ad','4743bf'
);
export const nativeThunk475907=defineCallbackThunk(
  '0x00475907','FUN_00475907','475919'
);
export const nativeThunk475946=defineCallbackThunk(
  '0x00475946','FUN_00475946','475958'
);
export const nativeThunk476e76=defineCallbackThunk(
  '0x00476E76','FUN_00476e76','476e88'
);
export const nativeThunk4785f4=defineCallbackThunk(
  '0x004785F4','FUN_004785f4','478606'
);
export const nativeThunk47c626=defineCallbackThunk(
  '0x0047C626','FUN_0047c626','47c638'
);

export const nativeThunk4036e0=defineThunk(
  '0x004036E0','FUN_004036e0','4036ea'
);
export const nativeThunk40e480=defineThunk(
  '0x0040E480','FUN_0040e480','40e48a'
);
export const nativeThunk41c4d0=defineThunk(
  '0x0041C4D0','FUN_0041c4d0','41c4da'
);
export const nativeThunk41e1e9=defineThunk(
  '0x0041E1E9','FUN_0041e1e9','41e1f3'
);
export const nativeThunk41feb0=defineThunk(
  '0x0041FEB0','FUN_0041feb0','41feba'
);
export const nativeThunk42979e=defineThunk(
  '0x0042979E','FUN_0042979e','426ba3'
);
export const nativeThunk4431a0=defineThunk(
  '0x004431A0','FUN_004431a0','4431aa'
);
export const nativeThunk473160=defineThunk(
  '0x00473160','FUN_00473160','47316a'
);
export const nativeThunk40b10e=defineThunk(
  '0x0040B10E','FUN_0040b10e','40b118'
);
export const nativeThunk42b2f8=defineThunk(
  '0x0042B2F8','FUN_0042b2f8','42b302'
);
export const nativeThunk42b311=defineThunk(
  '0x0042B311','FUN_0042b311','42b31b'
);
export const nativeThunk42b32a=defineThunk(
  '0x0042B32A','FUN_0042b32a','42b334'
);
export const nativeThunk42b343=defineThunk(
  '0x0042B343','FUN_0042b343','42b34d'
);
export const nativeThunk42b35c=defineThunk(
  '0x0042B35C','FUN_0042b35c','42b366'
);
export const nativeThunk42b375=defineThunk(
  '0x0042B375','FUN_0042b375','42b37f'
);
export const nativeThunk42b38e=defineThunk(
  '0x0042B38E','FUN_0042b38e','42b398'
);
export const nativeThunk42b3a7=defineThunk(
  '0x0042B3A7','FUN_0042b3a7','42b3b1'
);
export const nativeThunk42b3c0=defineThunk(
  '0x0042B3C0','FUN_0042b3c0','42b3ca'
);
export const nativeThunk42b3d9=defineThunk(
  '0x0042B3D9','FUN_0042b3d9','42b3e3'
);

export const nativeThunk4036ea=defineThunk(
  '0x004036EA','FUN_004036ea','406580',0x004927f0
);
export const nativeThunk40e48a=defineThunk(
  '0x0040E48A','FUN_0040e48a','40eab7',0x00492f38
);
export const nativeThunk41c4da=defineThunk(
  '0x0041C4DA','FUN_0041c4da','41dd50',0x00497750
);
export const nativeThunk41feba=defineThunk(
  '0x0041FEBA','FUN_0041feba','425a90',0x00497af8
);
export const nativeThunk47316a=defineThunk(
  '0x0047316A','FUN_0047316a','4731ec',0x004b6930
);
export const nativeThunk40b118=defineThunk(
  '0x0040B118','FUN_0040b118','40b8c0',0x00492e20
);
export const nativeThunk42b302=defineThunk(
  '0x0042B302','FUN_0042b302','42b520',0x004ae4a8
);
export const nativeThunk42b31b=defineThunk(
  '0x0042B31B','FUN_0042b31b','42b520',0x004aab80
);
export const nativeThunk42b334=defineThunk(
  '0x0042B334','FUN_0042b334','42b520',0x004aeb38
);
export const nativeThunk42b34d=defineThunk(
  '0x0042B34D','FUN_0042b34d','42b520',0x004aab68
);
export const nativeThunk42b366=defineThunk(
  '0x0042B366','FUN_0042b366','42b520',0x004af4a8
);
export const nativeThunk42b37f=defineThunk(
  '0x0042B37F','FUN_0042b37f','42b520',0x004ae4c8
);
export const nativeThunk42b398=defineThunk(
  '0x0042B398','FUN_0042b398','42b520',0x004af490
);
export const nativeThunk42b3b1=defineThunk(
  '0x0042B3B1','FUN_0042b3b1','42b520',0x004aeb50
);
export const nativeThunk42b3ca=defineThunk(
  '0x0042B3CA','FUN_0042b3ca','42b520',0x004af478
);
export const nativeThunk42b3e3=defineThunk(
  '0x0042B3E3','FUN_0042b3e3','42b520',0x004a1110
);

export const nativeThunk403179=defineThunk(
  '0x00403179','FUN_00403179','401265',0x004917b0
);
export const nativeThunk4031b8=defineThunk(
  '0x004031B8','FUN_004031b8','403510',0x00492788
);
export const nativeThunk4031d9=defineThunk(
  '0x004031D9','FUN_004031d9','403650',0x00492788
);
export const nativeThunk40b592=defineThunk(
  '0x0040B592','FUN_0040b592','40b8c0',0x00492e08
);
export const nativeThunk40b5b3=defineThunk(
  '0x0040B5B3','FUN_0040b5b3','40b8e0',0x00492e08
);
export const nativeThunk40b64b=defineThunk(
  '0x0040B64B','FUN_0040b64b','40b17f',0x00492e10
);
export const nativeThunk40b697=defineThunk(
  '0x0040B697','FUN_0040b697','40b17f',0x00492e18
);
export const nativeThunk40b6e3=defineThunk(
  '0x0040B6E3','FUN_0040b6e3','40b17f',0x00492e14
);
export const nativeThunk40b72f=defineThunk(
  '0x0040B72F','FUN_0040b72f','40b17f',0x00492e1c
);
export const nativeThunk4109bf=defineThunk(
  '0x004109BF','FUN_004109bf','418a30',0x00492f90
);
export const nativeThunk4109e0=defineThunk(
  '0x004109E0','FUN_004109e0','418a10',0x00492f90
);
export const nativeThunk41957f=defineThunk(
  '0x0041957F','FUN_0041957f','41a130',0x00496f38
);
export const nativeThunk425b7f=defineThunk(
  '0x00425B7F','FUN_00425b7f','41f8e0',0x00497fb0
);
export const nativeThunk4267e5=defineThunk(
  '0x004267E5','FUN_004267e5','42aa80',0x004a1100
);
export const nativeThunk426806=defineThunk(
  '0x00426806','FUN_00426806','42b4d0'
);
export const nativeThunk43334a=defineThunk(
  '0x0043334A','FUN_0043334a','45f710',0x004b2c18
);
export const nativeThunk43515a=defineThunk(
  '0x0043515A','FUN_0043515a','45f710',0x004b2c20
);
export const nativeThunk435173=defineThunk(
  '0x00435173','FUN_00435173','45f710',0x004b2c38
);
export const nativeThunk449a9f=defineThunk(
  '0x00449A9F','FUN_00449a9f','44f8a0',0x004b3d08
);
export const nativeThunk449c9f=defineThunk(
  '0x00449C9F','FUN_00449c9f','44a2fc',0x004b3d08
);
export const nativeThunk44f9ef=defineThunk(
  '0x0044F9EF','FUN_0044f9ef','451a07',0x004b4250
);
export const nativeThunk45e66a=defineThunk(
  '0x0045E66A','FUN_0045e66a','45f6b0',0x004b5e98
);
export const nativeThunk45e68b=defineThunk(
  '0x0045E68B','FUN_0045e68b','45f720',0x004b5e98
);
export const nativeThunk45f85f=defineThunk(
  '0x0045F85F','FUN_0045f85f','461c20',0x004b5f80
);
export const nativeThunk45f89e=defineThunk(
  '0x0045F89E','FUN_0045f89e','461c40',0x004b6028
);
export const nativeThunk47435f=defineThunk(
  '0x0047435F','FUN_0047435f','474a70',0x004b69b8
);
export const nativeThunk47439e=defineThunk(
  '0x0047439E','FUN_0047439e','474ac0',0x004b69b0
);
export const nativeThunk4743bf=defineThunk(
  '0x004743BF','FUN_004743bf','47463f',0x004b69b0
);
export const nativeThunk474380=defineThunk(
  '0x00474380','FUN_00474380','4743ce',0x004b69b8
);

/** Original 0x474619 music stop thunk with a forwarded record pointer. */
export const nativeThunk474619=defineNativeFunction(
  {address:'0x00474619',name:'FUN_00474619',evidence:evidence('0x00474619')},
  (record:number,host:NativeThunkHost):number=>host.call('4744d4',record)
);

/** Original 0x47462C music path thunk with a forwarded record pointer. */
export const nativeThunk47462c=defineNativeFunction(
  {address:'0x0047462C',name:'FUN_0047462c',evidence:evidence('0x0047462c')},
  (record:number,host:NativeThunkHost):number=>host.call('474531',record)
);

/** Original 0x41E1F3 two-call sound/resource initializer. */
export const nativeThunk41e1f3=defineNativeFunction(
  {address:'0x0041E1F3',name:'FUN_0041e1f3',evidence:evidence('0x0041E1F3')},
  (host:NativeThunkHost):number=>{
    host.call('47d1ca',7);
    return host.call('47e867',10,0xec,0x0049778e);
  }
);

/** Original 0x426BA3 dependent thunk. */
export const nativeThunk426ba3=defineNativeFunction(
  {address:'0x00426BA3',name:'FUN_00426ba3',evidence:evidence('0x00426BA3')},
  (host:NativeThunkHost):number=>{
    const value=host.call('42c88d');
    return host.call('426b35',value);
  }
);

