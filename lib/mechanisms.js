// Mechanisms knowledge library – initial content (client Phase 2 document, section 2.3).
// kind distinguishes what a mechanism IS (the document asks for this explicitly):
//   architecture – how the movement keeps time (mechanical, quartz, Spring Drive)
//   winding      – how a mechanical mainspring is wound (automatic, manual)
//   energy       – where an electronic movement's energy comes from (solar, kinetic)
//   advanced     – other specialised technologies
//   complication – an extra function added to a movement (not a power source)
const KINDS = {
  architecture: 'Movement type',
  winding: 'Winding method',
  energy: 'Energy source',
  advanced: 'Specialised technology',
  complication: 'Complication'
};

const M = [];
const add = o => M.push(o);

add({
  key: 'mechanical', name: 'Mechanical Watch Movements', kind: 'architecture', diagram: 'mechanical', featured: false,
  tagline: 'Spring-powered watches regulated by a balance wheel',
  summary: 'Mechanical watches use a mainspring to store energy. This energy is released through a gear train and regulated by an escapement and balance assembly. There is no battery – the watch runs entirely on stored mechanical energy.',
  steps: [
    'The mainspring is wound – either automatically by wrist movement or by turning the crown.',
    'The wound mainspring slowly unwinds and releases energy into the gear train.',
    'The escapement releases that energy in tiny, even steps.',
    'The balance wheel swings back and forth at a steady rate, controlling how fast the escapement releases energy.',
    'The gear train turns the hands at the correct speed.'
  ],
  typesTitle: 'Two primary winding methods',
  types: [
    { name: 'Automatic', how: 'A rotor turned by wrist movement winds the mainspring.', benefit: 'No daily winding when the watch is worn regularly.' },
    { name: 'Manual / Hand-Wound', how: 'The wearer winds the mainspring by turning the crown.', benefit: 'A traditional, hands-on ownership experience.' }
  ],
  differences: 'Automatic and manual watches share the same basic architecture (mainspring, gear train, escapement, balance). The only difference is how the mainspring is wound.',
  advantages: ['No battery needed', 'Traditional watchmaking craftsmanship', 'Smooth, sweeping seconds hand', 'Can last for generations with servicing'],
  limitations: ['Less accurate than quartz – a few seconds a day is normal', 'Needs periodic servicing by a watchmaker', 'Sensitive to strong magnetism and hard knocks', 'Stops when the power reserve runs out'],
  benefits: ['A watch with a living, beating movement', 'An heirloom that can be serviced and passed on', 'Often visible through a transparent case back'],
  suits: ['Customers who value craftsmanship and tradition', 'Collectors and first-time "proper watch" buyers', 'Gift buyers looking for something meaningful'],
  salesExplanation: '“This watch runs on a spring, not a battery. Inside, tiny gears and a balance wheel beat several times a second to keep time – it is traditional watchmaking you can see through the case back.”',
  examples: ['ETA 2824-2 and Sellita SW200 (widely used Swiss automatic calibres)', 'Seiko NH35 / 4R35 (widely used Japanese automatic calibres)'],
  important: 'Mechanical is the movement type. Automatic and manual describe only how the mainspring is wound.'
});

