const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`

// Illustrative listings only. These machines are not confirmed as available to rent.
export const demoEquipment = [
  {
    id: 'mahindra-575-di', name: 'Mahindra 575 DI', brand: 'Mahindra', model: '575 DI', category: 'Tractors',
    location: 'Sehore, Madhya Pradesh', district: 'Sehore', rate: 900, specification: '45 HP · 2WD',
    ownerOperated: true, deliveryAvailable: false, addedOn: '2026-10-18',
    image: photo('photo-1708417134532-58723b020afe'), alt: 'Red tractor working in a freshly ploughed Indian field',
    description: 'A 45 HP utility tractor suited to ploughing, haulage and everyday field work.',
  },
  {
    id: 'john-deere-5310', name: 'John Deere 5310', brand: 'John Deere', model: '5310', category: 'Tractors',
    location: 'Dewas, Madhya Pradesh', district: 'Dewas', rate: 1500, specification: '55 HP · 2WD',
    ownerOperated: false, deliveryAvailable: true, addedOn: '2026-11-03',
    image: photo('photo-1630394257979-0104638432aa'), alt: 'Green and yellow tractor in a harvested field',
    description: 'A 55 HP tractor for heavier tillage, transport and implement work.',
  },
  {
    id: 'swaraj-744-fe', name: 'Swaraj 744 FE', brand: 'Swaraj', model: '744 FE', category: 'Tractors',
    location: 'Hoshangabad, Madhya Pradesh', district: 'Narmadapuram', rate: 1200, specification: '48 HP · 2WD',
    ownerOperated: true, deliveryAvailable: true, addedOn: '2026-09-12',
    image: photo('photo-1685540343851-6c83edfef439'), alt: 'Blue Farmtrac tractor crossing a dry field',
    description: 'A versatile tractor for routine cultivation and moving farm loads.',
  },
  {
    id: 'preet-849-harvester', name: 'Preet 849 Harvester', brand: 'Preet', model: '849', category: 'Harvesters',
    location: 'Ujjain, Madhya Pradesh', district: 'Ujjain', rate: 8500, specification: '101 HP · Combine',
    ownerOperated: false, deliveryAvailable: true, addedOn: '2026-10-29',
    image: photo('photo-1635174815612-fd9636f70146'), alt: 'Combine harvesters cutting a golden wheat crop',
    description: 'A combine harvester example for grain harvesting during the crop season.',
  },
  {
    id: 'shaktiman-rotavator', name: 'Shaktiman Regular Smart', brand: 'Shaktiman', model: '7 ft rotavator', category: 'Rotavators',
    location: 'Vidisha, Madhya Pradesh', district: 'Vidisha', rate: 1200, specification: '7 ft · 48 blades',
    ownerOperated: true, deliveryAvailable: false, addedOn: '2026-08-22',
    image: photo('photo-1674312381246-256e21d3493d'), alt: 'Tractor with a rear tiller attachment in a field',
    description: 'A tractor-mounted rotavator example for seedbed preparation and soil mixing.',
  },
  {
    id: 'fieldking-seed-drill', name: 'Fieldking Seed Drill', brand: 'Fieldking', model: '9-tine seed drill', category: 'Seed Drills',
    location: 'Raisen, Madhya Pradesh', district: 'Raisen', rate: 1000, specification: '9 tine · 35–50 HP',
    ownerOperated: true, deliveryAvailable: true, addedOn: '2026-11-10',
    image: photo('photo-1500382017468-9049fed747ef'), alt: 'Cultivated farm fields stretching toward the horizon',
    description: 'A seed drill example for placing seed in rows at a consistent depth.',
  },
  {
    id: 'mahindra-boom-sprayer', name: 'Mahindra Boom Sprayer', brand: 'Mahindra', model: 'Boom Sprayer 400 L', category: 'Sprayers',
    location: 'Indore, Madhya Pradesh', district: 'Indore', rate: 750, specification: '400 L tank · 12 m boom',
    ownerOperated: false, deliveryAvailable: true, addedOn: '2026-10-06',
    image: photo('photo-1723645838961-ae9625c29ed4'), alt: 'Agricultural sprayer working across a green crop field',
    description: 'A tractor-mounted boom sprayer example for crop protection applications.',
  },
  {
    id: 'kirloskar-thresher', name: 'Kirloskar Multi-crop Thresher', brand: 'Kirloskar', model: 'Multi-crop thresher', category: 'Threshers',
    location: 'Shajapur, Madhya Pradesh', district: 'Shajapur', rate: 2200, specification: 'Multi-crop · PTO driven',
    ownerOperated: true, deliveryAvailable: false, addedOn: '2026-09-28',
    image: photo('photo-1605000797499-95a51c5269ae'), alt: 'Golden crop rows ready for harvest',
    description: 'A multi-crop thresher example for separating grain after cutting.',
  },
  {
    id: 'captain-power-weeder', name: 'Captain Power Weeder', brand: 'Captain', model: 'PW 4S', category: 'Other equipment',
    location: 'Betul, Madhya Pradesh', district: 'Betul', rate: 650, specification: '7 HP · Petrol engine',
    ownerOperated: true, deliveryAvailable: false, addedOn: '2026-11-14',
    image: photo('photo-1619314383191-3d75d5e26a7f'), alt: 'Small farm tractor moving over prepared earth',
    description: 'A compact power weeder example for working between crop rows.',
  },
  {
    id: 'sonalika-cultivator', name: 'Sonalika 9-Tine Cultivator', brand: 'Sonalika', model: '9-tine cultivator', category: 'Other equipment',
    location: 'Mandsaur, Madhya Pradesh', district: 'Mandsaur', rate: 800, specification: '9 tine · 40–55 HP',
    ownerOperated: false, deliveryAvailable: true, addedOn: '2026-10-11',
    image: photo('photo-1622385161916-27f0c8746f4e'), alt: 'Red tractor pulling a tillage implement through a field',
    description: 'A tractor-mounted cultivator example for loosening soil and weed control.',
  },
]

export const equipmentCategories = [
  'Tractors', 'Harvesters', 'Rotavators', 'Seed Drills', 'Sprayers', 'Threshers', 'Other equipment',
]
