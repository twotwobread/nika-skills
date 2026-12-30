"""Run with Python typst and pymupdf installed: python3 tests/portfolio_navigation.py."""
from pathlib import Path
import unittest

import pymupdf
import typst


COMPONENTS = (Path(__file__).resolve().parents[1] / "skills/write-portfolio/assets/components.typ").read_text(encoding="utf-8")


class PortfolioNavigation(unittest.TestCase):
    def test_project_boundaries_and_links(self):
        source = COMPONENTS + """
#set text(font:"Noto Sans CJK KR")
#chapter([First Project],[Author])[
First Project
#work-index()
#pagebreak()
#task[Setup]
#pagebreak()
#task(repeat:true)[Setup]
#pagebreak()
#task[Delivery]
]
#chapter([Single Project],[Author])[
Single Project
#task[Storage]
]
#chapter([Last Project],[Author])[
Last Project
#work-index()
#pagebreak()
#task[Final]
]
"""
        with pymupdf.open(stream=typst.compile(source.encode()), filetype="pdf") as pdf:
            self.assertEqual(len(pdf), 7)
            names = ["FirstProject"] * 4 + ["SingleProject"] + ["LastProject"] * 2
            for index, page in enumerate(pdf):
                text = "".join(page.get_text().split())
                self.assertEqual(text.count(names[index]), 1)
                self.assertNotIn("Author", text)
                targets = {link["page"] for link in page.get_links()}
                self.assertEqual(targets, {0: {1, 3}, 5: {6}}.get(index, set()))
            self.assertIn("01Setup2p02Delivery4p", "".join(pdf[0].get_text().split()))
            self.assertIn("01Final7p", "".join(pdf[5].get_text().split()))

    def test_two_digit_destination(self):
        source = COMPONENTS + """
#chapter([Name],[Author])[
#work-index()
#for i in range(9) { pagebreak(); [Body] }
#task[Finish]
]
"""
        with pymupdf.open(stream=typst.compile(source.encode()), filetype="pdf") as pdf:
            self.assertIn("01Finish10p", "".join(pdf[0].get_text().split()))


if __name__ == "__main__":
    unittest.main()
