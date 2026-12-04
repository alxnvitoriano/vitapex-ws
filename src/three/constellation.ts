import * as THREE from 'three'
import graphData from './constellation-graph.json'

/**
 * VITApex constellation mark — procedural Three.js factory.
 * Reconstruction data lives in object-sculpt-spec.json (img2threejs) and is exported to
 * constellation-graph.json; this file only turns that data into renderable, animatable objects.
 * Everything procedural is seeded, so every visit draws the same sky.
 */

export type Tier = 'H' | 'M' | 'd'
export interface GraphNode { id: string; pos: [number, number, number]; tier: Tier; group: string }
export interface ConstellationGraph {
  nodes: GraphNode[]
  edges: [string, string][]
  tierRadius: Record<Tier, number>
  dust: { count: number; seed: number }
}

export const graph = graphData as unknown as ConstellationGraph

/** Mark extent in local units (from the spec silhouette) — used by the stage to frame it. */
export const MARK_SIZE = { width: 7.6, height: 2.6 }

const GROUP_DELAY: Record<string, number> = { 'v-core': 0, 'inner-triangle': 0.16, 'wing-left': 0.24, 'wing-right': 0.28 }
const NODE_SPAN = 0.42 // share of the assemble timeline one node spends travelling
const EDGE_SPAN = 0.16 // share spent drawing one filament
const CURSOR_RADIUS = 2.4
const CURSOR_LINKS = 3

const TIER_LOOK: Record<Tier, { quad: number; flare: number }> = {
  H: { quad: 7, flare: 1 },
  M: { quad: 6.5, flare: 0.9 },
  d: { quad: 5, flare: 0 },
}

