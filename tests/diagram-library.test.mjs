import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const skill = fileURLToPath(new URL('../skills/architecture-diagram/', import.meta.url));
const cases = {
  'system-overview': ['Booking desk>Seat allocator', 'Seat allocator>Seat ledger', 'Seat allocator>Ticket issuer'],
  deployment: ['Traffic router>Booking replica A', 'Traffic router>Booking replica B'],
  'control-loop': ['Lag monitor>Scale policy', 'Scale policy>Worker pool', 'Worker pool>Lag monitor'],
  'parallel-processing': ['Proof intake>Color check', 'Proof intake>Font check', 'Color check>Release gate', 'Font check>Release gate'],
  'before-after': ['Checkout>Receipt sender', 'Checkout>Receipt queue', 'Receipt queue>Receipt sender'],
  'shared-resource': ['Hold service>Seat ledger', 'Expiry worker>Seat ledger'],
  'data-pipeline': ['Meter feed>Window builder', 'Window builder>Hourly totals', 'Hourly totals>Usage report'],
};

for (const [name, routes] of Object.entries(cases)) {
  test(name, () => {
    const path = skill + 'assets/' + name;
    const result = JSON.parse(execFileSync('python3', [skill + 'scripts/validate_drawio.py', path + '.drawio']));
    assert.ok(result.groupedEndpoints > 0);
    execFileSync('python3', ['-c', `
import sys, json, re, xml.etree.ElementTree as ET
path, expected = sys.argv[1:]
cells = ET.parse(path+'.drawio').findall('.//mxCell')
svg = ET.parse(path+'.svg')
ns = {'s':'http://www.w3.org/2000/svg'}
nodes = {c.get('id'): c for c in cells if c.get('vertex')=='1'}
edges = [c for c in cells if c.get('edge')=='1']
routes = []
for c in list(nodes.values()) + edges:
    graphic = svg.find(".//s:g[@id='%s']" % c.get('id'), ns)
    assert graphic is not None
    assert c.get('value') in [t.text for t in graphic.findall('./s:text', ns)]
    if c in edges:
        a,b = c.get('source'), c.get('target')
        routes.append(nodes[a].get('value')+'>'+nodes[b].get('value'))
        line = graphic.find('./s:path', ns)
        assert line.get('marker-end') and line.get('d')
        coords = [float(v) for v in re.findall(r'-?[0-9]+[.]?[0-9]*', line.get('d'))]
        points = list(zip(coords[::2], coords[1::2]))
        style = dict(field.split('=',1) for field in c.get('style').split(';') if '=' in field)
        def endpoint(node, port):
            g = nodes[node].find('mxGeometry')
            x = float(g.get('width')) * float(style[port+'X'])
            y = float(g.get('height')) * float(style[port+'Y'])
            while node in nodes:
                g = nodes[node].find('mxGeometry')
                x += float(g.get('x','0'))
                y += float(g.get('y','0'))
                node = nodes[node].get('parent')
            return (x,y)
        bends = [(float(p.get('x')),float(p.get('y'))) for p in c.findall('./mxGeometry/Array/mxPoint')]
        assert points == [endpoint(a,'exit'), *bends, endpoint(b,'entry')]
        assert all(x == u or y == v for (x,y),(u,v) in zip(points,points[1:]))
        assert (graphic.get('data-source'),graphic.get('data-target')) == (a,b)
    elif c.get('parent') in nodes:
        assert svg.find(".//s:g[@id='%s']/s:g[@id='%s']" % (c.get('parent'),c.get('id')), ns) is not None
assert sorted(routes) == sorted(json.loads(expected))
`, path, JSON.stringify(routes)]);
  });
}
