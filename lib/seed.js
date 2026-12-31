// Sample data so every screen works on first run. Everything here is editable from the Admin Dashboard.
// NOTE: model references, prices and specs are SAMPLE values – verify against brand catalogues before go-live.
const fs = require('fs');
const path = require('path');
const { hash, uid, makePdf } = require('./util');
const content = require('./content');

const STORE_NAMES = [
  ['Jayanagar', '4th Block, Jayanagar'], ['Indiranagar', '100 Feet Road, Indiranagar'],
  ['Phoenix Mall', 'Phoenix Marketcity, Whitefield Road'], ['Koramangala', '80 Feet Road, Koramangala'],
  ['MG Road', 'Brigade Junction, MG Road'], ['Whitefield', 'ITPL Main Road, Whitefield'],
  ['HSR Layout', '27th Main, HSR Layout'], ['Malleshwaram', 'Sampige Road, Malleshwaram'],
  ['Orion Mall', 'Orion Mall, Rajajinagar'], ['Electronic City', 'Phase 1, Electronic City'],
  ['Banashankari', 'BSK 2nd Stage'], ['Marathahalli', 'Outer Ring Road, Marathahalli']
];

const BRANDS = [
  { key: 'seiko', name: 'Seiko', tagline: 'Japanese Craftsmanship. Since 1881.', description: 'Over a century of Japanese watchmaking innovation, from the world\'s first quartz watch to iconic divers.', inHouse: false, look: { case: 'steel', dial: '#1f3f7a', strap: 'bracelet' } },
  { key: 'timex', name: 'Timex', tagline: 'Timeless Style. Everyday Reliability.', description: 'American heritage with modern design. Built for everyday adventures.', inHouse: false, look: { case: 'steel', dial: '#1a1a1a', strap: 'leather-black' } },
  { key: 'monteno', name: 'Mont Eno', tagline: 'Modern Elegance. Crafted for You.', description: 'Our in-house label: contemporary design, dependable movements and exceptional value for every occasion.', inHouse: true, look: { case: 'steel', dial: '#151515', strap: 'leather-black', chrono: true } },
  { key: 'adriatica', name: 'Adriatica', tagline: 'Swiss Made. Timeless Precision.', description: 'Swiss watchmaking tradition with refined, classic designs at an accessible price point.', inHouse: false, look: { case: 'rose', dial: '#f4f1ea', strap: 'leather-brown' } },
  { key: 'tissot', name: 'Tissot', tagline: 'Innovators by Tradition.', description: 'Swiss watchmaker from Le Locle since 1853, known for innovation and outstanding value.', inHouse: false, look: { case: 'steel', dial: '#1f3f7a', strap: 'bracelet' } },
  { key: 'rado', name: 'Rado', tagline: 'Master of Materials.', description: 'Swiss brand renowned for high-tech ceramic and scratch-resistant, design-led watches.', inHouse: false, look: { case: 'gold', dial: '#151515', strap: 'leather-black' } }
];

const ICONS = { design: 'gem', build: 'shield', movement: 'cog', versatility: 'droplet', present: 'users' };

function movementText(cat) {
  if (cat === 'Automatic') return 'Automatic Movement';
  if (cat === 'Chronograph') return 'Quartz Chronograph Movement';
  return 'Quartz Movement';
}
function howToSet(cat) {
  const base = [
    'Pull the crown out to the second (outermost) position – the seconds hand stops.',
    'Turn the crown to set the hour and minute hands to the correct time.',
    'Push the crown back to the normal position in sync with a time signal.'
  ];
  if (cat === 'Automatic') return ['If the watch has stopped, turn the crown clockwise 20–30 times to wind the mainspring.', ...base, 'Wear daily – the rotor keeps the watch wound from natural wrist movement.'];
  if (cat === 'Chronograph') return [...base, 'Press the top pusher to start / stop the stopwatch.', 'Press the bottom pusher to reset the stopwatch hands to zero.'];
  return [...base, 'For the date: pull the crown to the first position and turn until the correct date appears.'];
}

