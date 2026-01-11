export const fallbackHeroSlides = [
  {
    id: 'ventilators',
    title: 'Advanced Respiratory Care',
    description:
      'Explore our range of ICU-grade ventilators designed for precision and patient comfort.',
    image: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?auto=format&fit=crop&w=1600&q=80',
    ctaLabel: 'View Respiratory Products',
    ctaHref: '/category/respiratory-care',
    order: 1,
  },
  {
    id: 'surgery',
    title: 'Trusted Surgical Solutions',
    description:
      'Discover surgical instruments vetted by surgeons for reliability in every procedure.',
    image: 'https://images.unsplash.com/photo-1526256262350-7da7584cf5eb?auto=format&fit=crop&w=1600&q=80',
    ctaLabel: 'Browse Surgical Catalog',
    ctaHref: '/category/surgical-devices',
    order: 2,
  },
  {
    id: 'pediatrics',
    title: 'Pediatric Essentials',
    description:
      'From neonatal care to pediatric diagnostics, find equipment tailored for young patients.',
    image: 'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=1600&q=80',
    ctaLabel: 'See Pediatric Range',
    ctaHref: '/category/pediatric-care',
    order: 3,
  },
];

export const fallbackBrands = [
  { id: 'cook', name: 'Cook Medical', logo: '/companies/cook.png' },
  { id: 'fnp', name: 'Fisher & Paykel', logo: '/companies/FnP.jpg' },
  { id: 'kiran', name: 'Kiran Medical', logo: '/companies/kiran.png' },
  // Updated to match Nuveo spelling while keeping the existing asset
  { id: 'nuveo', name: 'Nuveo', logo: '/companies/nuevo.png' },
  { id: 'pneumocare', name: 'Pneumocare', logo: '/companies/pneumocare.jpg' },
  { id: 'resmed', name: 'ResMed', logo: '/companies/Resmed.webp' },
  { id: 'tuoren', name: 'Tuoren', logo: '/companies/tuoren.jpg' },
];

export const fallbackCategories = [
  {
    id: 'surgical-devices',
    name: 'Surgical Devices',
    description: 'Precision instruments and consumables for operating rooms.',
    banner: 'https://images.unsplash.com/photo-1511174511562-5f7f18b874f8?auto=format&fit=crop&w=1000&q=80',
    order: 1,
  },
  {
    id: 'pediatric-care',
    name: 'Pediatric Care',
    description: 'Compassionate solutions tailored for neonatal and pediatric care.',
    banner: 'https://images.unsplash.com/photo-1568387025760-151b0abc0c25?auto=format&fit=crop&w=1000&q=80',
    order: 2,
  },
  {
    id: 'respiratory-care',
    name: 'Respiratory Care',
    description: 'Ventilators, CPAP, and airway management for critical care.',
    banner: 'https://images.unsplash.com/photo-1526256262350-7da7584cf5eb?auto=format&fit=crop&w=1000&q=80',
    order: 3,
  },
  {
    id: 'diagnostics',
    name: 'Diagnostics',
    description: 'Point-of-care testing and imaging accessories you can rely on.',
    banner: 'https://images.unsplash.com/photo-1583511655826-05700d52f4d9?auto=format&fit=crop&w=1000&q=80',
    order: 4,
  },
];

export const fallbackProducts = [
  {
    id: 'surgi-pro-kit',
    name: 'SurgiPro Laparoscopic Kit',
    categoryId: 'surgical-devices',
    brandId: 'tuoren',
    heroImage: 'https://images.unsplash.com/photo-1587370560942-ad2a04eabb6d?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1587370560942-ad2a04eabb6d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1586363104862-3a5b3c46c776?auto=format&fit=crop&w=1200&q=80',
    ],
    overview:
      'Comprehensive laparoscopic instrument kit with ergonomic handles and modular attachments.',
    highlights: ['Autoclavable stainless steel', 'Modular trocar sizes', 'Textured grip for control'],
    status: 'active',
    priceHint: 'Request a quote',
  },
  {
    id: 'neo-warm-incubator',
    name: 'NeoWarm Infant Incubator',
    categoryId: 'pediatric-care',
    brandId: 'pneumocare',
    heroImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1576765608619-5a4c1e0020d9?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=1200&q=80',
    ],
    overview:
      'Microprocessor-controlled incubator that maintains stable temperature and humidity for NICU.',
    highlights: ['360° visibility canopy', 'Integrated phototherapy port', 'Alarm notifications'],
    status: 'active',
    priceHint: 'Starting at ₹ 1,20,000',
  },
  {
    id: 'respira-v8',
    name: 'Respira V8 Ventilator',
    categoryId: 'respiratory-care',
    brandId: 'resmed',
    heroImage: 'https://images.unsplash.com/photo-1483721310020-03333e577078?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1483721310020-03333e577078?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
    ],
    overview:
      'Next-gen ventilator supporting invasive and non-invasive modes with adaptive pressure control.',
    highlights: ['Adaptive ventilation modes', '12.1" touch console', 'Remote monitoring ready'],
    status: 'active',
    priceHint: 'Talk to our specialists',
  },
  {
    id: 'smart-ecg-dx',
    name: 'SmartECG DX Monitor',
    categoryId: 'diagnostics',
    brandId: 'kiran',
    heroImage: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1483181957632-8bba011ed9c0?auto=format&fit=crop&w=1200&q=80',
    ],
    overview:
      'Portable ECG diagnostic monitor with cloud sync and AI-assisted arrhythmia analysis.',
    highlights: ['12-lead recording', 'Bluetooth + WiFi', 'Lightweight form factor'],
    status: 'active',
    priceHint: 'Schedule a demo',
  },
];