const COLORS = {
  core: new THREE.Color('#f6eeff'),
  halo: new THREE.Color('#9d5cf6'),
  edge: new THREE.Color('#c4b5fd'),
  dust: new THREE.Color('#a78bfa'),
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const smoother = (x: number) => {
  x = clamp01(x)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

// One additive sparkle shader for nodes, dust and sparks: soft core + halo + 4-ray cross flare.
const starVertex = /* glsl */ `
  attribute float aSize;
  attribute float aFlare;
  attribute float aBright;
  attribute float aPhase;
  attribute float aTwinkle;
  uniform float uScale;
  uniform float uTime;
  uniform float uOpacity;
  varying float vFlare;
  varying float vBright;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale / -mv.z;
    float tw = 1.0 - aTwinkle * (0.5 + 0.5 * sin(uTime * (0.6 + fract(aPhase * 7.3) * 1.8) + aPhase));
    vFlare = aFlare;
    vBright = aBright * tw * uOpacity;
  }
`
const starFragment = /* glsl */ `
  uniform vec3 uCore;
  uniform vec3 uHalo;
  uniform float uPulse;
  varying float vFlare;
  varying float vBright;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float r = length(c);
    // 4-point sparkle: rays taper (thick at the core, needle-thin at the tips) like the reference
    float core = exp(-r * r * mix(55.0, 120.0, vFlare));
    float glow = exp(-r * mix(5.5, 9.0, vFlare)) * mix(0.5, 0.28, vFlare);
    float ax = abs(c.x), ay = abs(c.y);
    float rx = exp(-ay * mix(26.0, 140.0, ax)) * pow(max(0.0, 1.0 - ax), 1.6);
    float ry = exp(-ax * mix(26.0, 140.0, ay)) * pow(max(0.0, 1.0 - ay), 1.6);
    float rays = (rx + ry) * vFlare * 1.35;
    float a = (core * 1.5 + glow + rays) * vBright * (1.0 + uPulse);
    if (a < 0.003) discard;
    vec3 col = mix(uHalo, uCore, clamp(core * 1.3 + rays * 0.55, 0.0, 1.0));
    gl_FragColor = vec4(col * a, 1.0);
  }
`
const lineVertex = /* glsl */ `
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const lineFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uPulse;
  varying float vAlpha;
  void main() { gl_FragColor = vec4(uColor * vAlpha * (1.0 + uPulse * 0.8), 1.0); }
`

const additive = {
  transparent: true,
  depthWrite: false,
  depthTest: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendEquation: THREE.AddEquation,
} as const

function starMaterial(core: THREE.Color, halo: THREE.Color) {
  return new THREE.ShaderMaterial({
    ...additive,
    vertexShader: starVertex,
    fragmentShader: starFragment,
    uniforms: {
      uScale: { value: 600 },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uPulse: { value: 0 },
      uCore: { value: core },
      uHalo: { value: halo },
    },
  })
}

function attr(geo: THREE.BufferGeometry, name: string, data: Float32Array, size: number, dynamic = false) {
  const a = new THREE.BufferAttribute(data, size)
  if (dynamic) a.setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute(name, a)
  return a
}

export interface ConstellationOptions { dustCount: number }

export function createVitapexConstellationModel(g: ConstellationGraph, options: ConstellationOptions) {
  const rand = mulberry32(g.dust.seed)
  const N = g.nodes.length
  const E = g.edges.length
  const index = new Map(g.nodes.map((n, i) => [n.id, i]))

  const group = new THREE.Group()
  group.name = 'vitapex-constellation'
  const mark = new THREE.Group()
  mark.name = 'mark'
  group.add(mark)

  // ---- node data -------------------------------------------------------------------
  const target = new Float32Array(N * 3)
  const scatterUnit = new Float32Array(N * 3) // normalized; rescaled by setBounds
  const scatter = new Float32Array(N * 3)
  const delay = new Float32Array(N)
  const igniteDelay = new Float32Array(N)
  const phase = new Float32Array(N)
  const nodeP = new Float32Array(N)
  const apexPos = g.nodes[index.get('apex') ?? 0].pos

  const nodeGeo = new THREE.BufferGeometry()
  const nodePos = attr(nodeGeo, 'position', new Float32Array(N * 3), 3, true)
  const nodeBright = attr(nodeGeo, 'aBright', new Float32Array(N), 1, true)
  const sizes = new Float32Array(N)
  const flares = new Float32Array(N)

  g.nodes.forEach((n, i) => {
    target.set(n.pos, i * 3)
    scatterUnit.set([rand() * 2 - 1, rand() * 2 - 1, rand()], i * 3)
    const dist = Math.hypot(n.pos[0] - apexPos[0], n.pos[1] - apexPos[1])
    delay[i] = (GROUP_DELAY[n.group] ?? 0.2) + Math.min(0.12, dist * 0.025)
    igniteDelay[i] = rand() * 0.65
    phase[i] = rand() * Math.PI * 2
    const look = TIER_LOOK[n.tier]
    sizes[i] = g.tierRadius[n.tier] * look.quad
    flares[i] = look.flare
  })
  attr(nodeGeo, 'aSize', sizes, 1)
  attr(nodeGeo, 'aFlare', flares, 1)
  attr(nodeGeo, 'aPhase', phase, 1)
  attr(nodeGeo, 'aTwinkle', new Float32Array(N), 1)
  const nodeMat = starMaterial(COLORS.core, COLORS.halo)
  const nodes = new THREE.Points(nodeGeo, nodeMat)
  nodes.name = 'nodes'
  nodes.frustumCulled = false
  mark.add(nodes)

  // ---- edges (draw-on filaments) ---------------------------------------------------
  const edgeIdx = g.edges.map(([a, b]) => [index.get(a)!, index.get(b)!] as const)
  const edgeHero = edgeIdx.map(([a, b]) => (g.nodes[a].tier === 'H' || g.nodes[b].tier === 'H' ? 1 : 0))
  const edgeP = new Float32Array(E)
  const edgeGeo = new THREE.BufferGeometry()
  const edgePos = attr(edgeGeo, 'position', new Float32Array(E * 6), 3, true)
  const edgeAlpha = attr(edgeGeo, 'aAlpha', new Float32Array(E * 2), 1, true)
  const lineMat = () =>
    new THREE.ShaderMaterial({
      ...additive,
      vertexShader: lineVertex,
      fragmentShader: lineFragment,
      uniforms: { uColor: { value: COLORS.edge }, uPulse: { value: 0 } },
    })
  const edgeMat = lineMat()
  const edges = new THREE.LineSegments(edgeGeo, edgeMat)
  edges.name = 'edges'
  edges.frustumCulled = false
  mark.add(edges)

  // ---- sparks: data pulses travelling along finished filaments --------------------
  const sparkGeo = new THREE.BufferGeometry()
  const sparkPos = attr(sparkGeo, 'position', new Float32Array(E * 3), 3, true)
  const sparkBright = attr(sparkGeo, 'aBright', new Float32Array(E), 1, true)
  attr(sparkGeo, 'aSize', new Float32Array(E).fill(0.22), 1)
  attr(sparkGeo, 'aFlare', new Float32Array(E).fill(0.35), 1)
  attr(sparkGeo, 'aPhase', new Float32Array(E), 1)
  attr(sparkGeo, 'aTwinkle', new Float32Array(E), 1)
  const sparkOffset = Float32Array.from({ length: E }, () => rand())
  const sparkSpeed = Float32Array.from({ length: E }, () => 0.12 + rand() * 0.1)
  const sparks = new THREE.Points(sparkGeo, starMaterial(COLORS.core, COLORS.halo))
  sparks.name = 'sparks'
  sparks.frustumCulled = false
  mark.add(sparks)

  // ---- cursor links: the visitor becomes a star of the constellation ---------------
  const linkGeo = new THREE.BufferGeometry()
  const linkPos = attr(linkGeo, 'position', new Float32Array(CURSOR_LINKS * 6), 3, true)
  const linkAlpha = attr(linkGeo, 'aAlpha', new Float32Array(CURSOR_LINKS * 2), 1, true)
  const links = new THREE.LineSegments(linkGeo, lineMat())
  links.name = 'cursor-links'
  links.frustumCulled = false
  mark.add(links)

  // ---- apex shockwave ring ---------------------------------------------------------
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.97, 1, 128),
    new THREE.MeshBasicMaterial({ color: '#b07cff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }),
  )
  ring.name = 'apex-ring'
  ring.position.set(apexPos[0], apexPos[1], apexPos[2])
  ring.scale.setScalar(0.01)
  mark.add(ring)

  // ---- background dust -------------------------------------------------------------
  const D = options.dustCount
  const dustUnit = new Float32Array(D * 3)
  const dustGeo = new THREE.BufferGeometry()
  const dustPos = attr(dustGeo, 'position', new Float32Array(D * 3), 3)
  const dSize = new Float32Array(D)
  const dFlare = new Float32Array(D)
  const dBright = new Float32Array(D)
  const dPhase = new Float32Array(D)
  for (let i = 0; i < D; i++) {
    dustUnit.set([rand() * 2 - 1, rand() * 2 - 1, rand()], i * 3)
    const sparkle = rand() < 0.045 // a few distant 4-point sparkles, as in the reference
    dSize[i] = sparkle ? 0.4 + rand() * 0.3 : 0.05 + rand() * 0.11
    dFlare[i] = sparkle ? 0.5 : 0
    dBright[i] = sparkle ? 0.42 : 0.12 + rand() * 0.38
    dPhase[i] = rand() * Math.PI * 2
  }
  attr(dustGeo, 'aSize', dSize, 1)
  attr(dustGeo, 'aFlare', dFlare, 1)
  attr(dustGeo, 'aBright', dBright, 1)
  attr(dustGeo, 'aPhase', dPhase, 1)
  attr(dustGeo, 'aTwinkle', new Float32Array(D).fill(0.75), 1)
  const dustMat = starMaterial(COLORS.core, COLORS.dust)
  const dust = new THREE.Points(dustGeo, dustMat)
  dust.name = 'dust'
  dust.frustumCulled = false
  group.add(dust)

  // ---- state -----------------------------------------------------------------------
  let assemble = 0
  let ignite = 0
  let intensity = 1 // global dimmer for the mark (used when it returns behind the footer)
  const stats = { nodes: 0, links: 0, totalNodes: N, totalLinks: E }
  const tmp = new THREE.Vector3()
  const nearest: { i: number; d: number }[] = []

  function setBounds(halfW: number, halfH: number) {
    for (let i = 0; i < N; i++) {
      scatter[i * 3] = scatterUnit[i * 3] * halfW * 1.02
      scatter[i * 3 + 1] = scatterUnit[i * 3 + 1] * halfH * 0.92
      scatter[i * 3 + 2] = -2.6 + scatterUnit[i * 3 + 2] * 3.8
    }
    const arr = dustPos.array as Float32Array
    for (let i = 0; i < D; i++) {
      const z = -1.5 - dustUnit[i * 3 + 2] * 9
      const spread = 1.15 + (-z / 10) * 0.6 // deeper dust spreads wider to fill the frustum
      arr[i * 3] = dustUnit[i * 3] * halfW * spread
      arr[i * 3 + 1] = dustUnit[i * 3 + 1] * halfH * spread
      arr[i * 3 + 2] = z
    }
    dustPos.needsUpdate = true
  }

  function setPixelScale(px: number) {
    for (const m of [nodeMat, dustMat, sparks.material as THREE.ShaderMaterial]) m.uniforms.uScale.value = px
  }

  function update(time: number, cursor: THREE.Vector3 | null) {
    const P = nodePos.array as Float32Array
    const B = nodeBright.array as Float32Array
    stats.nodes = 0
    for (let i = 0; i < N; i++) {
      const p = smoother((assemble - delay[i]) / NODE_SPAN)
      nodeP[i] = p
      if (p > 0.995) stats.nodes++
      const free = 1 - p
      const ph = phase[i]
      let x = scatter[i * 3] + (target[i * 3] - scatter[i * 3]) * p + free * 0.22 * Math.sin(time * 0.27 + ph)
      let y = scatter[i * 3 + 1] + (target[i * 3 + 1] - scatter[i * 3 + 1]) * p + free * 0.18 * Math.cos(time * 0.21 + ph * 1.3)
      const z = scatter[i * 3 + 2] + (target[i * 3 + 2] - scatter[i * 3 + 2]) * p + free * 0.2 * Math.sin(time * 0.17 + ph * 0.7)
      if (cursor) {
        // stars lean toward the visitor's cursor; once assembled they hold formation
        const dx = cursor.x - x
        const dy = cursor.y - y
        const d = Math.hypot(dx, dy)
        if (d < CURSOR_RADIUS) {
          const pull = (1 - d / CURSOR_RADIUS) ** 2 * (0.32 - 0.28 * p)
          x += dx * pull
          y += dy * pull
        }
      }
      P[i * 3] = x
      P[i * 3 + 1] = y
      P[i * 3 + 2] = z
      const lit = smoother((ignite - igniteDelay[i]) / 0.35)
      B[i] = lit * (0.82 + 0.18 * Math.sin(time * 1.6 + ph)) * (0.75 + 0.25 * p) * intensity
    }
    nodePos.needsUpdate = true
    nodeBright.needsUpdate = true

    const EP = edgePos.array as Float32Array
    const EA = edgeAlpha.array as Float32Array
    const SP = sparkPos.array as Float32Array
    const SB = sparkBright.array as Float32Array
    stats.links = 0
    for (let j = 0; j < E; j++) {
      const [a, b] = edgeIdx[j]
      const start = Math.max(delay[a], delay[b]) + NODE_SPAN * 0.85
      const p = smoother((assemble - start) / EDGE_SPAN)
      edgeP[j] = p
      if (p > 0.995) stats.links++
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2]
      const bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2]
      EP.set([ax, ay, az, ax + (bx - ax) * p, ay + (by - ay) * p, az + (bz - az) * p], j * 6)
      const alpha = Math.sqrt(p) * (edgeHero[j] ? 0.8 : 0.5) * intensity
      EA[j * 2] = alpha
      EA[j * 2 + 1] = alpha * 0.85
      // a short pulse of light runs along each finished filament, now and then
      const cycle = (time * sparkSpeed[j] + sparkOffset[j]) % 1
      const f = cycle / 0.3
      const on = p >= 1 && f < 1
      SP.set(on ? [ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f] : [ax, ay, az], j * 3)
      SB[j] = on ? Math.sin(f * Math.PI) ** 2 * 0.9 * intensity : 0
    }
    edgePos.needsUpdate = true
    edgeAlpha.needsUpdate = true
    sparkPos.needsUpdate = true
    sparkBright.needsUpdate = true

    // cursor links to the nearest stars
    const LP = linkPos.array as Float32Array
    const LA = linkAlpha.array as Float32Array
    LA.fill(0)
    if (cursor) {
      nearest.length = 0
      for (let i = 0; i < N; i++) {
        const d = Math.hypot(P[i * 3] - cursor.x, P[i * 3 + 1] - cursor.y)
        if (d < CURSOR_RADIUS && B[i] > 0.2) nearest.push({ i, d })
      }
      nearest.sort((u, v) => u.d - v.d)
      for (let k = 0; k < Math.min(CURSOR_LINKS, nearest.length); k++) {
        const { i, d } = nearest[k]
        tmp.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])
        LP.set([cursor.x, cursor.y, 0, tmp.x, tmp.y, tmp.z], k * 6)
        const a = (1 - d / CURSOR_RADIUS) ** 1.4 * 0.75
        LA[k * 2] = a * 0.15
        LA[k * 2 + 1] = a
      }
    }
    linkPos.needsUpdate = true
    linkAlpha.needsUpdate = true

    for (const m of [nodeMat, dustMat, sparks.material as THREE.ShaderMaterial]) m.uniforms.uTime.value = time
  }

  return {
    group,
    mark,
    ring,
    stats,
    uniforms: { nodePulse: nodeMat.uniforms.uPulse, edgePulse: edgeMat.uniforms.uPulse, dustOpacity: dustMat.uniforms.uOpacity },
    setAssemble: (a: number) => { assemble = clamp01(a) },
    getAssemble: () => assemble,
    setIgnite: (v: number) => { ignite = v },
    setIntensity: (v: number) => { intensity = v },
    setBounds,
    setPixelScale,
    update,
  }
}

export type ConstellationModel = ReturnType<typeof createVitapexConstellationModel>
