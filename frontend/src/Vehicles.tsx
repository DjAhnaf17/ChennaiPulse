import { useEffect, useRef, useState } from 'react'
import { fleet } from './components/Fleet'
import { modes } from './atlas'

export default function Vehicles({ mode, fail }: { mode: number; fail: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [angle, rotate] = useState(33)
  const [assets, set] = useState<ReturnType<typeof fleet>>()
  useEffect(() => {
    const canvas = ref.current!
    try {
      const instance = fleet(canvas)
      set(instance)
      canvas.addEventListener('webglcontextlost', fail)
      return () => {
        canvas.removeEventListener('webglcontextlost', fail)
        instance.dispose()
      }
    } catch {
      fail()
    }
  }, [])
  useEffect(() => {
    const canvas = ref.current!
    if (!assets) return
    const render = () =>
      assets.draw(
        modes[mode] as 'All' | 'Auto' | 'Cab',
        angle,
        Math.round(canvas.clientWidth * 1.5),
        Math.round(canvas.clientHeight * 1.5),
      )
    const observer = new ResizeObserver(render)
    observer.observe(canvas)
    render()
    return () => observer.disconnect()
  }, [assets, angle, mode])
  return (
    <div className="vehicleView">
      <canvas ref={ref} />
      <label>
        Rotate models
        <input
          type="range"
          min="-180"
          max="180"
          value={angle}
          onChange={(e) => rotate(+e.target.value)}
        />
      </label>
    </div>
  )
}
