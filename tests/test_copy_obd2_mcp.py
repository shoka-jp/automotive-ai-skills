"""scripts/copy_obd2_mcp.py takes the code that reads a car from a checkout of obd2-mcp, and scripts/validate_site.py looks whether the
built site has it. npm test runs this file too (tests/obd2-code.test.js), which also tests the copy itself."""
import contextlib
import hashlib
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import copy_obd2_mcp  # noqa: E402
import validate_site  # noqa: E402

FILES = {'package.json': '{"version": "1.2.3"}', 'LICENSE': 'MIT License\n', '.gitignore': 'dist/\n', 'src/browser.ts': '', 'dist/unused.js': '', 'test/web-fakes.mjs': 'a port\r\n',
         '.github/ISSUE_TEMPLATE/hardware-report.yml': 'a form\n',
         'dist/browser.js': 'export { read } from "./read.js";\nexport {\n  a,\n} from "./deep.js";\n',
         'dist/read.js': '// import "node:fs" in a comment is nothing\nimport "./deep.js";\nexport const read = 1;\n', 'dist/deep.js': 'export const a = 1;\r\n'}


class CopyTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.source, self.site = Path(folder.name) / 'obd2-mcp', Path(folder.name) / 'site'
        for name, text in FILES.items():
            self.write(name, text)
        self.git('init', '-q')
        self.commit()
        places = mock.patch.multiple(copy_obd2_mcp, ROOT=self.site, DATA=self.site / 'copy.json', FOLDER=self.site / 'assets/obd2-mcp',
                                     FIXTURES=self.site / 'tests/obd2')
        places.start()
        self.addCleanup(places.stop)
        self.site.mkdir()

    def write(self, name, text):
        path = self.source / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(text.encode())

    def git(self, *command):
        return subprocess.run(['git', '-C', self.source, '-c', 'user.name=x', '-c', 'user.email=x@example.com', *command], check=True, capture_output=True, text=True).stdout.strip()

    def commit(self):
        self.git('add', '-A')
        self.git('commit', '-q', '--allow-empty', '-m', 'x')

    def copy(self):
        with contextlib.redirect_stdout(io.StringIO()):
            copy_obd2_mcp.main(self.source)
        return json.loads((self.site / 'copy.json').read_text(encoding='utf-8'))

    def test_copies_what_the_entry_reaches_and_the_licence(self):
        data, commit = self.copy(), self.git('rev-parse', 'HEAD')
        self.assertEqual((data['version'], data['commit'], data['folder']), ('1.2.3', commit, f'1.2.3-{commit[:7]}'))
        folder = self.site / 'assets/obd2-mcp' / data['folder']
        self.assertEqual(sorted(path.name for path in folder.iterdir()), ['LICENSE.txt', 'browser.js', 'deep.js', 'read.js'])
        self.assertEqual((folder / 'deep.js').read_bytes(), b'export const a = 1;\r\n', 'byte for byte')
        self.assertEqual(data['files'], {path.name: hashlib.sha256(path.read_bytes()).hexdigest() for path in folder.iterdir()})
        for name, file, content in (('fakes', 'web-fakes.mjs', b'a port\r\n'), ('form', 'hardware-report.yml', b'a form\n')):
            self.assertEqual(((self.site / 'tests/obd2' / file).read_bytes(), data[name]), (content, hashlib.sha256(content).hexdigest()))
        self.commit()
        self.assertNotEqual(self.copy()['folder'], data['folder'])
        self.assertFalse(folder.exists(), 'the older copy goes')

    def test_stops_before_it_copies_something_wrong(self):
        cases = {'changes that are not committed': lambda: self.write('package.json', '{"version": "9"}'),
                 'a page cannot load': lambda: self.write('dist/deep.js', 'import fs from "node:fs";\n'),
                 'run npm run build first': lambda: os.utime(self.source / 'src/browser.ts', (4e9, 4e9))}
        for message, break_it in cases.items():
            with self.subTest(message):
                break_it()
                with self.assertRaisesRegex(AssertionError, message):
                    self.copy()
                self.assertFalse((self.site / 'copy.json').exists())
                self.git('checkout', '-q', '.')
                self.write('dist/deep.js', FILES['dist/deep.js'])

    def test_the_built_site_has_every_file_as_it_was_copied(self):
        data = self.copy()
        self.assertEqual(validate_site.reading_code_problems(self.site, data), [])
        folder = self.site / 'assets/obd2-mcp' / data['folder']
        (folder / 'read.js').write_text('changed', encoding='utf-8')
        (folder / 'deep.js').unlink()
        found = validate_site.reading_code_problems(self.site, data)
        self.assertEqual([problem.split(': ')[0].split('/')[-1] for problem in found], ['deep.js', 'read.js'])
        self.assertRegex(found[0], 'was not published')
        self.assertRegex(found[1], 'differs from the copy')


if __name__ == '__main__':
    unittest.main()
