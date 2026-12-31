import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const examples = [
  ['write-resume', 'resume', ['resume-profile', 'resume-project']],
  ['write-portfolio', 'portrait', ['portfolio-overview', 'portfolio-decision', 'portfolio-results']],
];
const python = process.env.PYTHON || 'python3';
const hasRenderer = spawnSync(python, ['-c', 'import typst, pymupdf; from PIL import Image']).status === 0;

for (const [skill, entry, previews] of examples) {
  const folder = new URL(`../skills/${skill}/`, import.meta.url);
  test(`${skill} exposes editable source and opens every preview from its entry point`, () => {
    const instruction = readFileSync(new URL('SKILL.md', folder), 'utf8');
    for (const filename of [entry + '.typ', ...previews.map(name => name + '.png')]) {
      assert.ok(instruction.includes(`(assets/${filename})`), filename);
      const bytes = readFileSync(new URL('assets/' + filename, folder));
      if (filename.endsWith('.png')) {
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      }
    }
  });

  test(`${skill} renders A4 pages matching the distributed previews`, {
    skip: hasRenderer ? false : 'requires Python typst, PyMuPDF, Pillow and Korean fonts',
  }, () => {
    const result = spawnSync(python, ['-c', `
from pathlib import Path
import sys
import pymupdf
import typst
from PIL import Image, ImageChops, ImageStat

source, *previews = map(Path, sys.argv[1:])
with pymupdf.open(stream=typst.compile(str(source)), filetype="pdf") as doc:
    assert len(doc) == len(previews)
    for page, preview in zip(doc, previews):
        assert abs(page.rect.width - 595) < 1 and abs(page.rect.height - 842) < 1
        with Image.open(preview) as png:
            assert png.width >= 480 and abs(png.width / png.height - page.rect.width / page.rect.height) < 0.002
            # Low-resolution comparison tolerates differences in raster antialiasing.
            pix = page.get_pixmap(matrix=pymupdf.Matrix(png.width / page.rect.width, png.width / page.rect.width))
            actual = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
            size = (96, 136)
            delta = ImageChops.difference(actual.resize(size), png.convert("RGB").resize(size))
            assert max(ImageStat.Stat(delta).mean) < 2, preview.name
    pages = ["".join(page.get_text().split()) for page in doc]
    if source.stem == "portrait":
        assert "시스템구성" in pages[0] and "주요작업" in pages[0]
        assert {link["page"] for link in doc[0].get_links()} == {1}
        detail = "".join(pages[1:])
        headings = [detail.index(h) for h in ("문제상황", "설계판단", "구현", "적용결과")]
        assert headings == sorted(headings)
    else:
        assert all(h in pages[0] for h in ("소개", "경력", "프로젝트"))
        assert pages[1].startswith("프로젝트")
`, ...[entry + '.typ', ...previews.map(name => name + '.png')].map(name =>
      fileURLToPath(new URL('assets/' + name, folder)))], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  });
}

test('portfolio example links an editable service boundary to the inline rendered SVG', () => {
  const folder = new URL('../skills/write-portfolio/', import.meta.url);
  const check = spawnSync(python, ['scripts/check-visualizations.py','assets/visuals.json'], {
    cwd:folder, encoding:'utf8'
  });
  assert.equal(check.status,0,check.stdout + check.stderr);
  assert.ok(Object.values(JSON.parse(check.stdout)).some(f => f.groupedEndpoints > 0));
});

test('service example distinguishes queued conversion from completed result lookup', () => {
  const file = new URL('../skills/write-portfolio/assets/conversion.drawio',import.meta.url);
  const probe = spawnSync(python,['-c',`
import sys, json, xml.etree.ElementTree as ET
cells = ET.parse(sys.argv[1]).findall('.//mxCell')
print(json.dumps(sorted([[e.get('source'),e.get('target')] for e in cells if e.get('edge')=='1'])))
`,fileURLToPath(file)],{encoding:'utf8'});
  assert.equal(probe.status,0,probe.stderr);
  assert.deepEqual(JSON.parse(probe.stdout),[
    ['api','queue'],['api','result'],['api','state'],['editor','api'],
    ['queue','worker'],['worker','result'],['worker','state']
  ]);
});