function model(brandKey, m) {
  const cat = m.cat || 'Analog';
  const name = m.name;
  return {
    brandKey, name, ref: m.ref, category: cat, price: m.price, gender: m.gender || 'Unisex',
    look: m.look,
    overview: m.overview || `${name} pairs a ${m.dialColour.toLowerCase()} dial with a ${m.caseSize} ${m.caseMaterial.toLowerCase()} case. A dependable, great-looking watch that suits both work and weekend wear.`,
    specs: {
      warranty: m.warranty || '2 Years Manufacturer Warranty',
      movement: m.movement || movementText(cat),
      caseMaterial: m.caseMaterial,
      caseSize: m.caseSize,
      waterResistance: m.wr,
      strap: m.strap,
      dialColour: m.dialColour,
      functions: m.functions || (cat === 'Chronograph' ? 'Hours, Minutes, Seconds, Chronograph, Date' : 'Hours, Minutes, Seconds, Date')
    },
    highlights: m.highlights || [
      { icon: ICONS.design, title: m.hl || 'Signature design', desc: m.hlDesc || 'Distinctive look that stands out in the showcase.' },
      { icon: ICONS.build, title: 'Durable build', desc: `${m.caseMaterial} case built for daily wear.` },
      { icon: ICONS.movement, title: cat === 'Automatic' ? 'Self-winding movement' : 'Reliable movement', desc: cat === 'Automatic' ? 'Powered by the wearer\'s motion – no battery needed.' : 'Accurate quartz movement for everyday use.' },
      { icon: ICONS.versatility, title: 'Everyday versatility', desc: `${m.wr} water resistance – perfect for daily wear.` },
      { icon: ICONS.present, title: 'How to present', desc: 'Let the customer try it on, then highlight the dial and finishing.' }
    ],
    sellingPoints: m.sellingPoints || [
      'Design that suits every generation.',
      'Trusted brand quality and value.',
      'Great everyday watch and gift option.'
    ],
    keyHighlights: m.keyHighlights || [m.hl || 'Signature design', `${m.caseSize} ${m.caseMaterial.toLowerCase()} case`, `${m.wr} water resistance`, 'Great gift option'],
    howToSet: howToSet(cat),
    faqs: m.faqs || [
      { q: 'Is it suitable for swimming?', a: `It is rated ${m.wr}. Avoid diving and pressing buttons/crown under water.` },
      { q: 'What does the warranty cover?', a: 'Manufacturing defects in movement and workmanship. Glass, strap and battery are excluded.' }
    ],
    videoUrl: '', videoFileId: '', imageFileId: ''
  };
}