add({
  key: 'automatic', name: 'Automatic Mechanism', kind: 'winding', diagram: 'automatic', featured: true,
  tagline: 'Self-winding mechanical watches',
  summary: 'An automatic watch uses the movement of the wearer\'s wrist to wind its mainspring. A rotor inside the watch moves as the wrist moves, transferring energy to the mainspring through a winding mechanism. It does not generally require daily manual winding when worn regularly.',
  steps: [
    'The wearer moves their wrist.',
    'The rotor inside the watch rotates.',
    'The winding mechanism transfers energy to the mainspring.',
    'The mainspring stores energy.',
    'The stored energy powers the watch movement.'
  ],
  typesTitle: 'Different types of automatic mechanisms',
  types: [
    { name: 'Central Rotor Automatic', how: 'Rotor is positioned centrally and rotates to wind the mainspring.', benefit: 'Convenient self-winding without daily manual winding when worn regularly.' },
    { name: 'Bidirectional Winding', how: 'Rotor winds the mainspring in both directions.', benefit: 'Efficient winding through wrist movement in either direction.' },
    { name: 'Unidirectional Winding', how: 'Rotor winds the mainspring in one direction only.', benefit: 'A specific winding system used in various mechanical movements.' },
    { name: 'Micro-Rotor Automatic', how: 'A smaller rotor is integrated within the movement rather than mounted over it.', benefit: 'Allows a thinner movement design while retaining automatic winding.' },
    { name: 'Peripheral Rotor', how: 'Rotor is positioned around the outer edge of the movement.', benefit: 'Allows a more open view of the movement and can support thinner construction.' },
    { name: 'Bumper Automatic', how: 'Uses a limited-travel oscillating weight that moves back and forth rather than completing full rotations.', benefit: 'An interesting historical automatic winding technology.' },
    { name: 'Full-Rotor Automatic', how: 'Uses a rotor capable of rotating fully around its axis.', benefit: 'Provides automatic winding through wrist motion.' }
  ],
  typeNote: 'Bidirectional and unidirectional winding describe winding behaviour, whereas central, micro and peripheral describe rotor placement. They are not all mutually exclusive categories – a watch can have a central rotor that winds in both directions.',
  differences: 'Rotor placement (central, micro, peripheral) affects how thick the watch is and how much of the movement you can see. Winding direction (bidirectional or unidirectional) affects how efficiently wrist movement is turned into stored energy. Bumper automatics are a historical design; full-rotor designs are what customers will see in almost every modern automatic.',
  advantages: ['No regular manual winding while sufficiently worn', 'No conventional battery required', 'Traditional mechanical craftsmanship', 'A wide variety of movement designs'],
  limitations: ['Stops if not worn for longer than its power reserve (often around 1.5 to 3.5 days, depending on the movement)', 'Less accurate than quartz', 'Needs periodic servicing', 'Usually thicker and heavier than an equivalent quartz watch'],
  benefits: ['Wear it and it keeps itself running', 'A smooth sweeping seconds hand', 'A visible, moving rotor through a display case back on many models'],
  suits: ['Customers who wear their watch daily', 'Buyers who want a mechanical watch without the routine of winding', 'Gifting for milestones – graduation, wedding, promotion'],
  salesExplanation: '“An automatic watch winds itself through wrist movement. If it is not worn for a period, it may stop once its power reserve is exhausted. It can then be restarted by winding or setting it according to the manufacturer\'s instructions.”',
  examples: ['Tissot Powermatic 80 (up to 80 hours power reserve)', 'Seiko 5 Sports (Seiko 4R / NH automatic calibres)', 'Unidirectional winding: Valjoux / ETA 7750 chronograph calibre', 'Bidirectional winding: ETA 2824-2', 'Micro-rotor: Chopard L.U.C 96 calibre', 'Peripheral rotor: Carl F. Bucherer calibre CFB A1000'],
  important: 'Automatic is a winding method for a mechanical movement. It is not the same as kinetic, which generates electricity.'
});

