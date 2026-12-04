// Exports the reconstruction data (img2threejs spec) to the runtime graph used by the factory.
// The spec stays the authority: edit object-sculpt-spec.json, then run `npm run graph`.
import { readFileSync, writeFileSync } from 'node:fs'
const spec = JSON.parse(readFileSync(new URL('../object-sculpt-spec.json', import.meta.url), 'utf8'))
const g = spec.constellationGraph
if (!g?.nodes?.length) throw new Error('object-sculpt-spec.json has no constellationGraph')
const out = { nodes: g.nodes.map(({ id, pos, tier, group }) => ({ id, pos, tier, group })), edges: g.edges, tierRadius: g.tierRadius, dust: g.dust }
writeFileSync(new URL('../src/three/constellation-graph.json', import.meta.url), JSON.stringify(out, null, 2) + '\n')
console.log(`graph: ${out.nodes.length} nodes, ${out.edges.length} edges`)
