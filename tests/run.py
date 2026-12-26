# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
# TangentDeck. Copyright 2026 Matthew Badger. SPDX-License-Identifier: MPL-2.0
# Runs every test, or those named:  python3 tests/run.py [editor files ...]
import os, re, subprocess, sys
import common
here = common.TESTS; names = sys.argv[1:] or [f.stem[5:] for f in sorted(here.glob('test_*.py'))]; total = fails = 0
for n in names:
    r = subprocess.run([sys.executable, str(here / ('test_' + n + '.py'))], capture_output=True, text=True, encoding='utf-8', env=dict(os.environ, TD_BUILT='1', PYTHONIOENCODING='utf-8'))
    good, bad = len(re.findall('^PASS', r.stdout, re.M)), re.findall('^FAIL.*', r.stdout, re.M); total += good; fails += len(bad) + (r.returncode != 0)
    print(f'{n:12} {good:3} passed', f'{len(bad)} failed' if bad else '', 'stopped early' if r.returncode else '')
    for t in bad: print('   ', t[:300])
    if r.returncode: print(r.stderr[-1200:])
print(total, 'passed,', fails, 'failed'); sys.exit(bool(fails))