const MODELS = [
  // TIMEX (from design reference)
  model('timex', { name: 'Timex Expedition North', ref: 'TW2V40700UJ', price: 12995, look: { case: 'black', dial: '#1b1d1f', strap: 'leather-black' }, caseMaterial: 'Stainless Steel (Black IP)', caseSize: '41 mm', wr: '100 meters (10 ATM)', strap: 'Black Leather Strap', dialColour: 'Black', hl: 'Field-ready design', hlDesc: 'Rugged outdoor styling with a legible dial.' }),
  model('timex', { name: 'Timex Marlin Automatic', ref: 'TW2V44500UJ', cat: 'Automatic', price: 21995, look: { case: 'steel', dial: '#181818', strap: 'leather-black' }, caseMaterial: 'Stainless Steel', caseSize: '40 mm', wr: '50 meters (5 ATM)', strap: 'Black Leather Strap', dialColour: 'Black', hl: '1960s heritage', hlDesc: 'Revival of the classic Marlin with a domed crystal.' }),
  model('timex', {
    name: 'Q Timex Reissue 38mm', ref: 'TW2T80700UJ', price: 15495, warranty: '1 Year Manufacturer Warranty',
    look: { case: 'steel', dial: '#151820', bezel: 'pepsi', strap: 'bracelet' },
    caseMaterial: 'Stainless Steel', caseSize: '38 mm', wr: '50 meters (5 ATM)', strap: 'Stainless Steel Bracelet', dialColour: 'Black', functions: 'Hours, Minutes, Seconds, Date',
    overview: 'A modern revival of our 1979 Q Timex, this reissue combines vintage style with everyday reliability. Perfect for those who appreciate classic design with a modern twist.',
    highlights: [
      { icon: 'gem', title: 'Iconic Q design', desc: 'Retro look with modern reliability.' },
      { icon: 'shield', title: 'Durable build', desc: 'Stainless steel case and bracelet.' },
      { icon: 'cog', title: 'Reliable movement', desc: 'Quartz movement for everyday use.' },
      { icon: 'droplet', title: 'Everyday versatility', desc: 'Perfect for casual and semi-formal wear.' },
      { icon: 'users', title: 'How to present', desc: 'Key talking points for customer engagement.' }
    ],
    sellingPoints: ['Timeless design that suits every generation.', 'Trusted Timex quality and value.', 'Great everyday watch and gift option.'],
    keyHighlights: ['Iconic Q retro design', 'Stainless steel bracelet', 'Rotating bezel', 'Everyday wear durability', 'Great gift option']
  }),
  model('timex', { name: 'Timex Weekender', ref: 'TW2R42500', price: 7995, look: { case: 'steel', dial: '#f2f2ee', strap: 'leather-black' }, caseMaterial: 'Brass', caseSize: '38 mm', wr: '30 meters (3 ATM)', strap: 'Black Leather Strap', dialColour: 'White', hl: 'Indiglo night-light', hlDesc: 'Press the crown to light up the full dial.' }),
  model('timex', { name: 'Timex Waterbury Classic', ref: 'TW2V69800UJ', price: 13995, look: { case: 'steel', dial: '#1f5a3a', strap: 'leather-brown' }, caseMaterial: 'Stainless Steel', caseSize: '40 mm', wr: '50 meters (5 ATM)', strap: 'Brown Leather Strap', dialColour: 'Green', hl: 'Rich green sunray dial', hlDesc: 'A dress-casual colour that photographs beautifully.' }),
  model('timex', { name: 'Timex Easy Reader', ref: 'TW2V19800UJ', price: 6495, look: { case: 'steel', dial: '#f4f4f0', strap: 'leather-black' }, caseMaterial: 'Brass', caseSize: '38 mm', wr: '30 meters (3 ATM)', strap: 'Black Leather Strap', dialColour: 'White', hl: 'Highly legible dial', hlDesc: 'Large numerals – ideal for customers who value readability.' }),
  model('timex', { name: 'Timex Waterbury Chronograph', ref: 'TW2V73500UJ', cat: 'Chronograph', price: 17995, look: { case: 'steel', dial: '#1d2a44', strap: 'leather-brown', chrono: true }, caseMaterial: 'Stainless Steel', caseSize: '42 mm', wr: '50 meters (5 ATM)', strap: 'Brown Leather Strap', dialColour: 'Navy Blue', hl: 'Sporty chronograph', hlDesc: 'Stopwatch function with three sub-dials.' }),

  // SEIKO
  model('seiko', { name: 'Seiko 5 Sports', ref: 'SRPD51K1', cat: 'Automatic', price: 24500, look: { case: 'steel', dial: '#1d3c78', bezel: 'black', strap: 'bracelet' }, caseMaterial: 'Stainless Steel', caseSize: '42.5 mm', wr: '100 meters (10 ATM)', strap: 'Stainless Steel Bracelet', dialColour: 'Blue', hl: 'Iconic sports design', hlDesc: 'Diver-inspired look with a day-date display.', functions: 'Hours, Minutes, Seconds, Day, Date' }),
  model('seiko', { name: 'Seiko Presage Cocktail Time', ref: 'SRPB41J1', cat: 'Automatic', price: 36000, look: { case: 'steel', dial: '#2b5fae', strap: 'leather-black' }, caseMaterial: 'Stainless Steel', caseSize: '40.5 mm', wr: '50 meters (5 ATM)', strap: 'Black Leather Strap', dialColour: 'Blue', hl: 'Cocktail-inspired dial', hlDesc: 'Textured sunburst dial inspired by Japanese mixology.' }),
  model('seiko', { name: 'Seiko Chronograph Sport', ref: 'SSB031P1', cat: 'Chronograph', price: 22900, look: { case: 'steel', dial: '#151515', strap: 'bracelet', chrono: true }, caseMaterial: 'Stainless Steel', caseSize: '41.5 mm', wr: '100 meters (10 ATM)', strap: 'Stainless Steel Bracelet', dialColour: 'Black', hl: 'Precision chronograph', hlDesc: '1/5 second stopwatch with tachymeter.' }),
  model('seiko', { name: 'Seiko Classic Dress', ref: 'SUR421P1', price: 14500, look: { case: 'steel', dial: '#f1efe8', strap: 'leather-brown' }, caseMaterial: 'Stainless Steel', caseSize: '40 mm', wr: '30 meters (3 ATM)', strap: 'Brown Leather Strap', dialColour: 'White', hl: 'Clean dress design', hlDesc: 'Slim profile that slips under a shirt cuff.' }),

  // MONT ENO (in-house)
  model('monteno', { name: 'Mont Eno Heritage Chrono', ref: 'ME-HC2401', cat: 'Chronograph', price: 8995, warranty: '1 Year Store Warranty', look: { case: 'steel', dial: '#141414', strap: 'leather-black', chrono: true }, caseMaterial: 'Stainless Steel', caseSize: '43 mm', wr: '50 meters (5 ATM)', strap: 'Black Leather Strap', dialColour: 'Black', hl: 'Bold chronograph look', hlDesc: 'Premium-looking sub-dials at an accessible price.', sellingPoints: ['Premium design at exceptional value.', 'Exclusive to our stores – not available online elsewhere.', 'Perfect gifting option with premium packaging.'] }),
  model('monteno', { name: 'Mont Eno Classic Rose', ref: 'ME-CR2402', price: 6495, warranty: '1 Year Store Warranty', look: { case: 'rose', dial: '#f5f2ec', strap: 'leather-brown' }, caseMaterial: 'Stainless Steel (Rose Gold IP)', caseSize: '40 mm', wr: '30 meters (3 ATM)', strap: 'Brown Leather Strap', dialColour: 'White', hl: 'Warm rose-gold finish', hlDesc: 'Elegant tone that suits festive and formal wear.', sellingPoints: ['Premium design at exceptional value.', 'Exclusive to our stores.', 'A favourite for weddings and festive gifting.'] }),
  model('monteno', { name: 'Mont Eno Navigator', ref: 'ME-NV2403', cat: 'Automatic', price: 11995, warranty: '1 Year Store Warranty', look: { case: 'steel', dial: '#1e3e74', bezel: 'black', strap: 'bracelet' }, caseMaterial: 'Stainless Steel', caseSize: '42 mm', wr: '100 meters (10 ATM)', strap: 'Stainless Steel Bracelet', dialColour: 'Blue', hl: 'Diver-style automatic', hlDesc: 'Rotating bezel and luminous hands.', sellingPoints: ['Automatic movement – rarely found at this price.', 'Exclusive to our stores.', 'Sporty look that works with formal wear too.'] }),
  model('monteno', { name: 'Mont Eno Elegance', ref: 'ME-EL2404', price: 5495, gender: 'Women', warranty: '1 Year Store Warranty', look: { case: 'gold', dial: '#f3ede0', strap: 'bracelet' }, caseMaterial: 'Stainless Steel (Gold IP)', caseSize: '32 mm', wr: '30 meters (3 ATM)', strap: 'Gold-tone Bracelet', dialColour: 'Champagne', hl: 'Refined ladies design', hlDesc: 'Slim case with a soft champagne dial.' }),

  // ADRIATICA
  model('adriatica', { name: 'Adriatica Classic', ref: 'A8306.1113Q', price: 16500, look: { case: 'rose', dial: '#f4f1ea', strap: 'leather-brown' }, caseMaterial: 'Stainless Steel (Rose Gold PVD)', caseSize: '40 mm', wr: '50 meters (5 ATM)', strap: 'Brown Leather Strap', dialColour: 'White', hl: 'Swiss-made elegance', hlDesc: 'Swiss quartz movement with a sapphire crystal.' }),
  model('adriatica', { name: 'Adriatica Chronograph', ref: 'A8278.5156CH', cat: 'Chronograph', price: 22500, look: { case: 'steel', dial: '#1c3566', strap: 'bracelet', chrono: true }, caseMaterial: 'Stainless Steel', caseSize: '43 mm', wr: '100 meters (10 ATM)', strap: 'Stainless Steel Bracelet', dialColour: 'Blue', hl: 'Swiss chronograph', hlDesc: 'Sporty Swiss chronograph with tachymeter.' }),
  model('adriatica', { name: 'Adriatica Automatic', ref: 'A8304.5213A', cat: 'Automatic', price: 39900, look: { case: 'steel', dial: '#141414', strap: 'leather-black' }, caseMaterial: 'Stainless Steel', caseSize: '42 mm', wr: '50 meters (5 ATM)', strap: 'Black Leather Strap', dialColour: 'Black', hl: 'Open-heart automatic', hlDesc: 'Visible balance wheel through the dial.' }),

  // TISSOT
  model('tissot', { name: 'Tissot PRX', ref: 'T137.410.11.041.00', price: 33500, look: { case: 'steel', dial: '#24467f', strap: 'bracelet' }, caseMaterial: 'Stainless Steel', caseSize: '40 mm', wr: '100 meters (10 ATM)', strap: 'Integrated Steel Bracelet', dialColour: 'Blue', hl: 'Integrated-bracelet icon', hlDesc: '70s-inspired design – one of the most requested watches.' }),
  model('tissot', { name: 'Tissot PRX Powermatic 80', ref: 'T137.407.11.041.00', cat: 'Automatic', price: 62000, look: { case: 'steel', dial: '#203f78', strap: 'bracelet' }, caseMaterial: 'Stainless Steel', caseSize: '40 mm', wr: '100 meters (10 ATM)', strap: 'Integrated Steel Bracelet', dialColour: 'Blue', hl: '80-hour power reserve', hlDesc: 'Take it off Friday, it still runs Monday.' }),
  model('tissot', { name: 'Tissot Seastar 1000 Chronograph', ref: 'T120.417.17.051.00', cat: 'Chronograph', price: 41500, look: { case: 'steel', dial: '#141414', bezel: 'black', strap: 'rubber', chrono: true }, caseMaterial: 'Stainless Steel', caseSize: '45.5 mm', wr: '300 meters (30 ATM)', strap: 'Black Rubber Strap', dialColour: 'Black', hl: 'Professional diver', hlDesc: '300 m water resistance with chronograph.' }),
  model('tissot', { name: 'Tissot Le Locle Powermatic 80', ref: 'T006.407.16.033.00', cat: 'Automatic', price: 56000, look: { case: 'steel', dial: '#f3f1ea', strap: 'leather-black' }, caseMaterial: 'Stainless Steel', caseSize: '39.3 mm', wr: '30 meters (3 ATM)', strap: 'Black Leather Strap', dialColour: 'Silver / White', hl: 'Roman-numeral classic', hlDesc: 'Guilloché centre and a timeless dress profile.' }),

  // RADO
  model('rado', { name: 'Rado Captain Cook Automatic', ref: 'R32505203', cat: 'Automatic', price: 215000, warranty: '3 Years Manufacturer Warranty', look: { case: 'steel', dial: '#1a1a1a', bezel: 'black', strap: 'bracelet' }, caseMaterial: 'Stainless Steel, Ceramic Bezel', caseSize: '42 mm', wr: '300 meters (30 ATM)', strap: 'Stainless Steel Bracelet', dialColour: 'Black', hl: 'High-tech ceramic bezel', hlDesc: 'Virtually scratch-proof bezel insert.' }),
  model('rado', { name: 'Rado DiaStar Original', ref: 'R12391153', cat: 'Automatic', price: 128000, warranty: '3 Years Manufacturer Warranty', look: { case: 'gold', dial: '#1b1b1b', strap: 'leather-black' }, caseMaterial: 'Ceramos', caseSize: '38 mm', wr: '30 meters (3 ATM)', strap: 'Black Leather Strap', dialColour: 'Black', hl: 'The original scratch-proof watch', hlDesc: 'The 1962 icon that started Rado\'s material story.' }),
  model('rado', { name: 'Rado Centrix', ref: 'R30934712', price: 99000, warranty: '3 Years Manufacturer Warranty', look: { case: 'steel', dial: '#f3f1ea', strap: 'bracelet' }, caseMaterial: 'Stainless Steel, Ceramic', caseSize: '38 mm', wr: '50 meters (5 ATM)', strap: 'Steel & Ceramic Bracelet', dialColour: 'White', hl: 'Ceramic-steel bracelet', hlDesc: 'Light, smooth and hypoallergenic.' }),
  model('rado', { name: 'Rado True Thinline', ref: 'R27741152', price: 165000, warranty: '3 Years Manufacturer Warranty', look: { case: 'black', dial: '#111', strap: 'rubber' }, caseMaterial: 'High-tech Ceramic', caseSize: '39 mm', wr: '30 meters (3 ATM)', strap: 'Black Ceramic Bracelet', dialColour: 'Black', hl: 'Ultra-thin monobloc ceramic', hlDesc: 'Only 5 mm thin – feather-light on the wrist.' })
];

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TRAINING_TOPICS = ['Product Knowledge Session', 'Sales & Customer Engagement', 'New Launch Briefing', 'In-house Brand Training', 'Watch Care & After-sales'];