add({
  key: 'manual', name: 'Manual / Hand-Wound Mechanism', kind: 'winding', diagram: 'manual', featured: true,
  tagline: 'Hand-wound mechanical watches',
  summary: 'A manual watch requires the wearer to wind the crown to tighten the mainspring and store energy. The watch then uses this stored energy to operate. It does not wind itself through wrist movement.',
  steps: [
    'The wearer turns the crown, usually clockwise, until resistance is felt (do not force it).',
    'The crown turns the winding wheels, which tighten the mainspring.',
    'The mainspring stores energy.',
    'The escapement and balance wheel release that energy at a steady rate.',
    'The watch runs until the power reserve is used – then it is wound again, usually once a day.'
  ],
  typesTitle: 'Different manual mechanism characteristics',
  types: [
    { name: 'Traditional Hand-Wound', how: 'The wearer manually winds the mainspring using the crown.', benefit: 'Traditional watchmaking experience and direct interaction with the watch.' },
    { name: 'Manual Mechanical with Small Seconds', how: 'Features a separate sub-dial for seconds.', benefit: 'Distinctive traditional dial design.' },
    { name: 'Manual Mechanical with Power Reserve', how: 'Displays the remaining stored energy.', benefit: 'Helps the wearer know when winding is required.' },
    { name: 'High-Frequency Manual Movement', how: 'Uses a higher balance oscillation frequency.', benefit: 'Can provide specific timekeeping characteristics depending on its design.' },
    { name: 'Complicated Hand-Wound Movement', how: 'Incorporates additional functions such as a chronograph or calendar.', benefit: 'Combines traditional mechanics with advanced watchmaking functions.' }
  ],
  differences: 'Compared with an automatic, a manual watch has no rotor. This often makes it thinner and lets the customer see more of the movement, but it must be wound by hand regularly.',
  advantages: ['Often thinner than an automatic (no rotor)', 'An unobstructed view of the movement on display-back models', 'A daily ritual many enthusiasts enjoy', 'No battery required'],
  limitations: ['Must be wound regularly – it will stop if forgotten', 'Over-forcing the crown at full wind should be avoided', 'Less accurate than quartz', 'Needs periodic servicing'],
  benefits: ['A personal connection with the watch every morning', 'Slim, elegant designs', 'Pure traditional watchmaking'],
  suits: ['Watch enthusiasts and collectors', 'Customers who enjoy tradition and ritual', 'Dress-watch buyers who want a slim case'],
  salesExplanation: '“A manual watch needs to be wound regularly by hand. It does not automatically wind itself through wrist movement. Most people wind it once every morning – it takes a few seconds.”',
  examples: ['Hamilton Khaki Field Mechanical (H-50 hand-wound calibre)', 'Omega Speedmaster Professional “Moonwatch” (hand-wound chronograph)', 'Nomos Tangente (hand-wound)'],
  important: 'Tell customers to stop winding when they feel resistance.'
});

add({
  key: 'quartz', name: 'Quartz Mechanism', kind: 'architecture', diagram: 'quartz', featured: true,
  tagline: 'Battery-powered timekeeping',
  summary: 'Quartz watches use a battery or another electrical energy source to power an electronic circuit. A quartz crystal vibrates at a stable frequency (32,768 times a second in most watches), which is used for timekeeping.',
  steps: [
    'The battery (or another energy source) sends electricity to the circuit.',
    'The electricity makes the tiny quartz crystal vibrate at a very stable frequency.',
    'The circuit counts the vibrations and sends one pulse every second.',
    'Each pulse drives a small stepping motor (coil).',
    'The motor turns the gears and hands – which is why the seconds hand ticks once a second.'
  ],
  typesTitle: 'Different types of quartz mechanisms',
  types: [
    { name: 'Standard Quartz', how: 'Uses a quartz crystal and electronic circuit to regulate time.', benefit: 'Reliable, accurate and generally low-maintenance timekeeping.' },
    { name: 'Analog Quartz', how: 'Uses motor-driven hands to display the time.', benefit: 'Traditional watch appearance with quartz accuracy.' },
    { name: 'Digital Quartz', how: 'Displays time using digital numerals.', benefit: 'Easy-to-read digital information.' },
    { name: 'Chronograph Quartz', how: 'Uses quartz timekeeping with stopwatch functionality.', benefit: 'Practical timing functions.' },
    { name: 'High-Accuracy Quartz', how: 'Uses advanced temperature compensation or other precision techniques.', benefit: 'Improved accuracy compared with ordinary quartz movements.' },
    { name: 'Thermo-Compensated Quartz', how: 'Compensates for temperature-related changes in quartz frequency.', benefit: 'Better timekeeping stability across temperature variations.' },
    { name: 'Multi-Function Quartz', how: 'Combines multiple electronic functions such as alarm, calendar and world time.', benefit: 'Several practical functions in one watch.' },
    { name: 'Meca-Quartz', how: 'Combines quartz timekeeping with mechanical-style chronograph operation.', benefit: 'Quartz accuracy with a more traditional chronograph feel.' },
    { name: 'Tuning Fork Movement', how: 'Uses an electronically driven tuning fork to regulate time.', benefit: 'A historically important electronic timekeeping technology.' }
  ],
  differences: 'Analog and digital describe how the time is shown. Chronograph and multi-function describe extra functions. High-accuracy and thermo-compensated quartz describe how precisely the crystal\'s frequency is controlled. Meca-quartz is a hybrid with a mechanical chronograph module.',
  advantages: ['Very accurate – typically within about ±15 to 20 seconds a month', 'Low maintenance – usually only a battery change every few years', 'Affordable and robust', 'Slim and light designs are possible'],
  limitations: ['Battery needs replacing (unless solar or kinetic)', 'Ticking seconds hand rather than a sweep', 'Less traditional appeal for collectors', 'Leaking old batteries can damage the movement – replace on time'],
  benefits: ['Grab-and-go accuracy – no winding or adjusting', 'Great value', 'Huge range of styles and functions'],
  suits: ['Everyday wearers who want accuracy and convenience', 'Fashion and gifting purchases', 'Students and first watches', 'Customers who own several watches and switch between them'],
  salesExplanation: '“This is a quartz watch. A battery powers a tiny quartz crystal that keeps very accurate time – you just wear it. The battery usually lasts a few years and is quick to change.”',
  examples: ['Casio, Timex and Fossil quartz ranges', 'Tissot PRX quartz', 'Thermo-compensated: Grand Seiko 9F calibres; Citizen Caliber 0100', 'Meca-quartz: Seiko VK63 / VK64 chronograph calibres', 'Tuning fork: Bulova Accutron (1960)'],
  important: 'Quartz describes how time is regulated. Solar and kinetic watches are quartz watches with a different energy source.'
});

