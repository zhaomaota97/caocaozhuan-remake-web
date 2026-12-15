// Export instruction and P-code semantics for source reconstruction.
// @category DesktopPort

import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.lang.Register;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.listing.Listing;
import ghidra.program.model.pcode.PcodeOp;
import ghidra.program.model.pcode.Varnode;
import java.io.File;
import java.io.PrintWriter;

public class ExportPcode extends GhidraScript {
    private static String quote(String value) {
        if (value == null) {
            return "null";
        }
        StringBuilder result = new StringBuilder(value.length() + 16);
        result.append((char) 34);
        for (int i = 0; i < value.length(); i++) {
            char ch = value.charAt(i);
            switch (ch) {
                case 34: result.append("\\\""); break;
                case 92: result.append("\\\\"); break;
                case 8: result.append("\\b"); break;
                case 12: result.append("\\f"); break;
                case 10: result.append("\\n"); break;
                case 13: result.append("\\r"); break;
                case 9: result.append("\\t"); break;
                default:
                    if (ch < 32) {
                        result.append(String.format("\\u%04x", (int) ch));
                    } else {
                        result.append(ch);
                    }
            }
        }
        return result.append((char) 34).toString();
    }

    private String varnode(Varnode value) {
        if (value == null) {
            return "null";
        }
        Address address = value.getAddress();
        Register register = value.isRegister() ? currentProgram.getRegister(address) : null;
        return "{\"address\":" + quote(address == null ? null : address.toString()) +
            ",\"offset\":" + Long.toUnsignedString(value.getOffset()) +
            ",\"size\":" + value.getSize() +
            ",\"constant\":" + value.isConstant() +
            ",\"register\":" + value.isRegister() +
            ",\"unique\":" + value.isUnique() +
            ",\"addressRef\":" + value.isAddress() +
            ",\"registerName\":" + quote(register == null ? null : register.getName()) + "}";
    }

    private String pcode(PcodeOp operation) {
        StringBuilder result = new StringBuilder(256);
        result.append("{\"sequence\":")
            .append(quote(operation.getSeqnum().getTarget().toString()))
            .append(",\"mnemonic\":")
            .append(quote(operation.getMnemonic()))
            .append(",\"output\":")
            .append(varnode(operation.getOutput()))
            .append(",\"inputs\":[");
        Varnode[] inputs = operation.getInputs();
        for (int i = 0; i < inputs.length; i++) {
            if (i != 0) result.append(',');
            result.append(varnode(inputs[i]));
        }
        return result.append("]}").toString();
    }

    private static String hex(byte[] bytes) {
        StringBuilder result = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) {
            result.append(String.format("%02x", value & 0xff));
        }
        return result.toString();
    }

    public void run() throws Exception {
        String[] args = getScriptArgs();
        if (args.length != 1) {
            throw new IllegalArgumentException("usage: ExportPcode.java output.jsonl");
        }
        File output = new File(args[0]);
        File parent = output.getParentFile();
        if (parent != null) parent.mkdirs();
        Listing listing = currentProgram.getListing();
        int count = 0;
        try (PrintWriter writer = new PrintWriter(output, "UTF-8")) {
            FunctionIterator functions = currentProgram.getFunctionManager().getFunctions(true);
            while (functions.hasNext() && !monitor.isCancelled()) {
                Function function = functions.next();
                StringBuilder record = new StringBuilder(1024);
                record.append("{\"address\":")
                    .append(quote(function.getEntryPoint().toString()))
                    .append(",\"name\":").append(quote(function.getName()))
                    .append(",\"bodySize\":").append(function.getBody().getNumAddresses())
                    .append(",\"external\":").append(function.isExternal())
                    .append(",\"thunk\":").append(function.isThunk())
                    .append(",\"instructions\":[");
                if (!function.isExternal()) {
                    InstructionIterator instructions = listing.getInstructions(function.getBody(), true);
                    boolean firstInstruction = true;
                    while (instructions.hasNext() && !monitor.isCancelled()) {
                        Instruction instruction = instructions.next();
                        if (!firstInstruction) record.append(',');
                        firstInstruction = false;
                        record.append("{\"address\":")
                            .append(quote(instruction.getAddress().toString()))
                            .append(",\"bytes\":").append(quote(hex(instruction.getBytes())))
                            .append(",\"mnemonic\":").append(quote(instruction.getMnemonicString()))
                            .append(",\"text\":").append(quote(instruction.toString()))
                            .append(",\"flowType\":").append(quote(instruction.getFlowType().toString()))
                            .append(",\"pcode\":[");
                        PcodeOp[] operations = instruction.getPcode();
                        for (int i = 0; i < operations.length; i++) {
                            if (i != 0) record.append(',');
                            record.append(pcode(operations[i]));
                        }
                        record.append("]}");
                    }
                }
                writer.println(record.append("]}").toString());
                count++;
                if (count % 100 == 0) {
                    writer.flush();
                    println("PCODE_EXPORTED " + count);
                }
            }
        }
        println("PCODE_FINISHED " + count);
    }
}
