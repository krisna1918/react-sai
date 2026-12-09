import { useEffect, useRef } from 'react'

function StarField() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf
    let stars = []
    let w, h

    const spawn = () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: (Math.random() * 1.4 + 0.4) * devicePixelRatio,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 1.5 + 0.5,
      base: Math.random() * 0.5 + 0.5,
    })

    const init = () => {
      stars = Array.from({ length: 180 }, spawn)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = canvas.width = rect.width * devicePixelRatio
      h = canvas.height = rect.height * devicePixelRatio
      init()
    }

    const tick = (t) => {
      // night sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#0b1026')
      grad.addColorStop(1, '#1b2350')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      // a few brighter "hero" stars with cross glow
      for (const s of stars) {
        const twinkle = s.base + Math.sin(t * 0.001 * s.speed + s.phase) * 0.5
        const alpha = Math.max(0.05, twinkle)
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
        ctx.fill()

        if (s.r > 1.6 * devicePixelRatio) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.35})`
          ctx.lineWidth = devicePixelRatio * 0.6
          const len = s.r * 4
          ctx.beginPath()
          ctx.moveTo(s.x - len, s.y)
          ctx.lineTo(s.x + len, s.y)
          ctx.moveTo(s.x, s.y - len)
          ctx.lineTo(s.x, s.y + len)
          ctx.stroke()
        }
      }

      raf = requestAnimationFrame(tick)
    }

    resize()
    tick(0)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="stars" />
}

export default StarField