add({
  key: 'solar', name: 'Solar Mechanism', kind: 'energy', diagram: 'solar', featured: true,
  tagline: 'Light-powered watches',
  summary: 'Solar watches convert light into electrical energy using photovoltaic cells, usually integrated into or beneath the dial. The generated energy is stored in a rechargeable cell and used to operate the watch – which is a quartz watch inside.',
  steps: [
    'Natural or artificial light passes through the crystal and the (light-permeable) dial.',
    'A solar cell under the dial converts the light into electricity.',
    'The electricity charges a rechargeable cell inside the watch.',
    'The stored energy powers a quartz movement.',
    'When fully charged, the watch keeps running in the dark for a long time – how long depends on the model.'
  ],
  typesTitle: 'Different types of solar mechanisms',
  types: [
    { name: 'Solar Quartz', how: 'Uses light energy to power a quartz movement.', benefit: 'Reduces the need for conventional battery replacement.' },
    { name: 'Light-Powered Hybrid', how: 'Combines light charging with additional electronic functions.', benefit: 'Convenient operation with multiple features.' },
    { name: 'Eco-Drive Technology', how: 'Citizen\'s proprietary light-powered watch technology.', benefit: 'Uses natural and artificial light as an energy source.' },
    { name: 'Tough Solar', how: 'Casio\'s light-powered watch technology.', benefit: 'Supports convenient charging through light exposure.' }
  ],
  differences: 'Eco-Drive (Citizen) and Tough Solar (Casio) are brand names for solar technology. The principle is the same: light charges a rechargeable cell that powers a quartz movement.',
  advantages: ['No routine battery replacement', 'Quartz accuracy', 'Charges from sunlight or indoor light', 'Environment-friendly – fewer disposable batteries'],
  limitations: ['Needs regular light exposure – keeping it in a drawer for months can drain it', 'Dial designs are limited by the need for light to reach the cell', 'The rechargeable cell may need replacing after many years'],
  benefits: ['Wear it and forget about batteries', 'Accurate, reliable everyday watch', 'An eco-friendly choice'],
  suits: ['Customers who dislike battery changes', 'Outdoor, travel and sports users', 'Eco-conscious buyers'],
  salesExplanation: '“This watch charges itself from light – sunlight or even room light. You don\'t need regular battery changes; just don\'t keep it in a dark drawer for months.”',
  examples: ['Citizen Eco-Drive', 'Casio G-Shock and Pro Trek Tough Solar', 'Seiko Solar'],
  important: 'Solar is an energy source, not a separate way of keeping time – the timekeeping is quartz.'
});

