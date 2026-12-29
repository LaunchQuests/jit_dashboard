// Starter content: Features & Benefits library (from the client's requirement document §3.1),
// the three predefined assessments (§5) and the brand → assessment-category mapping.
// Everything here is only the first-run default; admins edit it in the Admin Dashboard.

// [group, name, explanation, customer benefit, selling example, technical description, keywords for matching products]
const F = [
  ['Water Protection & Durability', 'Water Resistance – 30M / 3 ATM', 'The watch can handle light splashes of water.', 'Suitable for minor splashes and everyday accidental water exposure. Not intended for swimming.', '“You can wash your hands or get caught in the rain with it – just take it off before swimming.”', 'Tested to a static pressure equivalent to 3 bar. Static test ratings do not equal a safe diving depth.', ['3 atm', '30m', '30 m']],
  ['Water Protection & Durability', 'Water Resistance – 50M / 5 ATM', 'The watch has more protection against water than a basic splash-proof watch.', 'Offers additional water protection. Suitable activities depend on the manufacturer\'s instructions.', '“It is comfortable around water in daily life. For swimming, let me show you what the manufacturer recommends for this model.”', 'Tested to a static pressure equivalent to 5 bar. Always follow the brand\'s usage chart – 5 ATM is not a diving rating.', ['5 atm', '50m', '50 m']],
  ['Water Protection & Durability', 'Water Resistance – 100M / 10 ATM', 'The watch is built for regular contact with water.', 'Suitable for swimming and some surface water activities when the manufacturer permits.', '“If you swim or holiday near the beach, this one is made for that – no need to take it off at the pool.”', 'Tested to a static pressure equivalent to 10 bar. Crown must be fully pushed in or screwed down.', ['10 atm', '100m', '100 m']],
  ['Water Protection & Durability', 'Water Resistance – 200M / 20 ATM', 'The watch is built for more demanding water activities.', 'Designed for more demanding water activities; check the model\'s specific diving certification and instructions.', '“For a customer who snorkels or dives – show the model\'s certification and the dive instructions together.”', 'Tested to a static pressure equivalent to 20 bar. Diving use requires the relevant diver\'s certification (e.g. ISO 6425) on the specific model.', ['20 atm', '200m', '200 m']],
  ['Water Protection & Durability', 'Screw-Down Crown', 'The winding crown screws into the case to seal it.', 'Helps prevent water entering through the crown when properly secured.', '“This crown locks shut like a bottle cap, which keeps water out. Just remember to screw it back after setting the time.”', 'Threaded crown tube with gaskets; water resistance relies on the crown being fully screwed down.', ['screw-down crown', 'screw down crown']],
  ['Water Protection & Durability', 'Screw-Down Case Back', 'The back of the case screws into place.', 'Provides a more secure case seal against water entry.', '“The back is screwed in rather than pressed in, giving a tighter seal – a sign of a sturdier build.”', 'Threaded case back compressing a gasket; more secure than snap-on backs.', ['screw-down case back', 'screw down case back']],
  ['Water Protection & Durability', 'Shock Resistance', 'The watch is built to handle everyday knocks.', 'Helps protect the watch from everyday impacts and vibrations within its specified limits.', '“It is built for an active day – bumps against a desk or door will not worry it.”', 'Shock-absorbing systems protect the movement; ratings such as ISO 1413 define test limits.', ['shock resistant', 'shock resistance', 'shock-resistant']],
  ['Water Protection & Durability', 'Scratch-Resistant Crystal', 'The glass is treated or chosen to resist scratches.', 'Helps maintain the appearance and clarity of the watch glass.', '“The glass keeps looking new for longer, even with daily wear.”', 'Hardness depends on the material: sapphire is harder than mineral, which is harder than acrylic.', ['scratch resistant', 'scratch-resistant']],
  ['Crystal & Glass Technology', 'Sapphire Crystal', 'A very hard, clear glass used on quality watches.', 'Highly scratch-resistant glass that helps keep the watch face looking clear.', '“This has sapphire glass – the same material used on premium watches. It is extremely hard to scratch, so the face stays clear for years.”', 'Synthetic sapphire, about 9 on the Mohs hardness scale.', ['sapphire']],
  ['Crystal & Glass Technology', 'Mineral Crystal', 'A strengthened glass that is tough and affordable.', 'Durable glass offering a practical balance between clarity, durability and affordability.', '“It is strengthened glass – tough enough for everyday wear and keeps the price sensible.”', 'Hardened mineral glass, around 5–6 on the Mohs scale.', ['mineral']],
  ['Crystal & Glass Technology', 'Acrylic Crystal', 'A light plastic glass.', 'Lightweight material that is less prone to shattering from certain impacts, but scratches more easily.', '“It will not shatter if knocked, and light scratches can usually be polished out.”', 'Acrylic (plexiglass); softer than mineral or sapphire.', ['acrylic', 'hesalite', 'plastic glass']],
  ['Crystal & Glass Technology', 'Anti-Reflective Coating', 'A coating that cuts glare on the glass.', 'Reduces reflections and improves dial readability in bright conditions.', '“Even in sunlight you can read the time easily – the glass does not throw back glare.”', 'Thin-film coating on one or both sides of the crystal.', ['anti-reflective', 'anti reflective', 'ar coating']],
  ['Crystal & Glass Technology', 'Double Sapphire Crystal', 'Sapphire glass on the front and on the see-through back.', 'Provides sapphire protection on both the front and transparent case-back side, where fitted.', '“Both the front and the display back are sapphire, so both stay scratch-free.”', 'Sapphire front crystal plus sapphire exhibition case back.', ['double sapphire']],
  ['Movement & Timekeeping', 'Quartz Movement', 'A battery-powered movement that keeps very accurate time.', 'Battery-powered, accurate timekeeping with relatively low maintenance.', '“It is very accurate and low-maintenance – just a battery change every couple of years.”', 'A battery drives a quartz crystal oscillating at 32,768 Hz.', ['quartz']],
  ['Movement & Timekeeping', 'Automatic Movement', 'A mechanical movement that winds itself as you wear it.', 'Powered by the natural movement of the wearer\'s wrist. No regular battery replacement is required.', '“No battery – it runs on the motion of your wrist. Wear it every day and it keeps going.”', 'Self-winding mechanical movement with an oscillating rotor.', ['automatic']],
  ['Movement & Timekeeping', 'Mechanical Movement', 'Traditional watchmaking with gears and springs, no battery.', 'Traditional watchmaking technology using mechanical components rather than a battery.', '“This is traditional watchmaking – springs and gears, no battery. Customers who love craftsmanship enjoy that.”', 'Mainspring-powered movement regulated by a balance wheel and escapement.', ['mechanical', 'hand-wound', 'hand wound']],
  ['Movement & Timekeeping', 'Self-Winding Movement', 'Another name for automatic: it winds itself through wrist movement.', 'Automatically winds the mainspring through wrist movement.', '“It winds itself while you wear it – nothing to remember.”', 'Rotor winds the mainspring; most also allow manual winding through the crown.', ['self-winding', 'self winding']],
  ['Movement & Timekeeping', 'Solar Movement', 'Light charges the watch.', 'Converts light into energy to operate the watch, reducing conventional battery replacement requirements.', '“Any light charges it – daylight or indoor light – so you rarely need a battery change.”', 'Solar cell under the dial charges a rechargeable cell (e.g. Citizen Eco-Drive, Casio Tough Solar).', ['solar', 'eco-drive', 'eco drive', 'tough solar']],
  ['Movement & Timekeeping', 'Power Reserve', 'How long a wound mechanical watch keeps running if you take it off.', 'Indicates how long a fully wound mechanical watch can continue running without further winding.', '“Take it off on Friday and it is still running on Monday morning.”', 'Usually 38–80 hours; some models show it on a power-reserve indicator.', ['power reserve']],
  ['Movement & Timekeeping', 'Chronometer Certified', 'The watch has passed an official accuracy test.', 'Indicates that the watch has passed the relevant independent accuracy certification tests.', '“This one is independently certified for accuracy – a mark of precision.”', 'For Swiss watches, typically COSC certification of the movement.', ['chronometer', 'cosc']],
  ['Movement & Timekeeping', 'Radio-Controlled Timekeeping', 'The watch sets itself using radio time signals.', 'Automatically synchronises time using supported radio time signals.', '“It corrects itself automatically from time signals – always exact.”', 'Receives long-wave time signals in supported regions; availability depends on location.', ['radio-controlled', 'radio controlled', 'multi-band']],
  ['Movement & Timekeeping', 'GPS Timekeeping', 'The watch uses satellites to set the time.', 'Uses satellite signals to determine or synchronise time, depending on the model.', '“Wherever you travel, it picks up the correct local time from satellites.”', 'GPS receiver adjusts time and, on some models, time zone.', ['gps']],
  ['Functional Features & Complications', 'Chronograph', 'A built-in stopwatch.', 'Built-in stopwatch to measure elapsed time.', '“Press here to start, here to stop – perfect for timing a run, a lap or cooking.”', 'Start/stop/reset pushers with elapsed-time sub-dials.', ['chronograph']],
  ['Functional Features & Complications', 'Tachymeter', 'A scale on the bezel or dial to calculate speed.', 'Helps calculate average speed over a known distance when used with a chronograph.', '“Time one kilometre with the stopwatch and the scale shows your speed – a classic motorsport feature.”', 'Scale reads units per hour from elapsed seconds over a known distance.', ['tachymeter']],
  ['Functional Features & Complications', 'GMT Function', 'Shows a second time zone with an extra hand.', 'Allows the wearer to track a second time zone. Useful for travellers and international business users.', '“If you call family abroad or travel for work, you see home time and local time at a glance.”', 'Additional 24-hour hand, often with a 24-hour bezel.', ['gmt']],
  ['Functional Features & Complications', 'Dual Time', 'Displays two time zones at once.', 'Displays two different time zones simultaneously.', '“Two time zones on one dial – ideal for frequent travellers.”', 'Second time zone shown on a sub-dial or digital display.', ['dual time', 'dual-time']],
  ['Functional Features & Complications', 'World Time', 'Shows the time in many cities around the world.', 'Allows the wearer to check the time across multiple cities or time zones.', '“Check the time in London, Dubai or New York without doing any maths.”', 'City ring or digital world-time function covering multiple zones.', ['world time', 'worldtime']],
  ['Functional Features & Complications', 'Date Display', 'Shows the date on the dial.', 'Shows the current date directly on the watch dial.', '“The date is always on your wrist – handy for signing documents.”', 'Date wheel visible through a window; months under 31 days need manual correction.', ['date']],
  ['Functional Features & Complications', 'Day-Date Display', 'Shows both the day of the week and the date.', 'Displays both the day of the week and the date.', '“You see the day and the date at a glance.”', 'Separate day and date discs.', ['day-date', 'day date']],
  ['Functional Features & Complications', 'Perpetual Calendar', 'A calendar that adjusts itself for short months and leap years.', 'Automatically accounts for varying month lengths and leap years, according to its mechanism.', '“The date stays correct even through February and leap years – no adjusting.”', 'Mechanical or electronic program accounting for month lengths and leap years.', ['perpetual calendar']],
  ['Functional Features & Complications', 'Moon Phase', 'Shows the current phase of the moon.', 'Displays the current phase of the moon.', '“A beautiful classic detail – the moon on the dial follows the real moon.”', 'Moon disc advancing once per lunar cycle (~29.5 days).', ['moon phase', 'moonphase']],
  ['Functional Features & Complications', 'Alarm Function', 'The watch can alert you at a set time.', 'Provides an audible or other model-specific alert at a preset time.', '“Set a reminder for a meeting or medicine without taking out your phone.”', 'Audible, vibrating or visual alert, depending on the model.', ['alarm']],
  ['Functional Features & Complications', 'Countdown Timer', 'Counts down from a time you set.', 'Helps the wearer track a preset countdown period.', '“Great for workouts, parking meters or cooking – it tells you when time is up.”', 'Preset countdown with an alert at zero.', ['countdown', 'timer']],
  ['Functional Features & Complications', 'Small Seconds', 'The seconds are shown on a small separate dial.', 'Displays seconds in a separate sub-dial.', '“A classic look – the seconds run on their own little dial.”', 'Running seconds on a sub-dial, usually at 6 or 9 o\'clock.', ['small seconds']],
  ['Visibility & Display', 'Luminous Hands', 'The hands glow in the dark.', 'Helps the wearer read the time in low-light conditions.', '“In the cinema or at night the hands glow, so you can still read the time.”', 'Photoluminescent compound (e.g. Super-LumiNova) charged by light.', ['luminous', 'lume', 'superluminova', 'super-luminova']],
  ['Visibility & Display', 'Luminous Hour Markers', 'The hour markers glow in the dark.', 'Improves visibility of time indicators in darkness.', '“The markers glow too, so the whole dial is readable in the dark.”', 'Photoluminescent compound on the indexes.', ['luminous markers', 'luminous hour']],
  ['Visibility & Display', 'LED Backlight', 'A light illuminates the display at the press of a button.', 'Illuminates the display for easier reading in darkness.', '“Press this button and the whole display lights up.”', 'LED illumination on digital or analog-digital models.', ['led', 'backlight', 'illuminator']],
  ['Visibility & Display', 'Digital Display', 'The time and functions are shown as numbers.', 'Provides clear numerical time and other information.', '“Clear numbers – no reading hands – plus stopwatch, alarm and more.”', 'LCD or similar digital display.', ['digital', 'lcd']],
  ['Visibility & Display', 'Skeleton Dial', 'The dial is cut away so you can see the movement.', 'Allows customers to see the internal movement and mechanical components.', '“You can see the movement working right through the dial – a real conversation piece.”', 'Openworked dial and/or movement bridges.', ['skeleton']],
  ['Visibility & Display', 'Open Heart Design', 'A window on the dial shows the moving balance wheel.', 'Offers a view of selected moving components of the mechanical movement.', '“Watch the heart of the movement beating through this opening.”', 'Aperture over the balance wheel of a mechanical movement.', ['open heart', 'open-heart']],
  ['Visibility & Display', 'Anti-Reflective Glass', 'Glass that reduces glare.', 'Helps reduce glare and improve visibility.', '“Even under shop lights you can read it clearly.”', 'Crystal with anti-reflective treatment.', ['anti-reflective glass']],
  ['Materials, Construction & Design', 'Stainless Steel Case', 'The case is made from stainless steel.', 'Durable, corrosion-resistant construction suitable for everyday use.', '“Stainless steel is strong and will not rust – it keeps its shine with daily wear.”', 'Typically 316L stainless steel.', ['stainless steel']],
  ['Materials, Construction & Design', 'Titanium Case', 'The case is made from titanium.', 'Lightweight construction with good corrosion resistance.', '“Feel how light it is – titanium is strong but much lighter than steel, and gentle on skin.”', 'Grade 2 or Grade 5 titanium; around 40% lighter than steel.', ['titanium']],
  ['Materials, Construction & Design', 'Ceramic Bezel', 'The bezel ring is made of ceramic.', 'Offers scratch resistance and retains its appearance well.', '“The ceramic bezel keeps its colour and finish for years – it resists scratches and fading.”', 'High-tech ceramic insert, very hard and fade-resistant.', ['ceramic bezel']],
  ['Materials, Construction & Design', 'Ceramic Case', 'The case is made of ceramic.', 'Provides a distinctive finish and excellent scratch resistance, depending on construction.', '“Ceramic feels smooth and warm on the wrist and is very hard to scratch.”', 'High-tech ceramic (e.g. zirconium oxide); hard and light.', ['ceramic']],
  ['Materials, Construction & Design', 'Sapphire Case Back', 'A transparent back shows the movement.', 'Allows customers to view the watch\'s internal movement.', '“Turn it over – you can see the movement through the back.”', 'Exhibition case back fitted with sapphire crystal.', ['exhibition case back', 'transparent case back', 'sapphire case back']],
  ['Materials, Construction & Design', 'Rotating Bezel', 'The ring around the dial turns.', 'Helps measure elapsed time or perform specific timing functions.', '“Line up the marker when you start – it shows how much time has passed.”', 'Rotating bezel with minute or other scale.', ['rotating bezel']],
  ['Materials, Construction & Design', 'Unidirectional Bezel', 'The bezel turns only one way.', 'Designed for dive-time measurement with reduced risk of accidentally indicating less elapsed time.', '“It only turns one way, so a knock can never make you think you have more air than you do – a real diver\'s feature.”', 'Ratcheted bezel rotating anticlockwise only.', ['unidirectional']],
  ['Materials, Construction & Design', 'Stainless Steel Bracelet', 'A metal bracelet made of steel links.', 'Durable metal strap suitable for regular use.', '“A steel bracelet is tough, easy to clean and goes with everything.”', 'Solid or folded links; length adjusted by removing links.', ['stainless steel bracelet', 'metal bracelet', 'bracelet']],
  ['Materials, Construction & Design', 'Leather Strap', 'A strap made of leather.', 'Offers a classic and formal appearance.', '“Leather is classic and comfortable – perfect for office and formal wear.”', 'Genuine or embossed leather; keep away from prolonged water exposure.', ['leather']],
  ['Materials, Construction & Design', 'Silicone / Rubber Strap', 'A soft, flexible strap.', 'Lightweight, flexible and practical for active use.', '“Ideal for the gym or the beach – light, flexible and easy to rinse.”', 'Silicone or rubber compounds; water-friendly.', ['silicone', 'rubber', 'resin']],
  ['Materials, Construction & Design', 'PVD Coating', 'A thin durable coating that gives the watch a colour such as gold or black.', 'Provides a decorative surface finish, such as gold or black, depending on the coating.', '“The gold colour is a durable PVD coating, so it holds its colour well with care.”', 'Physical vapour deposition of a thin hard film over steel.', ['pvd', 'ion plated', 'ip ']]
];

