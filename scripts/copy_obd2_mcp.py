#!/usr/bin/env python3
"""Copy the code that reads a car from obd2-mcp, for tools/obd2-reader.html and .ja.html.

    cd ../obd2-mcp && git switch main && git pull && npm ci && npm run build
    cd ../automotive-ai-skills && python scripts/copy_obd2_mcp.py ../obd2-mcp

It takes dist/browser.js and every file that this one imports, byte for byte, and the licence. They go to
assets/obd2-mcp/<version>-<commit>/, and the list with the checksums to _data/obd2_mcp.json, which the page and
tests/obd2-code.test.js read. The older copy goes: a page never mixes two versions, because the version is in the address.
Two more files come along to tests/fixtures/obd2/ and are not on the site: the made-up adapters of its tests, for
tests/reader-own-browser.mjs, and the form for reports on real cars, because the page fills it in with the words of its choices.
"""
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA, FOLDER, FIXTURES = ROOT / '_data/obd2_mcp.json', ROOT / 'assets/obd2-mcp', ROOT / 'tests/fixtures/obd2'
FOR_TESTS = {'fakes': 'test/web-fakes.mjs', 'form': '.github/ISSUE_TEMPLATE/hardware-report.yml'}
IMPORT = re.compile(r'''^\s*(?:import|export)\s(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']''', re.M)


def reached(entry):
    """{name: content} of the entry and everything it imports. Stops at an import that a page cannot load."""
    found, waiting = {}, [entry]
    while waiting:
        path = waiting.pop()
        if path.name in found:
            continue
        found[path.name] = path.read_bytes()
        for name in IMPORT.findall(found[path.name].decode('utf-8')):
            assert re.fullmatch(r'\./[\w-]+\.js', name), f'{path.name} imports {name}, which a page cannot load'
            waiting.append(path.parent / name)
    return dict(sorted(found.items()))


def commit_of(source):
    """The commit that the copied files belong to. It would be wrong for changes that nobody has committed, or for an older build."""
    def git(*command):
        return subprocess.run(['git', '-C', source, *command], capture_output=True, text=True, check=True).stdout.strip()
    changed = git('status', '--porcelain')
    assert not changed, f'{source} has changes that are not committed:\n{changed}'
    built = (source / 'dist/browser.js').stat().st_mtime
    newer = [path.name for path in sorted((source / 'src').glob('*.ts')) if path.stat().st_mtime > built]
    assert not newer, f"dist is older than {', '.join(newer)}; run npm run build first"
    return git('rev-parse', 'HEAD')


def main(source):
    version, commit = json.loads((source / 'package.json').read_text(encoding='utf-8'))['version'], commit_of(source)
    files = {**reached(source / 'dist/browser.js'), 'LICENSE.txt': (source / 'LICENSE').read_bytes()}
    for_tests = {name: (source / path).read_bytes() for name, path in FOR_TESTS.items()}
    folder = FOLDER / f'{version}-{commit[:7]}'
    shutil.rmtree(FOLDER, ignore_errors=True)
    folder.mkdir(parents=True)
    for name, content in files.items():
        (folder / name).write_bytes(content)
    FIXTURES.mkdir(parents=True, exist_ok=True)
    for name, content in for_tests.items():
        (FIXTURES / Path(FOR_TESTS[name]).name).write_bytes(content)
    data = {'about': 'Made by scripts/copy_obd2_mcp.py from https://github.com/shoka-jp/obd2-mcp (MIT License). Do not edit.',
            'version': version, 'commit': commit, 'folder': folder.name,
            'files': {name: hashlib.sha256(content).hexdigest() for name, content in files.items()},
            **{name: hashlib.sha256(content).hexdigest() for name, content in for_tests.items()}}
    DATA.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(f'{len(files)} files, {sum(map(len, files.values())) // 1024} KB: {folder.relative_to(ROOT).as_posix()}')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    try:
        main(Path(sys.argv[1]).resolve())
    except (AssertionError, FileNotFoundError) as error:
        sys.exit(f'Nothing was copied. {error}')
