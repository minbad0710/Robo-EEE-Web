// Interactive 3D robot (drag to rotate, scroll to zoom), with the static photo as poster and fallback.
// Galaxea R1 model: https://github.com/userguide-galaxea/robot_descriptions (r1_description/, commit 72008ea9);
// the repo has no licence, so permission from Galaxea is needed before public use.
//
// The 3D part (RobotViewerCanvas, three.js) is a separate chunk, loaded only when the viewer is about to scroll
// into view. Until it's ready, and whenever WebGL is missing or loading fails, the photo shows instead, so the
// box is never empty.

import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import type { RobotModel } from '../../data/robots'

const RobotViewerCanvas = lazy(() => import('./RobotViewerCanvas'))

type RobotViewerProps = {
  model: RobotModel
  fallbackImage: { src: string; alt: string }
}

class ErrorBoundary extends Component<{ onError: (error: unknown) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function RobotViewer({ model, fallbackImage }: RobotViewerProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  // near: about to scroll into view (start loading); visible: on screen (keep drawing)
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(() => (hasWebGL() ? 'loading' : 'failed'))

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const nearObserver = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '400px 0px' })
    const visibleObserver = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    nearObserver.observe(box)
    visibleObserver.observe(box)
    return () => {
      nearObserver.disconnect()
      visibleObserver.disconnect()
    }
  }, [])

  const fail = (error?: unknown) => {
    console.error('RobotViewer: showing the photo instead of the 3D model.', error)
    setStatus('failed')
  }

  return (
    <div ref={boxRef} className="robot-viewer">
      {/* Poster while the model loads, and the fallback if it can't be shown */}
      <img
        src={fallbackImage.src}
        alt={fallbackImage.alt}
        className={`robot-viewer__poster ${status === 'ready' ? 'robot-viewer__poster--hidden' : ''}`}
        aria-hidden={status === 'ready'}
      />

      {near && status !== 'failed' && (
        <ErrorBoundary onError={fail}>
          <Suspense fallback={null}>
            <div className={`robot-viewer__stage ${status === 'ready' ? 'robot-viewer__stage--ready' : ''}`} role="img" aria-label={`${fallbackImage.alt}, 3D model`}>
              <RobotViewerCanvas
                model={model}
                active={visible}
                autoRotate={!prefersReducedMotion()}
                onReady={() => setStatus('ready')}
                onError={fail}
              />
            </div>
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  )
}
