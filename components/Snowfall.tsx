'use client'

import { useEffect, useRef } from 'react'
import styles from './Snowfall.module.css'

// Add data-snow-surface to make any other element collect snow.
// Add data-snow-ignore to stop an element itself from collecting snow.
const SNOW = {
  minFlakes: 40,
  maxFlakes: 80,
  areaPerFlake: 18000,
  maxPileHeight: 8, // CSS pixels
  maxGroundHeight: 5,
  deposit: 3.2, // local height added by each landing flake
  meltRate: 0.045, // CSS pixels per second on visible surfaces
  groundPile: true,
  discoveryInterval: 400,
  geometryInterval: 100,
}

type Rect = { left: number; top: number; right: number; bottom: number }
type Kind = 'surface' | 'protect'

type Entry = {
  el: Element
  text: Text | null
  kind: Kind
  fixed: boolean
  radius: number
  radiusRight: number
}

type Region = Rect & { entry: Entry | null }

type Pile = { heights: Float32Array; width: number }

type Flake = {
  x: number
  y: number
  prevY: number
  size: number
  speed: number
  opacity: number
  sway: number
  swaySpeed: number
  phase: number
  rotation: number
  spin: number
  crystal: boolean
  age: number
}

const random = (min: number, max: number) => min + Math.random() * (max - min)

function createFlake(width: number, height: number, initial: boolean): Flake {
  const crystal = Math.random() < 0.45
  const depth = Math.random()
  const y = initial ? random(0, height) : random(-30, -15)
  return {
    x: random(0, width),
    y,
    prevY: y,
    size: crystal ? 4 + depth * 5 : 1 + depth * 2.2,
    speed: 15 + depth * 30,
    opacity: random(0.3, 0.85),
    sway: random(6, 22),
    swaySpeed: random(0.3, 0.8),
    phase: random(0, Math.PI * 2),
    rotation: random(0, Math.PI * 2),
    spin: random(-0.35, 0.35),
    crystal,
    age: initial ? 1 : 0,
  }
}

// Pre-rendered sprites keep each frame cheap and avoid per-flake shadow blur.
function createSprite(crystal: boolean, dark: boolean): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = 64
  sprite.height = 64
  const ctx = sprite.getContext('2d')
  if (!ctx) return sprite

  ctx.translate(32, 32)
  // White snow is nearly invisible on the light theme's pale background,
  // so give light-mode flakes a soft blue-gray edge.
  if (!dark) {
    ctx.shadowColor = 'rgba(51, 65, 105, 0.9)'
    ctx.shadowBlur = 5
  }

  if (crystal) {
    const trace = () => {
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 - Math.PI / 2
        const dx = Math.cos(angle)
        const dy = Math.sin(angle)
        ctx.moveTo(0, 0)
        ctx.lineTo(dx * 23, dy * 23)
        for (const side of [-1, 1]) {
          const branch = angle + side * (Math.PI / 3.6)
          ctx.moveTo(dx * 12, dy * 12)
          ctx.lineTo(dx * 12 + Math.cos(branch) * 9, dy * 12 + Math.sin(branch) * 9)
        }
      }
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    trace()
    if (!dark) {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.85)'
      ctx.lineWidth = 8
      ctx.stroke()
      ctx.shadowColor = 'transparent'
    }
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 5
    ctx.stroke()
  } else {
    if (!dark) {
      const edge = ctx.createRadialGradient(0, 0, 0, 0, 0, 28)
      edge.addColorStop(0, 'rgba(100, 116, 139, 0.85)')
      edge.addColorStop(0.55, 'rgba(100, 116, 139, 0.55)')
      edge.addColorStop(1, 'rgba(100, 116, 139, 0)')
      ctx.fillStyle = edge
      ctx.fillRect(-32, -32, 64, 64)
      ctx.shadowColor = 'transparent'
    }
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 26)
    glow.addColorStop(0, 'rgba(255, 255, 255, 1)')
    glow.addColorStop(0.4, 'rgba(255, 255, 255, 0.85)')
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(-32, -32, 64, 64)
  }
  return sprite
}


