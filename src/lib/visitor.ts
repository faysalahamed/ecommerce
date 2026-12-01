/**
 * Client-side Visitor & Analytics Tracker
 * ---------------------------------------
 * Handles persistent anonymous visitor identity (cookies + localStorage)
 * and dispatches tracking events (Page Views, Searches, Product Views, Store Views).
 */

const VISITOR_COOKIE_NAME = 'shopzilla_vid'
const VISITOR_STORAGE_KEY = 'shopzilla_visitor_id'

export function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return ''

  try {
    // 1. Check localStorage first
    const fromStorage = localStorage.getItem(VISITOR_STORAGE_KEY)
    if (fromStorage && fromStorage.length > 5) {
      ensureVisitorCookie(fromStorage)
      return fromStorage
    }

    // 2. Check document.cookie
    const match = document.cookie.match(new RegExp('(^|; )' + VISITOR_COOKIE_NAME + '=([^;]+)'))
    if (match && match[2]) {
      const fromCookie = decodeURIComponent(match[2])
      localStorage.setItem(VISITOR_STORAGE_KEY, fromCookie)
      return fromCookie
    }

    // 3. Generate new persistent visitor ID
    const newId = `vid_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 10)}`
    localStorage.setItem(VISITOR_STORAGE_KEY, newId)
    ensureVisitorCookie(newId)
    return newId
  } catch {
    return `vid_${Date.now().toString(36)}`
  }
}

function ensureVisitorCookie(visitorId: string) {
  try {
    const maxAge = 60 * 60 * 24 * 365 // 1 year
    document.cookie = `${VISITOR_COOKIE_NAME}=${encodeURIComponent(visitorId)}; path=/; max-age=${maxAge}; SameSite=Lax`
  } catch {
    // ignore
  }
}

export interface TrackEventPayload {
  eventType: 'PAGE_VIEW' | 'SEARCH' | 'PRODUCT_VIEW' | 'CATEGORY_VIEW' | 'STORE_VIEW'
  path?: string
  query?: string
  productId?: string
  productName?: string
  storeName?: string
  metadata?: Record<string, any>
}

/**
 * Dispatches an analytics event asynchronously without blocking UI
 */
export function trackEvent(payload: TrackEventPayload): void {
  if (typeof window === 'undefined') return

  const visitorId = getOrCreateVisitorId()
  const body = JSON.stringify({
    ...payload,
    visitorId,
    path: payload.path || window.location.pathname + window.location.search,
    timestamp: Date.now(),
  })

  // Prefer sendBeacon for non-blocking execution
  if (navigator.sendBeacon) {
    try {
      const blob = new Blob([body], { type: 'application/json' })
      navigator.sendBeacon('/api/analytics/track', blob)
      return
    } catch {
      // fallback to fetch
    }
  }

  fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {
    // Analytics failure should never break user experience
  })
}

