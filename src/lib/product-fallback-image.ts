/**
 * Utility to generate bulletproof SVG placeholder data URIs and curated CDN images
 * so product images NEVER fail to display, even if offline or behind firewalls.
 */

export function getProductPlaceholderSvg(title: string = 'Product'): string {
  const cleanTitle = (title || 'Shop Product').slice(0, 24).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0284C7" />
        <stop offset="100%" stop-color="#0369A1" />
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#bg)" />
    <circle cx="200" cy="170" r="60" fill="white" opacity="0.15" />
    <path d="M165 180 L200 135 L235 180 Z" fill="white" opacity="0.8" />
    <rect x="175" y="170" width="50" height="45" rx="6" fill="white" opacity="0.9" />
    <circle cx="200" cy="188" r="8" fill="#0284C7" />
    <text x="200" y="275" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="16" font-weight="bold" fill="white" text-anchor="middle">${cleanTitle}</text>
    <text x="200" y="300" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="12" fill="white" opacity="0.75" text-anchor="middle">ShopZilla Verified</text>
  </svg>`

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export function getCuratedProductImage(name: string = ''): string {
  const n = name.toLowerCase()

  if (n.includes('headphone') || n.includes('earphone') || n.includes('audio')) {
    return 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('watch') || n.includes('smartwatch')) {
    return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('charger') || n.includes('cable') || n.includes('adapter')) {
    return 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('keyboard')) {
    return 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('mouse')) {
    return 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('redmi') || n.includes('xiaomi') || n.includes('galaxy') || n.includes('phone') || n.includes('realme') || n.includes('iphone')) {
    return 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('shirt') || n.includes('t-shirt') || n.includes('cloth') || n.includes('kameez') || n.includes('panjabi')) {
    return 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('wallet') || n.includes('purse')) {
    return 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('bag') || n.includes('handbag')) {
    return 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('shoe') || n.includes('sneaker') || n.includes('running')) {
    return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('cookware') || n.includes('pan') || n.includes('pot') || n.includes('fryer')) {
    return 'https://images.unsplash.com/photo-1584990347449-a29286ebbf49?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('lamp') || n.includes('light')) {
    return 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('pillow') || n.includes('bed') || n.includes('sheet')) {
    return 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('serum') || n.includes('oil') || n.includes('cream') || n.includes('sunscreen') || n.includes('beauty')) {
    return 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('yoga') || n.includes('dumbbell') || n.includes('fitness') || n.includes('gym')) {
    return 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('rice') || n.includes('oil') || n.includes('food') || n.includes('grocery')) {
    return 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80'
  }
  if (n.includes('book') || n.includes('novel')) {
    return 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  }

  return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80'
}

