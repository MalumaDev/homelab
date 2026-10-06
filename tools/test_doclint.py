"""Tests of tools/doclint.py (stdlib only): python3 -m unittest tools/test_doclint.py"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import doclint  # noqa: E402


class DuplicateDefinitions(unittest.TestCase):
    def test_an_id_defined_twice_in_one_document_is_reported(self) -> None:
        text = "| FR-F-11 | One. | F2 | Owner |\n| FR-F-11 | One. | F2 | Owner |\n"
        self.assertEqual(doclint.duplicate_definitions(text), ["FR-F-11"])

    def test_a_table_row_and_a_heading_of_one_id_are_a_duplicate(self) -> None:
        text = "| AC-A-01-1 | x |\n\n**AC-A-01-1 (FR-A-01)** Given\n"
        self.assertEqual(doclint.duplicate_definitions(text), ["AC-A-01-1"])

    def test_ids_defined_once_are_not_reported(self) -> None:
        text = "| FR-F-10 | One. |\n| FR-F-11 | Two. |\n**AC-F-11-1 (FR-F-11)** Given\n"
        self.assertEqual(doclint.duplicate_definitions(text), [])


if __name__ == "__main__":
    unittest.main()
