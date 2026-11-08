"""Produce a machine-readable audit of Rizin DLL function inventories and graph coverage."""
import argparse, csv, json, hashlib
from pathlib import Path
from collections import defaultdict

ROOT = Path(__file__).resolve().parents[3]
inventory = json.loads((ROOT / 'analysis' / 'dll-rizin-inventory.json').read_text(encoding='utf-8'))
edges = list(csv.DictReader((ROOT / 'analysis' / 'dll-calls.csv').open(encoding='utf-8-sig')))
by_module = defaultdict(list)
for edge in edges:
    by_module[edge['dll']].append(edge)
rows = []
for module in inventory:
    name = module['file']
    funcs = module['functions']
    addresses = {f"0x{fn['address']:x}" for fn in funcs}
    module_edges = by_module[name]
    callers = {row['caller'] for row in module_edges}
    kinds = defaultdict(int)
    for row in module_edges:
        kinds[row.get('callKind', '')] += 1
    rows.append({
        'module': name,
        'functionCount': len(funcs),
        'inventoryCountMatches': len(funcs) == module['function_count'],
        'functionsWithCallSites': len(callers),
        'functionsWithoutCallSites': len(addresses - callers),
        'callEdges': len(module_edges),
        'callEdgesByKind': dict(sorted(kinds.items())),
        'functionInventorySha256': hashlib.sha256(json.dumps(funcs, sort_keys=True).encode()).hexdigest(),
    })
result = {'source': ['analysis/dll-rizin-inventory.json', 'analysis/dll-calls.csv'], 'modules': rows}
output = ROOT / 'analysis' / 'dll-function-inventory-audit.json'
parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
if args.check:
    current = json.loads(output.read_text(encoding='utf-8'))
    if current != result:
        raise SystemExit('DLL function-inventory audit is stale')
    print(f'DLL function-inventory audit: {sum(row["functionCount"] for row in rows)} functions current')
else:
    output.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print('audited', len(rows), 'DLL inventories and', sum(row['functionCount'] for row in rows), 'functions')
