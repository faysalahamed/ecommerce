/**
 * Resilient copy-to-clipboard utility.
 * Works seamlessly across both secure contexts (HTTPS / localhost)
 * and non-secure contexts (e.g. LAN IP http://192.168.x.x:3000, iframes, mobile webviews).
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false

  // 1. Try modern Async Clipboard API if supported in current context
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (err) {
      // Modern API rejected (e.g. permission or focus issue); fall back to execCommand
    }
  }

  // 2. Legacy fallback using invisible textarea & document.execCommand('copy')
  if (typeof document !== 'undefined') {
    try {
      const textArea = document.createElement('textarea')
      textArea.value = text
      textArea.style.position = 'fixed'
      textArea.style.left = '-9999px'
      textArea.style.top = '-9999px'
      textArea.style.opacity = '0'
      textArea.setAttribute('readonly', '')
      document.body.appendChild(textArea)
      textArea.select()
      textArea.setSelectionRange(0, 99999) // For mobile devices
      const successful = document.execCommand('copy')
      document.body.removeChild(textArea)
      return successful
    } catch (e) {
      console.warn('Fallback copy failed:', e)
      return false
    }
  }

  return false
}