add({
  key: 'kinetic', name: 'Kinetic Mechanism', kind: 'energy', diagram: 'kinetic', featured: true,
  tagline: 'Movement-generated electrical energy',
  summary: 'A kinetic watch converts the movement of the wearer\'s wrist into electrical energy through a generator. This energy is stored and used to power the quartz timekeeping system.',
  steps: [
    'Wrist movement turns an oscillating weight (rotor) inside the watch.',
    'The rotor spins a tiny generator at high speed through a gear train.',
    'The generator produces electricity.',
    'The electricity is stored in a rechargeable capacitor or cell.',
    'The stored energy powers a quartz movement.'
  ],
  typesTitle: '',
  types: [],
  differences: 'A kinetic watch looks like an automatic from the back because it also has a rotor – but the rotor makes electricity instead of winding a spring.',
  advantages: ['No routine battery replacement', 'Quartz accuracy', 'Charges simply by being worn'],
  limitations: ['Must be worn (or charged) regularly', 'The rechargeable cell eventually needs replacement', 'Fewer new models than solar today'],
  benefits: ['Quartz accuracy powered by your own movement', 'No battery changes in normal use'],
  suits: ['Active customers who wear one watch daily', 'Buyers who like the automatic idea but want quartz accuracy'],
  salesExplanation: '“Your wrist movement charges this watch – it turns a tiny generator that makes electricity. You get quartz accuracy without changing batteries, as long as you wear it regularly.”',
  examples: ['Seiko Kinetic (introduced in 1988)'],
  important: 'Kinetic is not the same as an ordinary automatic mechanical watch. An automatic mechanical watch stores energy in a mainspring, whereas a kinetic watch generates electrical energy.'
});

add({
  key: 'springdrive', name: 'Spring Drive', kind: 'architecture', diagram: 'springdrive', featured: true,
  tagline: 'Mechanical energy with electronic regulation',
  summary: 'Spring Drive is a specialised technology developed by Seiko. It combines a mechanical mainspring as the energy source, a mechanical gear train, and an electronic regulation system called the Tri-synchro Regulator. There is no battery.',
  steps: [
    'The mainspring is wound (automatically or by hand, depending on the model).',
    'The mainspring drives the gear train, as in a mechanical watch.',
    'At the end of the gear train, a glide wheel turns and generates a small amount of electricity.',
    'That electricity powers a quartz crystal and an integrated circuit, which compare the glide wheel\'s speed with the crystal.',
    'An electromagnetic brake gently slows the glide wheel to exactly the right speed – giving a perfectly smooth seconds hand.'
  ],
  typesTitle: '',
  types: [],
  differences: 'A normal mechanical watch regulates time with an escapement and balance wheel. Spring Drive replaces them with the Tri-synchro Regulator – so it has no ticking escapement at all.',
  advantages: ['Highly accurate for a spring-powered watch (Seiko specifies about ±1 second a day for many Spring Drive calibres)', 'A uniquely smooth, gliding seconds hand', 'No battery'],
  limitations: ['Premium price', 'Specialist servicing', 'Available mainly from Seiko and Grand Seiko'],
  benefits: ['Combines mechanical watchmaking with electronic time regulation', 'Provides highly accurate timekeeping for a mechanical-energy-powered watch', 'Features a distinctive smooth-gliding seconds hand'],
  suits: ['Enthusiasts who want something technically unique', 'Customers who value both tradition and precision', 'Luxury buyers'],
  salesExplanation: '“Spring Drive is powered by a spring, like a mechanical watch, but regulated electronically – so it is far more accurate and the seconds hand glides without ticking. Only Seiko makes it.”',
  examples: ['Grand Seiko Spring Drive (for example calibre 9R65)', 'Seiko Prospex LX'],
  important: 'Spring Drive is its own movement type: mechanical energy, electronic regulation.'
});

