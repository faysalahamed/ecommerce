const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')
require('dotenv').config()

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const ATTAR_FLAVORS = [
  {
    name: 'Royal Dehn Al Oud',
    slug: 'royal-dehn-al-oud-attar',
    brand: 'Al-Haramain',
    price: 250,
    comparePrice: 350,
    description: 'Deep, rich Cambodian agarwood oil with smoky, leathery undertones. Long-lasting spiritual fragrance.',
    images: JSON.stringify(['https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80']),
    stock: 100,
    soldCount: 42,
    rating: 4.9,
    reviewCount: 18,
    status: 'ACTIVE',
    isFeatured: true,
  },
  {
    name: 'White Musk Tahara',
    slug: 'white-musk-tahara-attar',
    brand: 'Arabian Oud',
    price: 180,
    comparePrice: 240,
    description: 'Thick, creamy, and pristine white musk. Soft powdery scent that exudes cleanliness and purity.',
    images: JSON.stringify(['https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=800&q=80']),
    stock: 120,
    soldCount: 88,
    rating: 4.8,
    reviewCount: 35,
    status: 'ACTIVE',
    isFeatured: true,
  },
  {
    name: 'Taif Royal Rose',
    slug: 'taif-royal-rose-attar',
    brand: 'Ajmal',
    price: 220,
    comparePrice: 300,
    description: 'Distilled from mountain rose petals of Taif. Sweet, refreshing, and deeply romantic floral aroma.',
    images: JSON.stringify(['https://images.unsplash.com/photo-1615397349754-cfa2066a298e?w=800&q=80']),
    stock: 80,
    soldCount: 65,
    rating: 4.9,
    reviewCount: 24,
    status: 'ACTIVE',
    isFeatured: true,
  },
  {
    name: 'Golden Amber Khas',
    slug: 'golden-amber-khas-attar',
    brand: 'Swiss Arabian',
    price: 200,
    comparePrice: 280,
    description: 'Warm, resinous amber blended with delicate vanilla and cedarwood. Ideal for evening wear.',
    images: JSON.stringify(['https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80']),
    stock: 90,
    soldCount: 51,
    rating: 4.7,
    reviewCount: 19,
    status: 'ACTIVE',
  },
  {
    name: 'Black Afgano Dark Musk',
    slug: 'black-afgano-dark-musk-attar',
    brand: 'Nabeel',
    price: 280,
    comparePrice: 380,
    description: 'Hypnotic dark herbal notes with hashish, tobacco, and dark woods. Intense, masculine projection.',
    images: JSON.stringify(['https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?w=800&q=80']),
    stock: 60,
    soldCount: 77,
    rating: 4.9,
    reviewCount: 40,
    status: 'ACTIVE',
  },
  {
    name: 'Mukhallat Sultan',
    slug: 'mukhallat-sultan-attar',
    brand: 'Surrati',
    price: 210,
    comparePrice: 290,
    description: 'Royal blend of saffron, amber, oud, and sandalwood. Regal Arabian palace fragrance.',
    images: JSON.stringify(['https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80']),
    stock: 95,
    soldCount: 39,
    rating: 4.8,
    reviewCount: 16,
    status: 'ACTIVE',
  },
  {
    name: 'Jannat Al Firdaus',
    slug: 'jannat-al-firdaus-attar',
    brand: 'Al-Rehab',
    price: 150,
    comparePrice: 200,
    description: 'Classic green heavenly scent with wild mint, musk, and lotus flowers. Fresh and uplifting.',
    images: JSON.stringify(['https://images.unsplash.com/photo-1583445013765-46c20c4a6772?w=800&q=80']),
    stock: 150,
    soldCount: 110,
    rating: 4.6,
    reviewCount: 52,
    status: 'ACTIVE',
  },
  {
    name: 'Blue Marine Breeze',
    slug: 'blue-marine-breeze-attar',
    brand: 'Rasasi',
    price: 190,
    comparePrice: 260,
    description: 'Aquatic oceanic freshness infused with bergamot and white amber. Cool summer all-day wear.',
    images: JSON.stringify(['https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80']),
    stock: 110,
    soldCount: 33,
    rating: 4.7,
    reviewCount: 14,
    status: 'ACTIVE',
  },
]

async function main() {
  console.log('Seeding Attar Category & Fragrance Oils...')

  // 1. Find or create Attar category
  let category = await prisma.category.findFirst({
    where: {
      OR: [{ slug: 'attar' }, { name: { contains: 'Attar', mode: 'insensitive' } }],
    },
  })

  if (!category) {
    category = await prisma.category.create({
      data: {
        name: 'Attar & Perfume Oils',
        slug: 'attar',
        icon: 'sparkles',
      },
    })
    console.log('Created Attar Category:', category.id)
  } else {
    console.log('Found existing Attar Category:', category.id)
  }

  // 2. Find any admin/retailer user to assign retailerId
  const retailer = await prisma.user.findFirst({
    where: { role: { in: ['ADMIN', 'RETAILER'] } },
  })
  if (!retailer) {
    console.error('No admin or retailer user found in database!')
    return
  }

  // 3. Upsert Attar flavors
  for (const item of ATTAR_FLAVORS) {
    const existing = await prisma.product.findUnique({ where: { slug: item.slug } })
    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          categoryId: category.id,
          price: item.price,
          comparePrice: item.comparePrice,
          images: item.images,
        },
      })
      console.log('Updated flavor:', item.name)
    } else {
      await prisma.product.create({
        data: {
          ...item,
          categoryId: category.id,
          retailerId: retailer.id,
        },
      })
      console.log('Created flavor:', item.name)
    }
  }

  console.log('Attar Seeding Completed Successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
