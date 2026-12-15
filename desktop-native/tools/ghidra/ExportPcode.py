# Export instruction and P-code semantics from Ghidra for source recovery.
# @category DesktopPort
# @runtime PyGhidra
from __future__ import with_statement

import json
from java.io import File
from java.io import PrintWriter


def varnode(value):
    if value is None:
        return None
    return {
        'address': str(value.getAddress()),
        'offset': value.getOffset(),
        'size': value.getSize(),
        'constant': bool(value.isConstant()),
        'register': bool(value.isRegister()),
        'unique': bool(value.isUnique()),
        'addressRef': bool(value.isAddress()),
    }


def opcode(op):
    return {
        'sequence': str(op.getSeqnum().getTarget()),
        'mnemonic': op.getMnemonic(),
        'output': varnode(op.getOutput()),
        'inputs': [varnode(value) for value in op.getInputs()],
    }


def instruction_rows(function):
    rows = []
    listing = currentProgram.getListing()
    for instruction in listing.getInstructions(function.getBody(), True):
        data = instruction.getBytes()
        encoded = ''.join('%02x' % (int(value) & 0xff) for value in data)
        rows.append({
            'address': str(instruction.getAddress()),
            'bytes': encoded,
            'mnemonic': instruction.getMnemonicString(),
            'text': instruction.toString(),
            'flowType': str(instruction.getFlowType()),
            'pcode': [opcode(op) for op in instruction.getPcode()],
        })
    return rows


def main():
    output = File(getScriptArgs()[0])
    output.getParentFile().mkdirs()
    writer = PrintWriter(output, 'UTF-8')
    count = 0
    try:
        iterator = currentProgram.getFunctionManager().getFunctions(True)
        while iterator.hasNext() and not monitor.isCancelled():
            function = iterator.next()
            record = {
                'address': str(function.getEntryPoint()),
                'name': function.getName(),
                'bodySize': function.getBody().getNumAddresses(),
                'external': bool(function.isExternal()),
                'thunk': bool(function.isThunk()),
                'instructions': [] if function.isExternal() else instruction_rows(function),
            }
            writer.println(json.dumps(record, sort_keys=True))
            count += 1
            if count % 100 == 0:
                writer.flush()
                println('PCODE_EXPORTED ' + str(count))
    finally:
        writer.close()
    println('PCODE_FINISHED ' + str(count))


main()
