"""在任意工作目录运行 python3 scripts/tests/test_docs_controls.py。"""
import runpy
import unittest
from pathlib import Path

builder = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'build-docs-controls.py'))


class SelectorTest(unittest.TestCase):
    def test_nested_lists_and_escaped_commas(self):
        selectors = [
            '.gj-m-table :is(.gj-m-table-check, .gj-m-table-head) > .gj-m-checkbox::after',
            '.gj-m-button:not(:where(.x, .y), .z)',
            r'.gj-m-input[data-name="a,b)"]',
            r'.gj-m-radio.foo\,bar',
        ]
        scoped = builder['scope_sel'](', .unrelated, '.join(selectors))
        self.assertEqual(scoped, ', '.join('.playground .controls ' + s for s in selectors))

    def test_media_conversion(self):
        self.assertEqual(
            builder['convert']('@media (hover:hover){.gj-m-button, .other{width:.44rem}}').strip(),
            '@media (hover:hover) {\n.playground .controls .gj-m-button {width:44px}\n}')


if __name__ == '__main__':
    unittest.main()