// H. Other advanced and specialised mechanisms
const ADV = [
  ['radio', 'Atomic / Radio-Controlled', 'radio', 'Uses radio signals from precision time standards to synchronise the watch, depending on the model.', ['The watch receives a radio time signal (usually at night) from a transmitter linked to an atomic clock.', 'It corrects its time and date automatically.', 'Between signals it keeps time as a quartz watch.'], ['Automatically corrected time', 'Adjusts for daylight saving in supported regions'], ['Depends on signal coverage – India has no domestic time-signal transmitter, so reception is limited and depends on location and model'], '“This watch corrects itself using radio time signals where coverage is available.”', ['Casio Wave Ceptor / Multi-Band 6', 'Citizen radio-controlled models']],
  ['gps', 'GPS Solar', 'gps', 'Uses GPS satellite signals for time and time-zone synchronisation, with light-powered energy in applicable models.', ['The watch receives signals from GPS satellites.', 'It sets the exact time and, on many models, the local time zone.', 'A solar cell keeps it charged.'], ['Correct time almost anywhere outdoors', 'Automatic time-zone adjustment for travellers', 'Solar powered'], ['Needs an open view of the sky to receive signals', 'Premium price'], '“Press a button outdoors and this watch sets itself to the exact local time from GPS satellites – ideal for frequent travellers.”', ['Seiko Astron GPS Solar', 'Citizen Satellite Wave GPS']],
  ['smarthybrid', 'Smart Hybrid', 'smart', 'Combines conventional watch styling or mechanical elements with electronic connectivity or functions.', ['A normal-looking analogue watch hides a Bluetooth chip and sensors.', 'It connects to a phone app.', 'Notifications and activity are shown with the hands or a small display.'], ['Classic look with smart features', 'Long battery life compared with smartwatches'], ['Fewer features than a full smartwatch', 'Needs a phone app'], '“It looks like a classic watch, but it connects to your phone for notifications and step counting.”', ['Fossil Hybrid smartwatches']],
  ['smartwatch', 'Smartwatch Movement', 'smart', 'Uses electronic processors, sensors and software to display time and provide connected functions.', ['A processor runs software on a touchscreen.', 'Sensors measure activity, heart rate and more.', 'It connects to a phone for apps and notifications.'], ['Apps, fitness and health tracking', 'Customisable watch faces'], ['Needs charging every day or every few days', 'Software updates and phone compatibility matter'], '“A smartwatch is a small computer on your wrist – fitness, notifications and apps.”', ['Apple Watch', 'Samsung Galaxy Watch']],
  ['connected', 'Connected Quartz', 'smart', 'Quartz-based watch with Bluetooth or other electronic connectivity.', ['A quartz movement keeps time.', 'Bluetooth links the watch to a phone app.', 'The app can set time, alarms and world time.'], ['Quartz reliability with phone convenience', 'Long battery life'], ['Requires the companion app for some functions'], '“It is a quartz watch that syncs time and settings from your phone.”', ['Casio G-Shock Bluetooth models']],
  ['electromech', 'Electro-Mechanical', 'quartz', 'Combines mechanical components and electrical systems to operate or regulate timekeeping.', ['A battery powers an electrical circuit or coil.', 'The electricity drives or regulates mechanical parts such as a balance.'], ['Historically important step between mechanical and quartz'], ['Mostly historical – rare in new watches'], '“These were among the first battery-powered watches, before quartz.”', ['Hamilton Electric 500 (1957, one of the first battery-powered watches)']]
];
ADV.forEach(([key, name, diagram, summary, steps, advantages, limitations, sales, examples]) => add({ key, name, kind: 'advanced', diagram, featured: false, tagline: summary.split(',')[0].replace(/\.$/, ''), summary, steps, types: [], typesTitle: '', differences: '', advantages, limitations, benefits: advantages, suits: [], salesExplanation: sales, examples, important: '' }));

