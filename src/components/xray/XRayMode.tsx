import { lazy, Suspense, useEffect, useState } from 'react'
import { ActionIcon, Tooltip } from '@mantine/core'
import { ScanEye } from 'lucide-react'
import { XRAY_OPEN_EVENT } from './events'

// Loaded the first time it's turned on
const XRay = lazy(() => import('./XRay'))

// Not shortcuts/keys' detectPlatform: importing it would pull the shortcut tokens into the main bundle
const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent)

/**
 * Header button for X-ray mode (also Ctrl/⌘ Shift X): point at anything in a demo to see
 * which Mantine component or Lucide icon it is, with its props and size.
 */
export default function XRayMode() {
  const [on, setOn] = useState(false)
  const mac = isMac
  const keys = mac ? '⌘⇧X' : 'Ctrl+Shift+X'

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey && event.code === 'KeyX') {
        event.preventDefault()
        setOn((value) => !value)
      }
    }
    const onOpen = () => setOn(true)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener(XRAY_OPEN_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener(XRAY_OPEN_EVENT, onOpen)
    }
  }, [])

  const label = on ? 'Turn off X-ray mode' : 'X-ray mode: see the components in the demos'
  return (
    <>
      <Tooltip label={`${label} (${keys})`}>
        <ActionIcon
          variant={on ? 'light' : 'subtle'}
          color={on ? 'violet' : 'gray'}
          size="lg"
          onClick={() => setOn((value) => !value)}
          aria-label={label}
          aria-pressed={on}
          aria-keyshortcuts={mac ? 'Meta+Shift+X' : 'Control+Shift+X'}
          data-xray-ui
        >
          <ScanEye size={18} />
        </ActionIcon>
      </Tooltip>
      {on && (
        <Suspense fallback={null}>
          <XRay onExit={() => setOn(false)} mac={mac} />
        </Suspense>
      )}
    </>
  )
}