function rand(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

function seed(dataDir) {
  const uploads = path.join(dataDir, 'uploads');
  fs.mkdirSync(uploads, { recursive: true });
  const now = new Date();
  const r = rand(42);
  const db = { stores: [], brands: [], models: [], reports: [], updates: [], notifications: [], users: [], resources: [], progress: {}, files: {}, sessions: {}, meta: { createdAt: now.toISOString(), version: 4, empSeq: 0 }, settings: { logoFileId: '', icons: {}, brandVersion: 1 },
    cities: [], employees: [], transfers: [], assessments: [], customQuestions: [], additions: [], tests: content.tests(uid), features: content.features(uid, now.toISOString()) };
  const blr = { id: uid('ct'), name: 'Bengaluru', state: 'Karnataka', active: true, createdAt: now.toISOString() };
  db.cities.push(blr, { id: uid('ct'), name: 'Mysuru', state: 'Karnataka', active: true, createdAt: now.toISOString() });

  const storePw = hash(process.env.STORE_PASSWORD || 'store@123');
  const storePin = hash(process.env.STORE_PIN || '1234');
  STORE_NAMES.forEach(([name, address], i) => db.stores.push({
    id: uid('st'), name, state: 'Karnataka', pincode: '', mapUrl: '', code: 'BLR-' + String(i + 1).padStart(3, '0'), city: 'Bengaluru', cityId: blr.id, address,
    manager: ['Ravi Kumar', 'Priya S', 'Arjun Rao', 'Meera N', 'Kiran B', 'Ananya R', 'Vikram H', 'Deepa M', 'Suresh K', 'Nisha P', 'Rahul G', 'Lakshmi V'][i],
    phone: '+91 98450 ' + String(10000 + i * 731).slice(0, 5), active: true, password: storePw, pin: storePin,
    createdAt: new Date(now - (400 - i * 20) * 864e5).toISOString()
  }));

  // Brands and watches are imported from justintime.in on first start (lib/catalog.js).

  // Sample employees: 3 per store
  const FIRST = ['Rahul', 'Priya', 'Arjun', 'Sneha', 'Karthik', 'Divya', 'Manoj', 'Pooja', 'Naveen', 'Kavya', 'Rohit', 'Anjali', 'Suresh', 'Meghana', 'Vinay', 'Shruti', 'Ajay', 'Bhavana'];
  const LAST = ['Kumar', 'Sharma', 'Rao', 'Reddy', 'Nair', 'Iyer', 'Gowda', 'Shetty', 'Menon'];
  db.stores.forEach((s, i) => { for (let k = 0; k < 3; k++) {
    const join = new Date(now - (90 + Math.floor(r() * 900)) * 864e5).toISOString().slice(0, 10);
    db.meta.empSeq++;
    db.employees.push({ id: uid('em'), code: 'JIT' + String(db.meta.empSeq).padStart(5, '0'), name: FIRST[(i * 3 + k) % FIRST.length] + ' ' + LAST[(i + k * 2) % LAST.length], storeId: s.id, joinDate: join, designation: k === 0 ? 'Senior Sales Associate' : 'Sales Associate', status: 'active', resignDate: '', history: [{ at: join + 'T09:00:00.000Z', type: 'joined', storeId: s.id, date: join, by: 'Admin' }], createdAt: now.toISOString() });
  } });

  // Users
  db.users.push({ id: uid('us'), role: 'admin', name: 'Administrator', username: 'admin', email: 'admin@example.com', password: hash(process.env.ADMIN_PASSWORD || 'admin@123'), active: true, access: { stores: 'all', modules: [] }, createdAt: now.toISOString() });
  const mgmt = { id: uid('us'), role: 'management', name: 'Management', title: 'Brand Owner View', username: 'management', email: '', password: hash(process.env.MANAGEMENT_PASSWORD || 'manage@123'), active: true, access: { stores: 'all', modules: ['stores', 'training', 'reports_training', 'reports_mystery', 'notify', 'updates', 'help', 'manage_stores', 'upload_reports', 'assessments'] }, createdAt: now.toISOString() };
  db.users.push(mgmt);
  db.users.push({ id: uid('us'), role: 'management', name: 'Regional Manager – South', title: 'Area Manager', username: 'regional', email: '', password: hash(process.env.MANAGEMENT_PASSWORD || 'regional@123'), active: true, access: { stores: db.stores.slice(0, 4).map(s => s.id), modules: ['stores', 'reports_training', 'reports_mystery', 'updates', 'help'] }, createdAt: now.toISOString() });

  // Reports – last 4 months for every store, both types
  for (let back = 3; back >= 0; back--) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const month = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    const mName = MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
    db.stores.forEach((s, si) => {
      if (back === 0 && si > 6) return; // current month still in progress
      for (const type of ['mystery', 'training']) {
        const score = Math.round(62 + r() * 35);
        const topic = TRAINING_TOPICS[(si + back) % TRAINING_TOPICS.length];
        const title = type === 'mystery' ? `Mystery Shopping Report – ${mName}` : `In-Store Training Report – ${topic}`;
        const day = back === 0 ? Math.max(1, now.getDate() - Math.floor(r() * 3)) : 3 + Math.floor(r() * 22);
        const at = new Date(d.getFullYear(), d.getMonth(), day, 9 + Math.floor(r() * 9), Math.floor(r() * 60));
        const sections = type === 'mystery'
          ? { 'Greeting & Welcome': Math.round(60 + r() * 40), 'Product Knowledge': Math.round(55 + r() * 45), 'Demonstration': Math.round(55 + r() * 45), 'Closing & Billing': Math.round(60 + r() * 40) }
          : { 'Attendance': Math.round(70 + r() * 30), 'Assessment Score': score };
        const notes = type === 'mystery'
          ? 'Staff greeted promptly. Improve explanation of warranty terms and in-house brand benefits.'
          : `Session on ${topic.toLowerCase()} covering Timex, Seiko and Mont Neo ranges. Role-play practice done.`;
        const lines = [
          '# Store: ' + s.name + ' (' + s.code + ')',
          'Month: ' + mName, 'Report type: ' + (type === 'mystery' ? 'Mystery Shopping' : 'In-Store Training'),
          'Date: ' + at.toDateString(), '',
          '# Overall score: ' + score + '%', '',
          '# Section scores', ...Object.entries(sections).map(([k, v]) => '  ' + k + ': ' + v + '%'), '',
          '# Observations', notes, '',
          type === 'training' ? 'Trainer: ' + ['Rohit (Timex)', 'Sanjana (Seiko)', 'In-house trainer'][si % 3] + '    Attendees: ' + (4 + Math.floor(r() * 6)) : 'Shopper visit duration: ' + (12 + Math.floor(r() * 15)) + ' minutes'
        ];
        const fileId = uid('fl');
        const buf = makePdf(title, lines);
        fs.writeFileSync(path.join(uploads, fileId), buf);
        db.files[fileId] = { id: fileId, name: `${s.name.replace(/\s+/g, '_')}_${type}_${month}.pdf`, mime: 'application/pdf', size: buf.length, createdAt: at.toISOString() };
        db.reports.push({
          id: uid('rp'), storeId: s.id, type, title, month, score, sections, notes,
          trainer: type === 'training' ? ['Rohit (Timex)', 'Sanjana (Seiko)', 'In-house trainer'][si % 3] : '',
          attendees: type === 'training' ? 4 + Math.floor(r() * 6) : 0,
          fileId, createdAt: at.toISOString(), uploadedBy: 'Administrator',
          viewedBy: back >= 1 ? [mgmt.id] : (r() > 0.6 ? [mgmt.id] : [])
        });
      }
    });
  }

  db.updates.push(
    { id: uid('up'), kind: 'material', title: 'Mont Neo festive collection – training focus', body: 'In-house brand training content updated for the festive season. Focus on gifting and value positioning.', brandId: '', modelId: '', fileId: '', createdAt: new Date(now - 6 * 864e5).toISOString() },
    { id: uid('up'), kind: 'brand', title: 'Features & Benefits library is live', body: 'Use the new Features & Benefits section to explain sapphire glass, water resistance, movements and more to customers.', brandId: '', modelId: '', fileId: '', createdAt: new Date(now - 11 * 864e5).toISOString() }
  );

  db.notifications.push(
    { id: uid('nt'), audience: 'stores', target: 'all', storeIds: 'all', cityIds: [], title: 'Mandatory product knowledge assessment', message: 'Every salesperson should complete the Watch Manufacturer Brand test this week. Managers can run it from Test / Assessment.', createdBy: mgmt.id, createdByName: 'Management', readBy: [], createdAt: new Date(now - 1 * 864e5).toISOString() },
    { id: uid('nt'), audience: 'stores', target: 'all', storeIds: 'all', cityIds: [], title: 'Mont Neo training content updated', message: 'New talking points for our in-house brand Mont Neo are live in Product Training.', createdBy: 'admin', createdByName: 'Administrator', readBy: [], createdAt: new Date(now - 5 * 864e5).toISOString() },
    { id: uid('nt'), audience: 'management', target: 'all', storeIds: 'all', cityIds: [], title: 'October mystery shopping reports uploaded', message: 'All mystery shopping reports for October have been uploaded.', createdBy: 'admin', createdByName: 'Administrator', readBy: [], createdAt: new Date(now - 3 * 864e5).toISOString() }
  );

  db.resources.push(
    { id: uid('rs'), category: 'Getting started', title: 'How do I log in to the Store App?', body: 'Select your store from the list and enter the store password shared by the admin team. Contact admin if you forget it.', audience: 'all', createdAt: now.toISOString() },
    { id: uid('rs'), category: 'Training', title: 'How is my training progress tracked?', body: 'Progress is saved automatically as you watch each training video. Reaching 90% of a video marks the model as completed.', audience: 'all', createdAt: now.toISOString() },
    { id: uid('rs'), category: 'Reports', title: 'Where are the store reports?', body: 'Training and mystery shopping reports are shared with Management through the Management Dashboard. They are not shown in the Store App.', audience: 'management', createdAt: now.toISOString() },
    { id: uid('rs'), category: 'Selling', title: 'Presenting in-house brands', body: 'Lead with design and value, let the customer try the watch on, and highlight our store-exclusive warranty and packaging.', audience: 'all', createdAt: now.toISOString() },
    { id: uid('rs'), category: 'Management', title: 'How are New / Viewed statuses decided?', body: 'A report shows "New" until you open it. Each management user has their own viewed status.', audience: 'management', createdAt: now.toISOString() }
  );

  // Some training progress
  db.stores.forEach(s => { db.progress[s.id] = { models: {}, favorites: [] }; });
  return db;
}

// Reference numbers of the original made-up demo watches (removed by the v4 migration).
const SAMPLE_REFS = MODELS.map(m => m.ref);
module.exports = { seed, SAMPLE_REFS };
