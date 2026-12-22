import { useEffect } from 'react'

/** Checks for new records every 15 seconds while the page is in view, and when the teacher returns to it. */
export function useLive(reload: () => void) {
  useEffect(() => {
    const check = () => { if (!document.hidden) reload() }
    const timer = window.setInterval(check, 15_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [reload])
}
