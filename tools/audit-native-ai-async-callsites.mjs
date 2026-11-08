import fs from 'node:fs';
import ts from 'typescript';

const sourcePath='src/app/session.ts';
const sourceText=fs.readFileSync(sourcePath,'utf8');
const source=ts.createSourceFile(
  sourcePath,sourceText,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS
);

const expected=new Map([
  ['chooseAiAction',{count:1,context:'await'}],
  ['animateNativeMove',{count:2,context:'await'}],
  ['nativeExecuteAiPath',{count:1,context:'then'}],
  ['nativeExecuteAiTargetAction',{count:1,context:'then'}],
  ['nativePreviewActionTargets',{count:1,context:'then'}],
  ['nativeRunAiActorTurn43ad1c',{count:1,context:'await'}]
]);
const seen=new Map([...expected.keys()].map(name=>[name,[]]));

function callContext(node){
  const parent=node.parent;
  if(ts.isAwaitExpression(parent))return 'await';
  if(ts.isReturnStatement(parent))return 'return';
  if(
    ts.isPropertyAccessExpression(parent)
    &&parent.name.text==='then'
    &&parent.expression===node
  )return 'then';
  return ts.SyntaxKind[parent.kind];
}

function visit(node){
  if(ts.isCallExpression(node)){
    const name=ts.isIdentifier(node.expression)
      ?node.expression.text
      :ts.isPropertyAccessExpression(node.expression)
        ?node.expression.name.text
        :undefined;
    if(name===undefined){
      ts.forEachChild(node,visit);
      return;
    }
    if(seen.has(name)){
      const line=source.getLineAndCharacterOfPosition(node.getStart()).line+1;
      seen.get(name).push({line,context:callContext(node)});
    }
  }
  ts.forEachChild(node,visit);
}
visit(source);

const failures=[];
for(const [name,rule] of expected){
  const calls=seen.get(name);
  if(calls.length!==rule.count){
    failures.push(`${name}: expected ${rule.count} calls, found ${calls.length}`);
  }
  for(const call of calls){
    if(call.context!==rule.context){
      failures.push(
        `${name}:${call.line}: expected ${rule.context}, found ${call.context}`
      );
    }
  }
}

if(failures.length){
  for(const failure of failures)console.error(`FAIL ${failure}`);
  process.exit(1);
}

const summary=[...seen].map(([name,calls])=>
  `${name}=${calls.map(call=>`${call.context}@${call.line}`).join(',')}`
).join('; ');
console.log(`Native AI async callsite audit: ${summary}`);
