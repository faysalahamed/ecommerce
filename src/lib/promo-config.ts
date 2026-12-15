export interface HeroSideBanner {
  id: string
  tag: string
  title: string
  subtitle: string
  buttonText: string
  linkType: 'search' | 'category' | 'flash-sale'
  linkValue: string
  gradient: string
  icon?: string
  active?: boolean
}

export const DEFAULT_HERO_SIDE_BANNERS: HeroSideBanner[] = [
  {
    id: 'side-1',
    tag: 'New User Bonus',
    title: '৳200 OFF',
    subtitle: 'On your first marketplace purchase',
    buttonText: 'Claim Voucher →',
    linkType: 'search',
    linkValue: 'featured',
    gradient: 'from-sky-600 to-cyan-600',
    icon: 'gift',
  },
  {
    id: 'side-2',
    tag: 'Nationwide',
    title: 'Free Delivery',
    subtitle: 'On orders over ৳1,000',
    buttonText: 'Shop Deals →',
    linkType: 'search',
    linkValue: 'deals',
    gradient: 'from-sky-800 to-sky-950',
    icon: 'truck',
  },
]

export interface AdBannerItem {
  id: string
  badge: string
  title: string
  subtitle: string
  code?: string
  buttonText: string
  link: string
  gradient: string
  imageUrl?: string
}

export interface AdBannersConfig {
  enabled: boolean
  sectionTitle?: string
  items: AdBannerItem[]
}

export const DEFAULT_AD_BANNERS: AdBannersConfig = {
  enabled: true,
  sectionTitle: 'Exclusive Offers & Promotions',
  items: [
    {
      id: 'ad-1',
      badge: 'LIMITED TIME',
      title: 'Mega Gadget Fest 2026',
      subtitle: 'Up to 45% off on smart accessories, earbuds & chargers with 1-year warranty.',
      code: 'GADGET45',
      buttonText: 'Shop Gadgets',
      link: 'electronics',
      gradient: 'from-sky-600 via-blue-700 to-indigo-800',
    },
    {
      id: 'ad-2',
      badge: 'FREE DELIVERY',
      title: 'Super Saver Grocery Basket',
      subtitle: 'Flat ৳150 off on essential pantry & household staples over ৳1,200.',
      code: 'GROCERY150',
      buttonText: 'Order Essentials',
      link: 'groceries',
      gradient: 'from-emerald-600 via-teal-700 to-sky-800',
    },
    {
      id: 'ad-3',
      badge: 'TRENDING NOW',
      title: 'Spring Fashion Clearance',
      subtitle: 'Fresh arrivals in casual, ethnic & sports footwear starting from ৳499.',
      code: 'STYLE20',
      buttonText: 'Explore Styles',
      link: 'fashion',
      gradient: 'from-cyan-600 via-sky-600 to-blue-700',
    },
  ],
}

export interface CustomerCareConfig {
  helpline: string
  whatsapp: string
  email: string
  operatingHours: string
  faqs: { q: string; a: string }[]
}

export const DEFAULT_CUSTOMER_CARE_CONFIG: CustomerCareConfig = {
  helpline: '+880 9678 123 456',
  whatsapp: '+880 1700 000 000',
  email: 'support@shopzilla.com.bd',
  operatingHours: '24/7 Available (Everyday)',
  faqs: [
    {
      q: 'How do I track my order?',
      a: 'Click "Track My Order" at the top bar, enter your Order Number (e.g. DZ12345678) or phone number, and see live tracking.',
    },
    {
      q: 'What is your return & replacement policy?',
      a: 'We offer a 14-day easy return policy for defective or mismatched items with doorstep pickup.',
    },
    {
      q: 'What payment methods can I use?',
      a: 'We accept Cash on Delivery (COD), bKash, Nagad, Rocket, Visa, and Mastercard.',
    },
    {
      q: 'How long does delivery take across Bangladesh?',
      a: 'Dhaka Metro: 24 to 48 hours. Outside Dhaka: 48 to 72 hours nationwide.',
    },
  ],
}

export interface AboutUsConfig {
  title: string
  subtitle: string
  story: string
  mission: string
  vision: string
  bannerUrl?: string
  stats: { label: string; value: string }[]
  features: { title: string; description: string; icon: string }[]
}

export const DEFAULT_ABOUT_US_CONFIG: AboutUsConfig = {
  title: 'Empowering Millions of Shoppers & Sellers in Bangladesh',
  subtitle: 'We are Bangladesh’s fastest growing online marketplace connecting verified retailers directly with consumers with nationwide door-to-door delivery.',
  story: 'Founded with a bold vision to digitize commerce in Bangladesh, ShopZilla has grown into a trusted destination for electronics, fashion, groceries, lifestyle, and home essentials. We bridge the gap between quality manufacturers, certified distributors, independent sellers, and millions of everyday shoppers across all 64 districts.',
  mission: 'To make authentic, affordable products instantly accessible to every household in Bangladesh while empowering local retailers with cutting-edge digital commerce tools.',
  vision: 'To build Bangladesh’s most reliable, transparent, and customer-first digital shopping ecosystem powered by innovative logistics and genuine customer trust.',
  bannerUrl: 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&w=1600&q=80',
  stats: [
    { label: 'Happy Customers', value: '150K+' },
    { label: 'Verified Retailers', value: '850+' },
    { label: 'Districts Covered', value: '64/64' },
    { label: 'Genuine Products', value: '50,000+' },
  ],
  features: [
    {
      title: '100% Authentic Guarantee',
      description: 'All items are strictly vetted from certified distributors and authorized sellers with verified warranties.',
      icon: 'shield-check',
    },
    {
      title: 'Fast Doorstep Express Delivery',
      description: 'Reliable delivery hubs stationed across all 8 divisions ensuring express delivery directly to your door.',
      icon: 'truck',
    },
    {
      title: '14-Day Easy Return Policy',
      description: 'Zero-hassle return and refund guarantee if an item does not match or has any manufacturing defect.',
      icon: 'rotate-ccw',
    },
    {
      title: '24/7 Priority Customer Care',
      description: 'Direct phone, WhatsApp live chat, and dedicated ticketing for every order and shopping inquiry.',
      icon: 'headphones',
    },
  ],
}

export interface ContactUsConfig {
  helpline: string
  emergencyPhone: string
  whatsapp: string
  emailSupport: string
  emailVendor: string
  headOfficeAddress: string
  businessHours: string
  branchOffices: { city: string; address: string; phone: string }[]
}

export const DEFAULT_CONTACT_US_CONFIG: ContactUsConfig = {
  helpline: '+880 9678 123 456',
  emergencyPhone: '+880 1700 123 456',
  whatsapp: '+880 1700 000 000',
  emailSupport: 'support@shopzilla.com.bd',
  emailVendor: 'seller@shopzilla.com.bd',
  headOfficeAddress: 'Level 8, Concord Tower, Road 11, Banani, Dhaka-1213, Bangladesh',
  businessHours: 'Saturday to Thursday: 9:00 AM – 10:00 PM (Helpline 24/7)',
  branchOffices: [
    {
      city: 'Dhaka Central Hub',
      address: 'Plot 45, Tejgaon I/A, Dhaka-1208',
      phone: '+880 1711 000 111',
    },
    {
      city: 'Chittagong Regional Hub',
      address: 'GEC Circle, Nasirabad, Chittagong-4000',
      phone: '+880 1711 000 222',
    },
    {
      city: 'Sylhet Regional Hub',
      address: 'Zindabazar Point, Sylhet-3100',
      phone: '+880 1711 000 333',
    },
  ],
}


