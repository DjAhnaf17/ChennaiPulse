import { useEffect, useRef } from 'react'
import * as T from 'three'
import { cellToLatLng, latLngToCell } from 'h3-js'
import { transfer, type Row } from './atlas'

export type CityProps = {
  rows: Row[]
  wet: boolean
  diff: boolean
  selected: number
  pick: (i: number) => void
  progress: () => number
  fail: () => void
  hover: (i: number) => void
}
const hub = [0, 1, 2, 3, 5, 9, 4, 10, 8, 12, 0, 7, 6, 11, 3, 13, 2, 8, 14, 10]
export default function City(props: CityProps) {
  const root = useRef<HTMLDivElement>(null),
    latest = useRef(props)
  latest.current = props
  useEffect(() => {
    const el = root.current!,
      cfg = latest.current
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      cfg.fail()
      return
    }
    const canvas = renderer.domElement
    el.prepend(canvas)
    canvas.addEventListener('webglcontextlost', cfg.fail)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-13, 13, 13, -13, 0.1, 150)
    const V = T.Vector3
    const pts = cfg.rows.map(({ cell }) => {
      const [y, x] = cellToLatLng(cell)
      return new V((x - 80.21) * 98, 0, (13 - y) * 100)
    })
    const time = { value: 0 },
      wet = { value: 0 },
      flow = { value: 0.5 }
    const plane = new T.Mesh(
      new T.PlaneGeometry(27, 24),
      new T.ShaderMaterial({
        uniforms: { time, wet },
        vertexShader:
          'varying vec2 v; void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform float time,wet;
   void main(){
    float d=v.x-5.2-.32*v.y-.42*sin(.81*v.y);
    float coast=smoothstep(-.04,.04,d);
    float rings=pow(.5+.5*cos(9.*d-time*1.4),16.)*exp(-abs(d)*.32);
    vec2 grid=abs(fract(v*2.)-.5);
    float roads=smoothstep(.475,.5,max(grid.x,grid.y));
    vec2 p=fract(v*1.7)-.5;
    float ripple=pow(.5+.5*cos(32.*length(p)-time*6.),16.)*(1.-smoothstep(.1,.45,length(p)));
    vec3 land=vec3(.126,.144,.15)+roads*.035+wet*ripple*.12;
    vec3 sea=vec3(.055,.088,.13)+vec3(.07,.14,.22)*exp(-abs(d)*.33)+rings*.16;
    gl_FragColor=vec4(mix(land,sea,coast)+.35*exp(-abs(d)*22.),1.);
   }`,
      }),
    )
    plane.rotation.x = -Math.PI / 2
    scene.add(plane)
    const slab = new T.Mesh(
      new T.BoxGeometry(27, 0.65, 24),
      new T.MeshBasicMaterial({ color: 0x171b1f }),
    )
    slab.position.y = -0.34
    scene.add(slab)
    scene.add(new T.HemisphereLight(0xffffff, 0x526477, 1.65))
    const light = new T.DirectionalLight(0xfff2dd, 2)
    light.position.set(-7, 9, 4)
    scene.add(light)
    const dummy = new T.Object3D(),
      color = new T.Color()
    const blocks = new T.InstancedMesh(
      new T.BoxGeometry(0.33, 1, 0.32),
      new T.MeshStandardMaterial({ color: 0x363d40 }),
      2400,
    )
    let n = 0
    for (let j = 0; j < 2400; j++) {
      const x = (j % 50) * 0.5 - 13,
        z = Math.floor(j / 50) * 0.5 - 11.75
      if (
        x > 4.8 - 0.32 * z + 0.42 * Math.sin(0.81 * z) ||
        pts.some((p) => Math.hypot(x - p.x, z - p.z) < 0.8)
      )
        continue
      const h = 0.035 + 0.33 * Math.pow(Math.sin(j * 147.7), 8)
      dummy.position.set(x, h / 2, z)
      dummy.scale.set(1, h, 1)
      dummy.updateMatrix()
      blocks.setMatrixAt(n++, dummy.matrix)
    }
    blocks.count = n
    scene.add(blocks)
    const towers = new T.InstancedMesh(
      new T.CylinderGeometry(0.57, 0.57, 1, 6),
      new T.MeshStandardMaterial({ emissive: 0x26120b }),
      15,
    )
    towers.frustumCulled = false
    scene.add(towers)
    const lines: number[] = [],
      routes: number[] = [],
      ends: number[] = [],
      phases: number[] = []
    hub.slice(1).forEach((b, j) => {
      const a = pts[hub[j]],
        c = pts[b]
      lines.push(a.x, 0.25, a.z, c.x, 0.25, c.z)
      for (let k = 0; k < 26; k++) {
        routes.push(...a.toArray())
        ends.push(...c.toArray())
        phases.push((k + j * 0.43) / 26)
      }
    })
    const geometry = (v: number[]) =>
      new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3))
    scene.add(new T.LineSegments(geometry(lines), new T.LineBasicMaterial({ color: 0x969184 })))
    const arcIntensity = new T.BufferAttribute(new Float32Array(phases.length), 1)
    const arcs = geometry(routes).setAttribute('demand', arcIntensity)
    arcs.setAttribute('dest', new T.Float32BufferAttribute(ends, 3))
    arcs.setAttribute('phase', new T.Float32BufferAttribute(phases, 1))
    scene.add(
      new T.Points(
        arcs,
        new T.ShaderMaterial({
          uniforms: { time, flow },
          vertexShader: `uniform float time,flow;attribute float demand;attribute vec3 dest;attribute float phase;
      void main(){float t=fract(phase+time*(.08+.17*demand));vec3 p=mix(position,dest,t);
      p.y=.35+sin(t*3.14159)*length(dest-position)*.18;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=3.;if(fract(phase*79.)>demand)gl_Position=vec4(2.,2.,2.,1.);}`,
          fragmentShader: 'void main(){gl_FragColor=vec4(1.,.72,.31,1.);}',
        }),
      ),
    )
    const rain: number[] = []
    for (let j = 0; j < 1250; j++) {
      const hash = (v: number) => {
        const h = Math.sin(v * 137.34) * 42613.135
        return h - Math.floor(h)
      }
      const x = hash(j + 1) * 26 - 12,
        y = hash(j + 1331) * 11,
        z = hash(j + 2751) * 23 - 11.5
      rain.push(x, y, z, x, y, z)
    }
    const drops = new T.LineSegments(
      geometry(rain),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time, wet },
        vertexShader: `uniform float time;void main(){float k=float(gl_VertexID%2);float y=mod(position.y-time*10.,11.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x-.3*y+k*.12,y-k*.4,position.z,1.);}`,
        fragmentShader: 'uniform float wet;void main(){gl_FragColor=vec4(.35,.61,1.,.55*wet);}',
      }),
    )
    drops.frustumCulled = false
    scene.add(drops)
    const arrow = new T.ArrowHelper(new V(1, 0, 0), new V(), 3, 0xffffff)
    scene.add(arrow)
    let width = 0,
      height = 0,
      frame = 0,
      last = 0,
      over = -1,
      slow = 0,
      seen = true
    const heights = pts.map(() => 0),
      speed = heights.slice(),
      pointer = new T.Vector2(),
      ray = new T.Raycaster()
    const ro = new ResizeObserver(() => {
      previous = undefined
      width = el.clientWidth
      height = el.clientHeight
      renderer.setPixelRatio(Math.min(1.75, devicePixelRatio))
      renderer.setSize(width, height)
    })
    ro.observe(el)
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
    })
    io.observe(el)
    function probe(e: PointerEvent | MouseEvent) {
      const rect = canvas.getBoundingClientRect()
      pointer.set(((e.clientX - rect.left) / width) * 2 - 1, 1 - ((e.clientY - rect.top) / height) * 2)
      ray.setFromCamera(pointer, camera)
      const hit = ray.intersectObject(towers)[0]?.instanceId ?? -1
      if (hit !== over) {
        over = hit
        latest.current.hover(hit)
      }
      const p = ray.intersectObject(plane)[0]?.point
      if (p) {
        const lat = 13 - p.z / 100,
          lon = 80.21 + p.x / 98
        el.querySelector('output')!.textContent =
          lat.toFixed(4) + '° N  ' + lon.toFixed(4) + '° E / ' + latLngToCell(lat, lon, 8)
      }
      return hit
    }
    canvas.onpointermove = probe
    canvas.onpointerleave = () => {
      over = -1
      latest.current.hover(-1)
    }
    canvas.onclick = (e) => latest.current.pick(probe(e))
    const target = new V(),
      point = new V(),
      dummyColor = new T.Color()
    let previous: CityProps | undefined
    function tick(now: number) {
      frame = requestAnimationFrame(tick)
      if (!seen || !width || !height) return
      if (
        reduced &&
        previous === latest.current &&
        canvas.width === Math.floor(width * renderer.getPixelRatio())
      )
        return
      previous = latest.current
      const dt = Math.min(0.04, (now - last) / 1000)
      if (last && now - last > 95 && !document.hidden) slow++
      else slow = Math.max(0, slow - 1)
      if (slow > 55) {
        cfg.fail()
        return
      }
      last = now
      const { rows, selected, diff, progress, wet: rainOn } = latest.current
      const s = reduced ? 0 : progress() * 3,
        near = Math.max(0, 1 - Math.abs(s - 1)),
        top = Math.max(0, 1 - Math.abs(s - 2))
      const tilt = 0.82 - 0.8 * top + 0.22 * near
      target
        .copy(pts[2])
        .lerp(pts[0], Math.min(1, Math.max(0, s - 1) * 2))
        .multiplyScalar(near)
      camera.position
        .set(-6 * (1 - top) + (reduced ? 0 : pointer.x), 35 * Math.cos(tilt), 35 * Math.sin(tilt))
        .add(target)
      camera.lookAt(target)
      const half = Math.max(12.7, (13 * width) / height) * (1 - 0.58 * near)
      camera.right = half
      camera.left = -half
      camera.top = (half * height) / width
      camera.bottom = -camera.top
      camera.updateProjectionMatrix()
      wet.value += (+rainOn - wet.value) * (reduced ? 1 : dt * 5)
      drops.visible = wet.value > 0.01 && !reduced
      for (let i = 0; i < hub.length - 1; i++) {
        const intensity = Math.min(1, (rows[hub[i]].value + rows[hub[i + 1]].value) / 170)
        const k = i * 26
        arcIntensity.array.fill(
          arcIntensity.getX(k) + (intensity - arcIntensity.getX(k)) * (reduced ? 1 : dt * 6),
          k,
          k + 26,
        )
      }
      arcIntensity.needsUpdate = true
      time.value += reduced ? 0 : dt
      rows.forEach((r, i) => {
        const h = 0.27 + Math.min(6, diff ? Math.abs(r.delta) * 0.13 : r.value * 0.046)
        speed[i] += (125 * (h - heights[i]) - 20 * speed[i]) * dt
        heights[i] = reduced ? h : heights[i] + dt * speed[i]
        dummy.position.copy(pts[i])
        dummy.position.y = heights[i] / 2
        dummy.scale.set(1, heights[i], 1)
        dummy.updateMatrix()
        towers.setMatrixAt(i, dummy.matrix)
        color.set(
          i === selected || i === over
            ? 0xffffff
            : diff
              ? r.delta < 0
                ? 0x4b89dc
                : r.delta === 0
                  ? 0x666666
                  : 0xff4d2d
              : rainOn
                ? 0x4b89dc
                : 0xff4d2d,
        )
        towers.getColorAt(i, dummyColor)
        dummyColor.lerp(
          color.multiplyScalar(0.45 + heights[i] * 0.21),
          reduced ? 1 : Math.min(1, dt * 10),
        )
        towers.setColorAt(i, dummyColor)
      })
      towers.instanceMatrix.needsUpdate = true
      towers.instanceColor!.needsUpdate = true
      towers.computeBoundingSphere()
      const route = transfer(rows)
      arrow.visible = !!route && diff
      if (route && diff) {
        const a = pts[route.from.idx],
          b = pts[route.to.idx],
          dir = point.subVectors(b, a)
        arrow.position.copy(a)
        arrow.position.y = 3.2
        arrow.setLength(dir.length() * (reduced ? 1 : 0.7 + 0.3 * Math.sin(time.value * 3)), 0.8, 0.55)
        arrow.setDirection(dir.normalize())
      }
      renderer.render(scene, camera)
      const labels = el.parentElement!.querySelectorAll<HTMLElement>('[data-id]')
      for (const label of labels) {
        const i = Number(label.dataset.id)
        point.copy(pts[i])
        point.y = heights[i]
        point.project(camera)
        label.hidden = point.x < -1 || point.x > 1 || point.y < -1 || point.y > 1
        label.style.left =
          Math.max(6, Math.min(width - label.offsetWidth - 6, ((point.x + 1) * width) / 2)) + 'px'
        label.style.top =
          Math.max(
            5,
            Math.min(
              height - label.offsetHeight - 6,
              ((1 - point.y) * height) / 2 - label.offsetHeight - 6,
            ),
          ) + 'px'
      }
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      ro.disconnect()
      canvas.removeEventListener('webglcontextlost', cfg.fail)
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
          o.geometry.dispose()
          o.material.dispose()
          if (o instanceof T.InstancedMesh) o.dispose()
        }
      })
      renderer.dispose()
      canvas.remove()
    }
  }, [])
  return (
    <div ref={root} className="web">
      <output>CHENNAI / H3 RES. 08</output>
      {props.rows.map(
        (r, i) =>
          [0, 2, 5, 9, 10, 12].includes(i) && (
            <span key={i} data-id={i}>
              {r.name}
            </span>
          ),
      )}
    </div>
  )
}