// I. Mechanical movement complications
const COMP = [
  ['chronograph', 'Chronograph', 'Stopwatch functionality integrated into the watch.', 'Start, stop and reset pushers control extra hands that time events.', 'Timing sport, cooking, parking or meetings.', '“The pushers turn on a built-in stopwatch – press to start, press to stop, the lower one resets.”'],
  ['flyback', 'Flyback Chronograph', 'Allows a chronograph to reset and restart in one operation.', 'Pressing the reset pusher while timing returns the hand to zero and restarts it immediately.', 'Timing consecutive laps or intervals quickly – historically used by pilots.', '“One press resets and restarts the stopwatch – no stop, reset, start.”'],
  ['splitseconds', 'Split-Seconds Chronograph', 'Allows timing of multiple events or intervals using additional chronograph hands.', 'Two seconds hands run together; one can be stopped to read an intermediate time while the other keeps running, then rejoin it.', 'Timing lap times or two competitors at once.', '“It can time two things at once – stop one hand for the lap, the other keeps running.”'],
  ['tourbillon', 'Tourbillon', 'A rotating mechanism designed to address certain positional timing errors in mechanical movements.', 'The balance and escapement sit in a rotating cage, usually turning once a minute, averaging out the effect of gravity in different positions.', 'High watchmaking showpiece; patented by Abraham-Louis Breguet in 1801.', '“That spinning cage is a tourbillon – one of the most admired and difficult mechanisms in watchmaking.”'],
  ['perpetual', 'Perpetual Calendar', 'Accounts for varying month lengths and leap years.', 'A mechanical “memory” of the calendar shows the correct date through 30/31-day months and leap years.', 'Collectors – the date stays correct without adjustment until 2100 for most designs, as long as the watch keeps running.', '“The date is correct even in February and leap years – you don\'t have to adjust it.”'],
  ['annual', 'Annual Calendar', 'Automatically accounts for different month lengths but usually requires one annual adjustment.', 'Handles 30- and 31-day months; needs a correction once a year, at the end of February.', 'A practical, more affordable alternative to a perpetual calendar.', '“It knows 30- and 31-day months – you adjust it just once a year, after February.”'],
  ['moonphase', 'Moon Phase', 'Displays the lunar phase.', 'A disc with moon images turns slowly through an aperture, following the lunar cycle (about 29.5 days).', 'A romantic, decorative complication.', '“The little window shows the phase of the moon.”'],
  ['gmt', 'GMT', 'Displays a second time zone.', 'An extra 24-hour hand, often read against a 24-hour bezel, shows a second time zone.', 'Frequent travellers and people working with other countries.', '“The extra hand shows home time while the main hands show local time.”'],
  ['worldtime', 'World Time', 'Displays time across multiple time zones or cities.', 'A city ring and a 24-hour ring show the time in all major time zones at a glance.', 'Global business travellers.', '“Read the time in any major city around the dial.”'],
  ['powerreserve', 'Power Reserve Indicator', 'Shows remaining stored energy.', 'A hand or window linked to the mainspring shows how much running time is left.', 'Manual and automatic watch owners.', '“This gauge shows how much energy is left – like a fuel indicator.”'],
  ['repeater', 'Minute Repeater', 'Mechanically chimes the time on demand.', 'A slide or pusher activates tiny hammers and gongs that chime hours, quarters and minutes.', 'One of the most complex complications – high horology.', '“Press it and the watch chimes the exact time with tiny hammers.”'],
  ['alarm', 'Alarm Mechanism', 'Provides an audible or other model-specific alert.', 'A mechanical hammer or an electronic buzzer sounds at a set time.', 'Practical reminders; mechanical example: Vulcain Cricket (1947).', '“Set it and the watch reminds you with an alarm.”']
];
COMP.forEach(([key, name, summary, how, use, sales]) => add({ key, name, kind: 'complication', diagram: 'complication', featured: false, tagline: summary.replace(/\.$/, ''), summary, steps: [how], types: [], typesTitle: '', differences: '', advantages: [use], limitations: [], benefits: [use], suits: [], salesExplanation: sales, examples: [], important: 'A complication is an extra function, not a primary movement or power source.' }));