function visibleColor(color: string): boolean {
  return !!color && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)' && !/\/\s*0\)$/.test(color)
}

function roundedPath(ctx: CanvasRenderingContext2D, r: Rect, padding = 0) {
  const left = r.left - padding
  const top = r.top - padding
  const right = r.right + padding
  const bottom = r.bottom + padding
  const w = right - left
  const h = bottom - top
  if (w <= 0 || h <= 0) return
  const a = Math.min(h / 2, w / 2, (r as Region).entry?.radius ?? 0)
  const b = Math.min(h / 2, w / 2, (r as Region).entry?.radiusRight ?? 0)
  ctx.moveTo(left, bottom - a)
  ctx.lineTo(left, top + a)
  ctx.quadraticCurveTo(left, top, left + a, top)
  ctx.lineTo(right - b, top)
  ctx.quadraticCurveTo(right, top, right, top + b)
  ctx.lineTo(right, bottom - b)
  ctx.quadraticCurveTo(right, bottom, right - b, bottom)
  ctx.lineTo(left + a, bottom)
  ctx.quadraticCurveTo(left, bottom, left, bottom - a)
  ctx.closePath()
}

function cornerOffset(r: Region, x: number): number {
  const w = r.right - r.left
  const h = r.bottom - r.top
  const a = Math.min(r.entry?.radius ?? 0, w / 2, h / 2)
  const b = Math.min(r.entry?.radiusRight ?? 0, w / 2, h / 2)
  if (a > 0 && x < r.left + a) {
    const d = 1 - Math.max(0, x - r.left) / a
    return a - Math.sqrt(Math.max(0, 1 - d * d)) * a
  }
  if (b > 0 && x > r.right - b) {
    const d = 1 - Math.max(0, r.right - x) / b
    return b - Math.sqrt(Math.max(0, 1 - d * d)) * b
  }
  return 0
}

function pileValue(p: Pile, fraction: number): number {
  const n = p.heights.length
  const pos = Math.max(0, Math.min(n - 1, fraction * (n - 1)))
  const i = Math.floor(pos)
  const j = Math.min(n - 1, i + 1)
  return p.heights[i] + (p.heights[j] - p.heights[i]) * (pos - i)
}

function makePile(width: number): Pile {
  const count = Math.max(8, Math.min(160, Math.ceil(width / 8) + 1))
  return { heights: new Float32Array(count), width }
}

function deposit(p: Pile, fraction: number, amount: number, max: number) {
  const n = p.heights.length
  const center = Math.max(0, Math.min(1, fraction)) * (n - 1)
  const spacing = p.width / (n - 1)
  // Spread each flake across neighboring points for a soft, uneven drift.
  const spread = Math.max(22, spacing * 1.5)
  for (let i = 0; i < n; i++) {
    const distance = (i - center) * spacing
    if (Math.abs(distance) > spread * 2.5) continue
    const weight = Math.exp(-(distance * distance) / (2 * spread * spread))
    const room = Math.max(0, 1 - p.heights[i] / max)
    p.heights[i] = Math.min(max, p.heights[i] + amount * weight * (0.35 + 0.65 * room))
  }
}

