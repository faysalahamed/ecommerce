const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')
require('dotenv').config()

const connectionString = process.env.DATABASE_URL
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

const imageMap = {
  'Wireless Bluetooth Headphones Pro': [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&auto=format&fit=crop&q=80',
  ],
  'Smart Watch Series 7': [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&auto=format&fit=crop&q=80',
  ],
  'USB-C Fast Charger 65W': [
    'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1618478594486-c65b899c4936?w=800&auto=format&fit=crop&q=80',
  ],
  'Mechanical RGB Gaming Keyboard': [
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=800&auto=format&fit=crop&q=80',
  ],
  'Wireless Mouse Silent Click': [
    'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800&auto=format&fit=crop&q=80',
  ],
  'Xiaomi Redmi Note 12 (4GB/128GB)': [
    'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80',
  ],
  'Samsung Galaxy A14 (4GB/64GB)': [
    'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800&auto=format&fit=crop&q=80',
  ],
  'Realme C55 (6GB/128GB)': [
    'https://images.unsplash.com/photo-1565849904461-04a58ad377e0?w=800&auto=format&fit=crop&q=80',
  ],
  'iPhone Charger & Cable Combo': [
    'https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=800&auto=format&fit=crop&q=80',
  ],
  'Phone Case Premium Leather': [
    'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=800&auto=format&fit=crop&q=80',
  ],
  "Men's Cotton Casual Shirt": [
    'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80',
  ],
  "Women's Embroidered Kameez Set": [
    'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=800&auto=format&fit=crop&q=80',
  ],
  'Leather Wallet for Men': [
    'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&auto=format&fit=crop&q=80',
  ],
  "Women's Handbag Designer": [
    'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=80',
  ],
  'Sports Running Shoes': [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&auto=format&fit=crop&q=80',
  ],
  'Stainless Steel Cookware Set 7pc': [
    'https://images.unsplash.com/photo-1584990347449-a29286ebbf49?w=800&auto=format&fit=crop&q=80',
  ],
  'LED Desk Lamp Dimmable': [
    'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&auto=format&fit=crop&q=80',
  ],
  'Memory Foam Pillow Set': [
    'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&auto=format&fit=crop&q=80',
  ],
  'Air Fryer 5L Digital': [
    'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=800&auto=format&fit=crop&q=80',
  ],
  'Cotton Bed Sheet Queen Size': [
    'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&auto=format&fit=crop&q=80',
  ],
  'Vitamin C Face Serum 30ml': [
    'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&auto=format&fit=crop&q=80',
  ],
  'Hair Oil Organic Coconut 200ml': [
    'https://images.unsplash.com/photo-1608248597359-598d92931a70?w=800&auto=format&fit=crop&q=80',
  ],
  'Sunscreen SPF 50 PA+++ 50ml': [
    'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&auto=format&fit=crop&q=80',
  ],
  'Yoga Mat Premium 6mm': [
    'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&auto=format&fit=crop&q=80',
  ],
  'Adjustable Dumbbell 20kg Pair': [
    'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800&auto=format&fit=crop&q=80',
  ],
  'Basmati Rice Premium 5kg': [
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&auto=format&fit=crop&q=80',
  ],
  'Sunflower Cooking Oil 5L': [
    'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=800&auto=format&fit=crop&q=80',
  ],
  'Novel: The Lost City of Bangladesh': [
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80',
  ],
}

function getFallbackForName(name) {
  const n = (name || '').toLowerCase()
  if (n.includes('headphone') || n.includes('sound')) return ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80']
  if (n.includes('watch')) return ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80']
  if (n.includes('shoe')) return ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80']
  if (n.includes('shirt') || n.includes('cloth')) return ['https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80']
  if (n.includes('bag')) return ['https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=80']
  return ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80']
}

async function main() {
  const products = await prisma.product.findMany()
  console.log(`Found ${products.length} products to check...`)

  let updatedCount = 0
  for (const p of products) {
    const isPicsum = p.images && p.images.includes('picsum.photos')
    if (isPicsum || !p.images || p.images === '[]') {
      const newImgs = imageMap[p.name] || getFallbackForName(p.name)
      await prisma.product.update({
        where: { id: p.id },
        data: { images: JSON.stringify(newImgs) },
      })
      updatedCount++
      console.log(`Updated ${p.name} with Unsplash CDN images`)
    }
  }

  console.log(`Successfully updated ${updatedCount} products with reliable CDN images!`)
  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})