const COMPARISONS = [
  { key: 'auto-manual', title: 'Automatic vs Manual', left: 'automatic', right: 'manual', rows: [
    ['Energy source', 'Mainspring', 'Mainspring'],
    ['How it is wound', 'Automatically, by wrist movement (rotor)', 'By hand, turning the crown'],
    ['Daily routine', 'None if worn every day', 'Wind it (usually once a day)'],
    ['Thickness', 'Usually a little thicker (rotor)', 'Often thinner'],
    ['Movement view', 'Rotor covers part of the movement', 'Full view of the movement'],
    ['Suits', 'Daily wearers who want convenience', 'Enthusiasts who enjoy the ritual']
  ], summary: 'Same mechanical heart – the only difference is how the mainspring gets wound.' },
  { key: 'auto-kinetic', title: 'Automatic vs Kinetic', left: 'automatic', right: 'kinetic', rows: [
    ['Both have a rotor?', 'Yes – winds a spring', 'Yes – spins a generator'],
    ['Energy stored as', 'Mechanical energy in a mainspring', 'Electricity in a rechargeable cell'],
    ['Timekeeping', 'Mechanical balance wheel', 'Quartz crystal'],
    ['Typical accuracy', 'A few seconds a day', 'About ±15 seconds a month (quartz)'],
    ['Seconds hand', 'Smooth sweep', 'Ticks once a second']
  ], summary: 'They look similar from the back, but kinetic makes electricity for a quartz movement.' },
  { key: 'mech-quartz', title: 'Mechanical vs Quartz', left: 'mechanical', right: 'quartz', rows: [
    ['Power', 'Mainspring', 'Battery (or solar / kinetic)'],
    ['Regulator', 'Balance wheel and escapement', 'Quartz crystal'],
    ['Typical accuracy', 'A few seconds a day', 'About ±15 to 20 seconds a month'],
    ['Maintenance', 'Service every few years', 'Battery change every few years'],
    ['Appeal', 'Craftsmanship, heritage', 'Accuracy, convenience, value']
  ], summary: 'Mechanical is about craftsmanship; quartz is about accuracy and convenience.' },
  { key: 'quartz-solar', title: 'Battery Quartz vs Solar', left: 'quartz', right: 'solar', rows: [
    ['Timekeeping', 'Quartz', 'Quartz'],
    ['Energy', 'Disposable battery', 'Light, stored in a rechargeable cell'],
    ['Battery changes', 'Every few years', 'Not routinely needed'],
    ['Care', 'None', 'Give it regular light'],
    ['Dial', 'Any design', 'Must let light reach the solar cell']
  ], summary: 'Same accuracy – solar simply replaces the disposable battery with light.' },
  { key: 'sd-auto', title: 'Spring Drive vs Automatic', left: 'springdrive', right: 'automatic', rows: [
    ['Energy source', 'Mainspring', 'Mainspring'],
    ['Regulation', 'Electronic Tri-synchro Regulator', 'Escapement and balance wheel'],
    ['Seconds hand', 'Perfectly smooth glide', 'Sweeping, in small steps'],
    ['Accuracy', 'About ±1 second a day (Seiko specification for many calibres)', 'Typically a few seconds a day'],
    ['Makers', 'Seiko / Grand Seiko only', 'Many brands']
  ], summary: 'Both run on a spring; Spring Drive regulates it electronically for exceptional accuracy.' }
];

function mechanisms(uid, now) {
  const ids = {};
  const list = M.map((m, i) => { const id = uid('mc'); ids[m.key] = id; return { id, ...m, parentId: '', published: true, order: i, imageFileId: '', videoUrl: '', videoFileId: '', createdAt: now }; });
  // link related entries
  const rel = { mechanical: ['automatic', 'manual', 'springdrive'], automatic: ['manual', 'kinetic', 'mechanical'], manual: ['automatic', 'powerreserve'], quartz: ['solar', 'kinetic', 'radio'], solar: ['quartz', 'gps'], kinetic: ['automatic', 'quartz'], springdrive: ['automatic', 'quartz'] };
  list.forEach(m => { m.related = (rel[m.key] || []).map(k => ids[k]).filter(Boolean); });
  const comparisons = COMPARISONS.map((c, i) => ({ id: uid('cp'), title: c.title, leftId: ids[c.left], rightId: ids[c.right], rows: c.rows.map(([aspect, left, right]) => ({ aspect, left, right })), summary: c.summary, published: true, order: i, createdAt: now }));
  return { mechanisms: list, comparisons };
}

module.exports = { mechanisms, KINDS };