function melt(p: Pile, dt: number) {
  const h = p.heights
  const delta = SNOW.meltRate * dt
  for (let i = 0; i < h.length; i++) {
    if (h[i] > 0) h[i] = Math.max(0, h[i] - delta)
  }
}

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let flakes: Flake[] = []
    let frame: number | null = null
    let lastTime: number | null = null
    let entries: Entry[] = []
    let surfaces: Region[] = []
    let protectedRegions: Region[] = []
    let piles = new Map<Element, Pile>()
    let ground = makePile(window.innerWidth)
    let discoveryDirty = true
    let geometryDirty = true
    let lastDiscovery = -Infinity
    let lastGeometry = -Infinity
    let measuredScrollX = 0
    let measuredScrollY = 0
    let settleUntil = 0
    let observed = new Set<Element>()
    let protectedOwners = new Set<Element>()
    let dark = document.documentElement.classList.contains('dark')
    let sprites = {
      crystal: createSprite(true, dark),
      dot: createSprite(false, dark),
    }
    const range = document.createRange()

    const active = () => !document.hidden && !motion.matches
    const stop = () => {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      lastTime = null
    }

    const invalidateLayout = () => {
      discoveryDirty = true
      geometryDirty = true
    }

    const resizeObserver = new ResizeObserver(() => {
      geometryDirty = true
      // Resizing can also reveal previously hidden content or change breakpoints.
      discoveryDirty = true
    })
    const intersectionObserver = new IntersectionObserver(() => {
      geometryDirty = true
    }, { rootMargin: '40px' })

    // Walk only the outer content: skip the interiors of cards and SVG drawings.
    const discover = () => {
      const next: Entry[] = []
      const fixedCache = new Map<Element, boolean>()

      const isFixed = (el: Element): boolean => {
        if (el === document.body || el === document.documentElement) return false
        const cached = fixedCache.get(el)
        if (cached !== undefined) return cached
        const position = getComputedStyle(el).position
        const result = position === 'fixed' || position === 'sticky' ||
          (el.parentElement ? isFixed(el.parentElement) : false)
        fixedCache.set(el, result)
        return result
      }

      const add = (el: Element, kind: Kind, style?: CSSStyleDeclaration, fixed = false) => {
        const radius = style ? parseFloat(style.borderTopLeftRadius) || 0 : 0
        const radiusRight = style ? parseFloat(style.borderTopRightRadius) || 0 : 0
        next.push({ el, text: null, kind, fixed: fixed || isFixed(el), radius, radiusRight })
      }

      const walk = (el: Element) => {
        if (el === canvas) return
        const tag = el.tagName.toLowerCase()
        if (['script', 'style', 'noscript', 'template', 'link', 'meta'].includes(tag)) return

        const ignored = el.hasAttribute('data-snow-ignore')
        const explicit = el.hasAttribute('data-snow-surface')
        const style = getComputedStyle(el)
        if (style.display === 'none') return

        if (tag === 'nav') {
          add(el, 'protect', style, true)
          return
        }

        // Decorative background fields remain open to falling snow.
        if (tag === 'canvas' && el.getAttribute('aria-hidden') === 'true' &&
            style.pointerEvents === 'none' && !explicit) return

        const html = el instanceof HTMLElement
        let box = explicit
        if (!box && !ignored && html && el !== document.body && tag !== 'main' && el !== document.documentElement) {
          const border = (side: 'Top' | 'Right' | 'Bottom' | 'Left') =>
            parseFloat(style[`border${side}Width`]) > 0 &&
            style[`border${side}Style`] !== 'none' &&
            style[`border${side}Style`] !== 'hidden' &&
            visibleColor(style[`border${side}Color`])
          const bordered = border('Top') && border('Left') && border('Right') && border('Bottom')
          const filled = visibleColor(style.backgroundColor) || style.backgroundImage !== 'none'
          const rounded = (parseFloat(style.borderTopLeftRadius) || 0) > 0
          box = (bordered || (filled && rounded)) && style.display !== 'contents'
        }

        const media = ['img', 'video', 'canvas', 'iframe', 'svg', 'object', 'embed'].includes(tag)
        const control = ['input', 'textarea', 'select'].includes(tag)
        if (!ignored && (box || media || control)) {
          const r = el.getBoundingClientRect()
          // Hidden elements stay tracked so they can appear without a DOM insertion.
          const largeEnough = r.width >= 56 && r.height >= 24
          // Unframed SVG drawings have no physical top edge; keep them clear
          // without drawing a snow line in the empty space above them.
          const hiddenInitially = r.width === 0 && r.height === 0
          const collects = explicit || (tag !== 'svg' && (largeEnough || (hiddenInitially && (box || media))));
          add(el, collects ? 'surface' : 'protect', style, false)
          return
        }

        if (tag === 'svg') return

        for (const child of Array.from(el.childNodes)) {
          if (child.nodeType === Node.ELEMENT_NODE) {
            walk(child as Element)
          } else if (child.nodeType === Node.TEXT_NODE && child.textContent?.trim()) {
            if (style.visibility !== 'hidden') {
              next.push({
                el, text: child as Text, kind: 'protect',
                fixed: isFixed(el), radius: 2, radiusRight: 2,
              })
            }
          }
        }
      }
      walk(document.body)
      entries = next
      protectedOwners = new Set(next.filter(e => !e.text).map(e => e.el))

      const current = new Set<Element>([document.body])
      for (const entry of entries) {
        if (!entry.text) current.add(entry.el)
      }
      for (const el of Array.from(observed)) {
        if (!current.has(el)) {
          resizeObserver.unobserve(el)
          intersectionObserver.unobserve(el)
        }
      }
      for (const el of Array.from(current)) {
        if (!observed.has(el)) {
          resizeObserver.observe(el)
          if (el !== document.body) intersectionObserver.observe(el)
        }
      }
      observed = current
      for (const el of Array.from(piles.keys())) {
        if (!el.isConnected) piles.delete(el)
      }
    }

    // All geometry reads happen before the frame writes to the canvas.
    const measure = (now: number) => {
      if (discoveryDirty && now - lastDiscovery >= SNOW.discoveryInterval) {
        discover()
        discoveryDirty = false
        geometryDirty = true
        lastDiscovery = now
      }

      const sx = window.scrollX
      const sy = window.scrollY
      const settling = now < settleUntil
      if ((geometryDirty || settling) &&
          (now - lastGeometry >= SNOW.geometryInterval || lastGeometry === -Infinity)) {
        const nextSurfaces: Region[] = []
        const nextProtected: Region[] = []
        for (const entry of entries) {
          if (!entry.el.isConnected) continue
          if (entry.text) {
            range.selectNodeContents(entry.text)
            const rects = range.getClientRects()
            for (let i = 0; i < rects.length; i++) {
              const r = rects[i]
              if (r.width <= 0 || r.height <= 0) continue
              nextProtected.push({
                left: r.left - 3, top: r.top - 3,
                right: r.right + 3, bottom: r.bottom + 3, entry,
              })
            }
            continue
          }
          const r = entry.el.getBoundingClientRect()
          if (r.width <= 0 || r.height <= 0) continue
          const region: Region = {
            left: r.left, top: r.top, right: r.right, bottom: r.bottom, entry,
          }
          nextProtected.push(region)
          if (!entry.fixed && entry.kind === 'surface') nextSurfaces.push(region)
          if (r.width < 56 || r.height < 24) continue
          let p = piles.get(entry.el)
          if (p && Math.abs(p.width - r.width) > 1) {
            const resized = makePile(r.width)
            for (let i = 0; i < resized.heights.length; i++) {
              resized.heights[i] = pileValue(p, i / (resized.heights.length - 1))
            }
            p = resized
            piles.set(entry.el, p)
          }
        }
        surfaces = nextSurfaces.sort((a, b) => a.top - b.top)
        protectedRegions = nextProtected
        measuredScrollX = sx
        measuredScrollY = sy
        geometryDirty = false
        lastGeometry = now
      } else if (sx !== measuredScrollX || sy !== measuredScrollY) {
        const dx = sx - measuredScrollX
        const dy = sy - measuredScrollY
        for (const r of protectedRegions) {
          if (r.entry?.fixed) continue
          r.left -= dx
          r.right -= dx
          r.top -= dy
          r.bottom -= dy
        }
        measuredScrollX = sx
        measuredScrollY = sy
      }
    }

    const nearViewport = (r: Rect) =>
      r.right >= -20 && r.left <= width + 20 && r.bottom >= -20 && r.top <= height + 20

    const edgeY = (r: Region, x: number) => {
      const p = piles.get(r.entry!.el)
      const h = p ? pileValue(p, (x - r.left) / Math.max(1, r.right - r.left)) : 0
      return r.top + cornerOffset(r, x) - h
    }

    const drawPile = (p: Pile, r: Region, max: number) => {
      const left = Math.max(r.left, -10)
      const right = Math.min(r.right, width + 10)
      if (right <= left || r.top < -max - 20 || r.top > height + 20) return
      let any = false
      for (let i = 0; i < p.heights.length; i++) {
        if (p.heights[i] > 0.05) { any = true; break }
      }
      if (!any) return

      const steps = p.heights.length
      const w = r.right - r.left
      const inset = Math.min(3, w * 0.03)
      const start = left + inset
      const end = right - inset
      if (end <= start) return
      const count = Math.max(2, Math.min(steps * 2, Math.ceil((end - start) / 5)))
      const top: [number, number][] = []
      const base: [number, number][] = []
      for (let i = 0; i <= count; i++) {
        const x = start + (end - start) * i / count
        const f = (x - r.left) / w
        const h = pileValue(p, f)
        const taper = Math.min(1, (x - start) / 8, (end - x) / 8)
        const y = r.top + cornerOffset(r, x)
        base.push([x, y])
        top.push([x, y - Math.min(max, h) * Math.max(0, taper)])
      }
      ctx.beginPath()
      ctx.moveTo(top[0][0], top[0][1])
      for (let i = 1; i < top.length - 1; i++) {
        const mx = (top[i][0] + top[i + 1][0]) / 2
        const my = (top[i][1] + top[i + 1][1]) / 2
        ctx.quadraticCurveTo(top[i][0], top[i][1], mx, my)
      }
      ctx.lineTo(top[top.length - 1][0], top[top.length - 1][1])
      for (let i = base.length - 1; i >= 0; i--) ctx.lineTo(base[i][0], base[i][1] + 0.5)
      ctx.closePath()
      ctx.fillStyle = dark ? 'rgba(242, 247, 255, 0.92)' : 'rgba(226, 236, 248, 0.98)'
      ctx.strokeStyle = dark ? 'rgba(220, 232, 255, 0.45)' : 'rgba(100, 116, 139, 0.65)'
      ctx.lineWidth = dark ? 0.6 : 1
      ctx.lineJoin = 'round'
      ctx.fill()
      ctx.stroke()
    }

    const groundRegion = (): Region => ({ left: 0, top: height, right: width, bottom: height + 1, entry: null })

    const draw = () => {
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        const half = f.crystal ? f.size * 1.3 : f.size * 1.4
        const x = f.x + Math.sin(f.phase) * f.sway
        ctx.globalAlpha = f.opacity * Math.min(1, f.age / 0.35)
        if (f.crystal) {
          ctx.save()
          ctx.translate(x, f.y)
          ctx.rotate(f.rotation)
          ctx.drawImage(sprites.crystal, -half, -half, half * 2, half * 2)
          ctx.restore()
        } else {
          ctx.drawImage(sprites.dot, x - half, f.y - half, half * 2, half * 2)
        }
      }
      ctx.globalAlpha = 1
      for (const r of surfaces) {
        if (!nearViewport(r)) continue
        const p = piles.get(r.entry!.el)
        if (p) drawPile(p, r, SNOW.maxPileHeight)
      }
      if (SNOW.groundPile) drawPile(ground, groundRegion(), SNOW.maxGroundHeight)

      // Remove every flake and snow cap from the interiors of readable content.
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = '#000'
      ctx.beginPath()
      for (const r of protectedRegions) {
        if (nearViewport(r)) roundedPath(ctx, r)
      }
      ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
    }

    const inside = (r: Rect, x: number, y: number, pad = 0) =>
      x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad

    const recycle = (below?: Region): Flake => {
      const f = createFlake(width, height, false)
      if (below) {
        // Continue the snowfall beneath the box without crossing its interior.
        const candidates = [
          { x: random(Math.max(0, below.left), Math.min(width, Math.max(0, below.right))), y: below.bottom + 16 },
        ]
        if (Math.random() < 0.5) {
          candidates.unshift({ x: random(0, width), y: random(0, height) })
        }
        for (const c of candidates) {
          const x = Math.max(0, Math.min(width, c.x))
          if (c.y >= height - 20) continue
          const renderedX = x + Math.sin(f.phase) * f.sway
          if (!protectedRegions.some(r => nearViewport(r) && inside(r, renderedX, c.y, 14))) {
            f.x = x
            f.y = c.y
            f.prevY = c.y
            break
          }
        }
      }
      return f
    }

    const advance = (dt: number) => {
      const visibleSurfaces = surfaces.filter(nearViewport)
      const visibleProtected = protectedRegions.filter(nearViewport)
      for (const r of visibleSurfaces) {
        const p = piles.get(r.entry!.el)
        if (p) melt(p, dt)
      }
      melt(ground, dt)

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.age += dt
        f.prevY = f.y
        f.y += f.speed * dt
        f.phase += f.swaySpeed * dt
        f.rotation += f.spin * dt
        const x = f.x + Math.sin(f.phase) * f.sway
        const half = f.crystal ? f.size * 1.3 : f.size * 1.4

        let landed: Region | null = null
        for (const r of visibleSurfaces) {
          if (x < r.left || x > r.right) continue
          const top = edgeY(r, x)
          // The lower edge of the sprite meets the top of the accumulating snow.
          const contact = f.crystal ? half * 0.7 : Math.min(half, f.size)
          if (f.prevY + contact <= top + 2 && f.y + contact >= top) {
            landed = r
            break
          }
        }

        if (landed) {
          const el = landed.entry!.el
          let p = piles.get(el)
          if (!p) {
            p = makePile(landed.right - landed.left)
            piles.set(el, p)
          }
          const fraction = (x - landed.left) / Math.max(1, landed.right - landed.left)
          deposit(p, fraction, SNOW.deposit * (f.crystal ? 1.2 : 0.85), SNOW.maxPileHeight)
          flakes[i] = recycle(landed)
          continue
        }

        // Scrolling or sideways drift can put a flake inside content.
        const covered = visibleProtected.find(r => inside(r, x, f.y))
        if (covered) {
          if (covered.entry && !covered.entry.text && covered.entry.kind === 'surface') {
            flakes[i] = recycle(covered)
            continue
          }
          // Standalone text is masked while flakes pass behind it.
        }

        if (SNOW.groundPile && f.y >= height - pileValue(ground, x / Math.max(1, width))) {
          deposit(ground, x / Math.max(1, width), SNOW.deposit * 0.65, SNOW.maxGroundHeight)
          flakes[i] = createFlake(width, height, false)
        } else if (f.y > height + 30) {
          flakes[i] = createFlake(width, height, false)
        }
      }
    }

    const tick = (now: number) => {
      frame = null
      if (!active()) {
        lastTime = null
        return
      }
      const dt = lastTime === null ? 0 : Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      measure(now)
      advance(dt)
      draw()
      frame = requestAnimationFrame(tick)
    }

    const sync = () => {
      if (motion.matches) {
        stop()
        ctx.clearRect(0, 0, width, height)
      } else if (document.hidden) {
        stop()
      } else if (frame === null) {
        lastTime = null
        invalidateLayout()
        lastDiscovery = -Infinity
        lastGeometry = -Infinity
        frame = requestAnimationFrame(tick)
      }
    }

    const resize = () => {
      // clientWidth excludes the vertical scrollbar, matching the fixed canvas.
      const nextWidth = document.documentElement.clientWidth || window.innerWidth
      const nextHeight = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      for (const f of flakes) {
        if (width > 0) f.x *= nextWidth / width
        if (height > 0) {
          f.y *= nextHeight / height
          f.prevY = f.y
        }
      }
      width = nextWidth
      height = nextHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ground = makePile(width)

      const area = width * height
      const count = Math.round(Math.min(SNOW.maxFlakes, Math.max(SNOW.minFlakes, area / SNOW.areaPerFlake)))
      if (flakes.length > count) flakes.length = count
      while (flakes.length < count) flakes.push(createFlake(width, height, true))

      invalidateLayout()
      lastDiscovery = -Infinity
      lastGeometry = -Infinity
      if (!active()) {
        if (motion.matches) ctx.clearRect(0, 0, width, height)
        return
      }
      measure(performance.now())
      draw()
    }

    const onScroll = (event: Event) => {
      // Window scrolling is handled by translating cached coordinates.
      // Scrolling an inner panel requires fresh measurements.
      if (event.target !== document && event.target !== window) geometryDirty = true
    }

    const trackMotion = (event?: Event) => {
      if (event instanceof TransitionEvent && event.propertyName !== 'transform' &&
          event.propertyName !== 'translate' && event.propertyName !== 'rotate' &&
          event.propertyName !== 'scale') return
      settleUntil = performance.now() + 900
      geometryDirty = true
    }

    const onPointer = (event: Event) => {
      const target = event.target
      if (target instanceof Element && target.closest('.card-tilt')) trackMotion()
    }

    const mutationObserver = new MutationObserver(records => {
      const coveredAncestorCache = new Map<Element, boolean>()
      for (const record of records) {
        const target = record.target.nodeType === Node.ELEMENT_NODE
          ? record.target as Element
          : record.target.parentElement
        if (!target || target === canvas) continue
        if (target === document.documentElement) {
          const nextDark = document.documentElement.classList.contains('dark')
          if (nextDark !== dark) {
            dark = nextDark
            sprites = {
              crystal: createSprite(true, dark),
              dot: createSprite(false, dark),
            }
            discoveryDirty = true
          }
          continue
        }
        // SVG internals and text already covered by a protected parent don't
        // change which outer elements collect snow.
        if (target.closest('svg') && target.tagName.toLowerCase() !== 'svg') continue

        const parent = target.parentElement
        let covered = false
        if (parent) {
          covered = protectedOwners.has(parent)
          if (!covered && coveredAncestorCache.has(parent)) covered = coveredAncestorCache.get(parent)!
          else if (!covered) {
            for (let p: Element | null = parent; p && p !== document.body; p = p.parentElement) {
              if (protectedOwners.has(p)) { covered = true; break }
            }
            coveredAncestorCache.set(parent, covered)
          }
        }
        if (covered) continue

        if (record.type === 'characterData') {
          geometryDirty = true
          continue
        }
        if (record.type === 'attributes') {
          geometryDirty = true
          if (record.attributeName === 'class' || record.attributeName === 'hidden' ||
              record.attributeName === 'data-snow-surface' || record.attributeName === 'data-snow-ignore') {
            discoveryDirty = true
          }
          continue
        }
        discoveryDirty = true
        geometryDirty = true
      }
    })

    const onLoad = () => invalidateLayout()
    resize()
    sync()
    window.addEventListener('resize', resize)
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    document.addEventListener('visibilitychange', sync)
    document.addEventListener('pointerover', onPointer, { passive: true })
    document.addEventListener('pointerout', onPointer, { passive: true })
    document.addEventListener('transitionrun', trackMotion)
    document.addEventListener('animationstart', trackMotion)
    document.addEventListener('animationend', trackMotion)
    document.addEventListener('load', onLoad, true)
    document.fonts?.ready.then(() => { invalidateLayout() })
    motion.addEventListener('change', sync)
    mutationObserver.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'open', 'data-snow-surface', 'data-snow-ignore'],
    })

    return () => {
      stop()
      window.removeEventListener('resize', resize)
      document.removeEventListener('scroll', onScroll, true)
      document.removeEventListener('visibilitychange', sync)
      document.removeEventListener('pointerover', onPointer)
      document.removeEventListener('pointerout', onPointer)
      document.removeEventListener('transitionrun', trackMotion)
      document.removeEventListener('animationstart', trackMotion)
      document.removeEventListener('animationend', trackMotion)
      document.removeEventListener('load', onLoad, true)
      motion.removeEventListener('change', sync)
      mutationObserver.disconnect()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      piles = new Map()
    }
  }, [])

  return <canvas ref={canvasRef} className={styles.snow} aria-hidden="true" data-snowfall="" />
}