function features(uid, now) {
  return F.map(([group, name, explanation, benefit, selling, technical, keywords], i) => ({ id: uid('ft'), group, name, explanation, benefit, selling, technical, keywords, order: i, active: true, createdAt: now }));
}

// Assessments: one predefined test per category, 10 questions each, one correct answer.
const TESTS = {
  fashion: {
    title: 'Fashion Brand', desc: 'Fashion and lifestyle watch brands, styling and customer service', icon: 'tag',
    q: [
      ['What does a 5 ATM / 50M water resistance rating mean for the customer?', ['The watch is safe for scuba diving', 'Added protection against water; suitable activities depend on the manufacturer\'s instructions', 'The watch must never touch water', 'The watch is completely waterproof'], 1],
      ['Which strap is usually the best suggestion for formal or office wear?', ['Silicone', 'Leather', 'Nylon', 'Rubber'], 1],
      ['Michael Kors, Guess, Armani Exchange and Fossil are best described as:', ['Swiss luxury manufactures', 'Fashion and lifestyle watch brands', 'Dive-watch specialists', 'Smartwatch-only brands'], 1],
      ['Most fashion-brand watches are powered by which movement?', ['Quartz', 'Tourbillon', 'Hand-wound mechanical', 'Spring Drive'], 0],
      ['A customer wants a watch to match her gold jewellery. What should you suggest first?', ['A black rubber strap', 'A gold-tone or rose-gold finish', 'A digital watch', 'A titanium case'], 1],
      ['What does a PVD coating provide?', ['Extra water resistance', 'A durable decorative finish, such as gold or black', 'A longer battery life', 'An automatic movement'], 1],
      ['What is the best first step when a customer walks into the store?', ['Show the most expensive watch', 'Greet them and ask what they are looking for or the occasion', 'Talk about discounts', 'Wait for them to ask'], 1],
      ['Which watch glass scratches most easily?', ['Sapphire', 'Mineral', 'Acrylic', 'Anti-reflective sapphire'], 2],
      ['A typical multi-function fashion watch shows:', ['Day, date and 24-hour indicators on sub-dials', 'Only hours and minutes', 'Heart rate and GPS', 'Moon phase and tourbillon'], 0],
      ['When a customer is buying a watch as a gift, what should you always mention?', ['The warranty and gift packaging', 'The store\'s opening hours', 'How to open the case back', 'Competitor prices'], 0]
    ]
  },
  manufacturer: {
    title: 'Watch Manufacturer Brand', desc: 'Watchmaking brands, movements and functions', icon: 'cog',
    q: [
      ['Which of these is a watch manufacturer brand that makes its own movements?', ['Guess', 'Seiko', 'DKNY', 'Coach'], 1],
      ['Citizen Eco-Drive watches are powered by:', ['A rechargeable cell charged by light', 'Wrist movement only', 'A USB cable', 'A standard battery changed every year'], 0],
      ['An automatic movement is powered by:', ['A battery', 'The natural movement of the wearer\'s wrist', 'Solar light', 'Radio signals'], 1],
      ['What is a chronograph?', ['A built-in stopwatch', 'A moon-phase display', 'A second time zone', 'A type of strap'], 0],
      ['A tachymeter scale is used to:', ['Measure water depth', 'Calculate average speed over a known distance', 'Show the date', 'Set the alarm'], 1],
      ['Casio G-Shock watches are best known for:', ['Shock resistance and toughness', 'Gold cases', 'Hand-wound movements', 'Ceramic bezels'], 0],
      ['What does a GMT function allow the wearer to do?', ['Track a second time zone', 'Measure heart rate', 'Measure speed', 'See the moon phase'], 0],
      ['What is the main advantage of a quartz movement?', ['It never needs a battery', 'Accurate timekeeping with low maintenance', 'It winds itself', 'It shows the moon phase'], 1],
      ['A 100M / 10 ATM watch is generally suitable for:', ['Swimming and some surface water activities, when the manufacturer permits', 'Deep-sea saturation diving', 'Only light splashes', 'No contact with water'], 0],
      ['What does the power reserve of a mechanical watch tell you?', ['How long a fully wound watch runs without further winding', 'The battery percentage', 'The water resistance', 'The case size'], 0]
    ]
  },
  luxury: {
    title: 'Luxury Brand', desc: 'Swiss and luxury watchmaking, materials and premium selling', icon: 'gem',
    q: [
      ['What is the key benefit of a sapphire crystal?', ['It is very scratch-resistant', 'It is the cheapest glass', 'It is made of plastic', 'It glows in the dark'], 0],
      ['Rado is especially known for using:', ['High-tech ceramic', 'Rubber cases', 'Acrylic glass', 'Paper dials'], 0],
      ['What does "Chronometer certified" mean?', ['The watch has a stopwatch', 'The watch passed independent accuracy certification tests', 'The watch is solar powered', 'The watch is water resistant to 200M'], 1],
      ['What does a screw-down crown help with?', ['Preventing water entering through the crown', 'Making the watch lighter', 'Showing the date', 'Charging the battery'], 0],
      ['Why does a diver\'s bezel turn in one direction only?', ['To look better', 'To avoid accidentally showing less elapsed dive time', 'To set the date', 'To wind the watch'], 1],
      ['A sapphire (transparent) case back lets the customer:', ['See the movement inside the watch', 'Charge the watch with light', 'Change the strap', 'Read the time at night'], 0],
      ['Which of these is a Swiss luxury watch brand?', ['Longines', 'Guess', 'Casio', 'Fossil'], 0],
      ['What is the best approach with a customer looking at a luxury watch?', ['Rush to discuss discounts', 'Understand their needs, explain craftsmanship and heritage, and let them try it on', 'Only talk about the price', 'Leave them alone'], 1],
      ['What is the benefit of a ceramic bezel?', ['It resists scratches and keeps its appearance', 'It makes the watch waterproof', 'It powers the watch', 'It is softer than steel'], 0],
      ['An automatic luxury watch should be serviced:', ['Never', 'Periodically, as recommended by the manufacturer', 'Every week', 'Only when the glass breaks'], 1]
    ]
  }
};
const TEST_KEYS = ['fashion', 'manufacturer', 'luxury'];
function tests(uid) {
  const out = {};
  for (const k of TEST_KEYS) {
    const t = TESTS[k];
    out[k] = { title: t.title, desc: t.desc, icon: t.icon, questions: t.q.map(([q, options, c]) => ({ id: uid('q'), q, options, correct: [c], multi: false })) };
  }
  return out;
}

// Which assessment category each brand belongs to (admin can change it per brand).
const SEGMENT = {
  luxury: ['Rado', 'Longines', 'Tissot', 'Movado', 'Ebel', 'Sevenfriday', 'Bulova', 'Bomberg'],
  fashion: ['Guess', 'Fossil', 'Michael Kors', 'Calvin Klein', 'Boss', 'Versace', 'Emporio Armani', 'Armani Exchange', 'Daniel Wellington', 'DKNY', 'GC', 'Ferragamo', 'Coach', 'Philipp Plein', 'Plein Sports', 'Diesel', 'Furla', 'UCB', 'Swarovski', 'Versus', 'Nautica', 'Skagen', 'Aston Martin', 'Hello', 'Spiky', 'Unltd', 'Exaequo', 'Obaku', 'Pierre Lannier']
};
const IN_HOUSE = ['Mont Neo', 'Just In Time'];
function segmentOf(brandName) {
  for (const [k, list] of Object.entries(SEGMENT)) if (list.some(n => n.toLowerCase() === String(brandName).toLowerCase())) return k;
  return 'manufacturer';
}

module.exports = { features, tests, TEST_KEYS, segmentOf, IN_HOUSE };
