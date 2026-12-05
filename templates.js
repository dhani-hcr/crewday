// Starter templates. Everything here can be edited in Settings > Templates.
window.CREW_TEMPLATES = {
 coffee: {
  label: 'Coffee roastery & café',
  config: {
   business: 'My Coffee Co', tz: 'Asia/Dubai', color: '#AF6451', lateGrace: 10, dayHours: 9, rotationStart: '2026-11-30',
   groups: [
    { id: 'roaster', name: 'Roaster', color: '#AF6451', acts: [
      { k: 'roast', n: 'Roasting batches', u: 'kg' }, { k: 'sample', n: 'Sample roasting' }, { k: 'cupping', n: 'Cupping & QC' },
      { k: 'greenqc', n: 'Green bean receiving' }, { k: 'pack', n: 'Packing orders', u: 'packs' }, { k: 'rclean', n: 'Roastery cleaning' } ] },
    { id: 'barista', name: 'Barista', color: '#244A1C', acts: [
      { k: 'bar', n: 'Bar shift' }, { k: 'open', n: 'Opening setup' }, { k: 'dial', n: 'Dial-in & calibration' }, { k: 'assist', n: 'Assistant roaster', u: 'batches' },
      { k: 'retail', n: 'Retail display' }, { k: 'bclean', n: 'Bar cleaning' }, { k: 'close', n: 'Closing' } ] },
    { id: 'support', name: 'Support', color: '#8a6100', acts: [
      { k: 'pack250', n: 'Packing bags', u: 'packs' }, { k: 'drip', n: 'Drip bag packing', u: 'bags' }, { k: 'deliver', n: 'Delivery', u: 'kg' },
      { k: 'receive', n: 'Stock receiving' }, { k: 'clean', n: 'Cleaning' }, { k: 'restroom', n: 'Restroom cleaning' } ] }
   ],
   checklists: [
    { id: 'roastery', name: 'Roastery cleaning', group: 'roaster',
      note: 'Chaff is flammable: never leave it piled up. Keep the fire extinguisher accessible. Let machines cool before cleaning hot parts.',
      roles: [ { label: 'Roaster in charge', members: ['roaster1'] }, { label: 'Assistant roaster', members: ['barista2', 'barista1'] } ],
      items: [
       { t: 'Main roaster: chaff collector emptied mid-day and at closing', days: 'daily' },
       { t: 'Main roaster: cooling tray, sight glass and trier wiped', days: 'daily' },
       { t: 'Destoner: stone trap emptied and cleaned', days: 'daily' },
       { t: 'Small roaster: chaff tray emptied, cooling area and outside wiped', days: 'daily' },
       { t: 'Sample roaster: chaff collector emptied, outside wiped', days: 'daily' },
       { t: 'Work area: floor swept, tables, scales and scoops wiped', days: 'daily' },
       { t: 'Trash and chaff bin emptied', days: 'daily' },
       { t: 'Deep clean: main roaster chaff collector, cyclone and chimney, cooling tray', days: [1] },
       { t: 'Deep clean: destoner, hoses and connections, floor around machines', days: [2] },
       { t: 'Deep clean: small and sample roasters (chaff paths, trays, fans)', days: [3] },
       { t: 'Exhaust and ducting checked for chaff; green bean storage, scales and bins cleaned', days: [4] },
       { t: 'Floor washed and mopped, drain, walls, shelves, jars and tools cleaned', days: [5] },
       { t: 'Final inspection: no chaff build-up, extinguisher in place, supplies ready', days: [6] },
       { t: 'Monthly: full ducting and exhaust clean, drum and burner area, scales and moisture meter calibrated', days: 'first-mon' } ] },
    { id: 'bar', name: 'Bar cleaning', group: 'barista',
      roles: [ { label: 'PIC', members: ['barista1', 'barista2'] }, { label: 'Back-up', members: ['barista2', 'barista1'] } ],
      items: [
       { t: 'Espresso machine: groups backflushed, steam wands purged, drip tray rinsed, body wiped', days: 'daily' },
       { t: 'Grinders: outside wiped, chutes brushed, hoppers checked', days: 'daily' },
       { t: 'Ice machine: outside wiped, scoop washed, bin checked', days: 'daily' },
       { t: 'Chiller and freezer: handles and seals wiped, items covered and labelled', days: 'daily' },
       { t: 'Tables and chairs wiped', days: 'daily' },
       { t: 'Retail display dusted, bags and equipment straightened', days: 'daily' },
       { t: 'Floor mopped, sink rinsed, trash and knock box emptied', days: 'daily' },
       { t: 'Deep clean: groups backflushed with detergent, portafilters and baskets soaked', days: [1] },
       { t: 'Deep clean: all grinders (hoppers washed, chute and burr area brushed)', days: [2] },
       { t: 'Deep clean: ice machine scoop sanitised, bin, panels and drain', days: [3] },
       { t: 'Deep clean: chiller and freezer shelves and seals, expired items discarded', days: [4] },
       { t: 'Deep clean: retail display, tables, chairs and legs', days: [5] },
       { t: 'Behind and under machines, sink and floor drain, supplies checked, breakages reported', days: [6] },
       { t: 'Monthly: water filter and ppm trend checked, machine descaled or serviced, ice machine sanitised, freezer defrosted', days: 'first-mon' } ] },
    { id: 'restroom', name: 'Restroom cleaning', group: 'support',
      note: 'Monday handover: check soap, tissue, toilet paper and supplies, and report anything broken.',
      roles: [ { label: 'PIC', members: ['support1', 'support2'] } ],
      items: [
       { t: 'Toilet flushed and scrubbed, seat wiped', days: 'daily' },
       { t: 'Sink and tap wiped', days: 'daily' },
       { t: 'Trash bin emptied', days: 'daily' },
       { t: 'Floor swept and lightly mopped', days: 'daily' },
       { t: 'Soap, tissue and toilet paper refilled', days: 'daily' },
       { t: 'Floor and tile grout scrubbed', days: [1] },
       { t: 'Mirror, exhaust fan and drain cleaned', days: [3] },
       { t: 'Toilet deep cleaned (under seat and inside rim)', days: [5] },
       { t: 'Final mop, supplies checked for next week', days: [6] } ] },
    { id: 'packing', name: 'Packing & dispatch', group: 'support',
      roles: [ { label: 'PIC', members: ['support2', 'support1'] } ],
      items: [
       { t: 'Today’s orders packed and labelled', days: 'daily' },
       { t: 'Roast date and bag weight spot-checked', days: 'daily' },
       { t: 'Deliveries logged with proof of delivery', days: 'daily' },
       { t: 'Packing area cleaned', days: 'daily' },
       { t: 'Packaging stock counted (bags, filters, labels)', days: [6] } ] }
   ],
   forms: [
    { id: 'bar_daily', name: 'Bar daily readings', group: 'barista', note: 'If a reading is out of range, write the action taken and tell the supervisor the same day.',
      fields: [ { k: 'chiller', n: 'Chiller', type: 'number', unit: '°C', min: 0, max: 5, agg: 'avg' },
                { k: 'freezer', n: 'Freezer', type: 'number', unit: '°C', max: -18, agg: 'avg' },
                { k: 'water', n: 'Water', type: 'number', unit: 'ppm', min: 75, max: 150, agg: 'avg' },
                { k: 'notes', n: 'Notes / action taken', type: 'text' } ] },
    { id: 'roast_daily', name: 'Roastery daily production', group: 'roaster',
      fields: [ { k: 'batches', n: 'Batches roasted', type: 'number', min: 20, agg: 'sum' },
                { k: 'notes', n: 'Notes / issues', type: 'text' } ] },
    { id: 'green_log', name: 'Green bean log', group: 'roaster', note: 'Record when a lot is received or sampled. Green moisture is commonly 9 to 12%.',
      fields: [ { k: 'coffee', n: 'Coffee', type: 'text' }, { k: 'lot', n: 'Lot / bag ID', type: 'text' },
                { k: 'density', n: 'Green density', type: 'number', unit: 'g/L', agg: 'avg' },
                { k: 'moisture', n: 'Green moisture', type: 'number', unit: '%', min: 9, max: 12, agg: 'avg' },
                { k: 'notes', n: 'Notes', type: 'text' } ] },
    { id: 'roasted_data', name: 'Roasted coffee data', group: 'roaster', note: 'One row per coffee per day, from a sample of that day’s batches.',
      fields: [ { k: 'coffee', n: 'Coffee', type: 'text' }, { k: 'batches', n: 'Batches', type: 'number', agg: 'sum' },
                { k: 'green_in', n: 'Green in', type: 'number', unit: 'kg', agg: 'sum' }, { k: 'roasted_out', n: 'Roasted out', type: 'number', unit: 'kg', agg: 'sum' },
                { k: 'loss', n: 'Weight loss', type: 'calc', calc: 'pctloss', a: 'green_in', b: 'roasted_out', unit: '%', min: 12, max: 20, agg: 'avg' },
                { k: 'density', n: 'Roasted density', type: 'number', unit: 'g/L', agg: 'avg' },
                { k: 'moisture', n: 'Roasted moisture', type: 'number', unit: '%', agg: 'avg' },
                { k: 'agtron_whole', n: 'Agtron whole', type: 'number', agg: 'avg' }, { k: 'agtron_ground', n: 'Agtron ground', type: 'number', agg: 'avg' },
                { k: 'notes', n: 'Notes', type: 'text' } ] }
   ]
  }
 },
 cafe: {
  label: 'Café with kitchen',
  team: [
   { id: 'chef1', name: 'Rina', group: 'kitchen', shift: '07:00', target: 9 },
   { id: 'cook1', name: 'Marco', group: 'kitchen', shift: '07:00', target: 9 },
   { id: 'cook2', name: 'Dewi', group: 'kitchen', shift: '11:00', target: 9 },
   { id: 'steward1', name: 'Agus', group: 'kitchen', shift: '08:00', target: 9 },
   { id: 'barista1', name: 'Maya', group: 'bar', shift: '06:30', target: 9 },
   { id: 'barista2', name: 'Omar', group: 'bar', shift: '06:30', target: 9 },
   { id: 'barista3', name: 'Sinta', group: 'bar', shift: '13:00', target: 9 },
   { id: 'cashier1', name: 'Lala', group: 'foh', shift: '07:00', target: 9 },
   { id: 'server1', name: 'Ken', group: 'foh', shift: '08:00', target: 9 },
   { id: 'server2', name: 'Nadia', group: 'foh', shift: '13:00', target: 9 },
   { id: 'clean1', name: 'Joko', group: 'clean', shift: '06:00', target: 9 },
   { id: 'clean2', name: 'Priya', group: 'clean', shift: '14:00', target: 9 }
  ],
  config: {
   business: 'My Café', tz: 'Asia/Dubai', color: '#C2552D', lateGrace: 10, dayHours: 9, rotationStart: '2026-11-30',
   groups: [
    { id: 'kitchen', name: 'Kitchen', color: '#C2552D', acts: [
      { k: 'prep', n: 'Prep & mise en place' }, { k: 'line', n: 'Line / service' }, { k: 'pastry', n: 'Pastry & baking', u: 'trays' },
      { k: 'receive', n: 'Receiving deliveries' }, { k: 'dish', n: 'Dishwashing' }, { k: 'kclean', n: 'Kitchen cleaning' } ] },
    { id: 'bar', name: 'Bar', color: '#7A4A2E', acts: [
      { k: 'bar', n: 'Bar shift', u: 'cups' }, { k: 'open', n: 'Opening setup' }, { k: 'dial', n: 'Dial-in & calibration' },
      { k: 'batch', n: 'Cold brew & syrups', u: 'L' }, { k: 'bclean', n: 'Bar cleaning' } ] },
    { id: 'foh', name: 'Front of house', color: '#2F6B5B', acts: [
      { k: 'cashier', n: 'Cashier' }, { k: 'floor', n: 'Floor service' }, { k: 'online', n: 'Online orders', u: 'orders' },
      { k: 'cashup', n: 'Cash-up & closing' } ] },
    { id: 'clean', name: 'Cleaning', color: '#4E5F86', acts: [
      { k: 'dining', n: 'Dining area' }, { k: 'restroom', n: 'Restrooms' }, { k: 'trash', n: 'Trash & recycling' }, { k: 'deep', n: 'Deep cleaning' } ] }
   ],
   checklists: [
    { id: 'kitchen', name: 'Kitchen hygiene', group: 'kitchen',
      note: 'Raw and ready-to-eat food stay apart. Label everything with name and date. When in doubt, throw it out.',
      roles: [ { label: 'Chef in charge', members: ['chef1', 'cook1'] }, { label: 'Closing', members: ['cook2', 'steward1'] } ],
      items: [
       { t: 'Hand-wash sinks stocked: soap, paper towels, sanitiser', days: 'daily' },
       { t: 'Fridges and freezer checked and logged (see Logs)', days: 'daily' },
       { t: 'Prep boards colour-coded, washed and sanitised after use', days: 'daily' },
       { t: 'All prepped food covered, labelled and dated', days: 'daily' },
       { t: 'Grill, flat-top and fryer cleaned at closing', days: 'daily' },
       { t: 'Floor swept and mopped, drains cleared', days: 'daily' },
       { t: 'Bins emptied and lined, bin area washed', days: 'daily' },
       { t: 'Deep clean: walk-in chiller shelves, seals and floor', days: [1] },
       { t: 'Deep clean: oven, hood filters and backsplash', days: [3] },
       { t: 'Fryer oil changed, fryer boiled out', days: [5] },
       { t: 'Stock rotation (FIFO) check, expired items discarded', days: [6] },
       { t: 'Monthly: pest control check, hood and duct service booked', days: 'first-mon' } ] },
    { id: 'bar', name: 'Bar opening & closing', group: 'bar',
      roles: [ { label: 'PIC', members: ['barista1', 'barista2'] }, { label: 'Closing', members: ['barista3'] } ],
      items: [
       { t: 'Espresso dialled in, first shots tasted and logged', days: 'daily' },
       { t: 'Milk, alt-milks and syrups checked for dates', days: 'daily' },
       { t: 'Groups backflushed, steam wands purged and wiped', days: 'daily' },
       { t: 'Grinders brushed, hoppers checked', days: 'daily' },
       { t: 'Ice machine scoop washed, bin checked', days: 'daily' },
       { t: 'Counter, fridges and floor cleaned at closing', days: 'daily' },
       { t: 'Deep clean: portafilters and baskets soaked', days: [2] },
       { t: 'Deep clean: grinders, ice machine sanitised', days: [4] },
       { t: 'Monthly: water filter checked, machine descaled', days: 'first-mon' } ] },
    { id: 'foh', name: 'Front of house', group: 'foh',
      roles: [ { label: 'Floor lead', members: ['cashier1', 'server1'] } ],
      items: [
       { t: 'Opening float counted and signed', days: 'daily' },
       { t: 'Tables, chairs and menus wiped', days: 'daily' },
       { t: 'Display case filled, labels and prices correct', days: 'daily' },
       { t: 'Delivery tablets on and menus in sync', days: 'daily' },
       { t: 'Cash-up done, difference noted', days: 'daily' },
       { t: 'Windows and door glass cleaned', days: [1, 4] },
       { t: 'Plants watered, outdoor seating checked', days: [3, 6] } ] },
    { id: 'restroom', name: 'Restrooms & dining', group: 'clean',
      roles: [ { label: 'PIC', members: ['clean1', 'clean2'] } ],
      items: [
       { t: 'Restrooms cleaned and checked every 2 hours', days: 'daily' },
       { t: 'Soap, tissue and toilet paper refilled', days: 'daily' },
       { t: 'Dining floor swept and mopped', days: 'daily' },
       { t: 'Trash and recycling taken out', days: 'daily' },
       { t: 'Tile grout scrubbed, mirrors and fans cleaned', days: [2] },
       { t: 'High dusting: lights, shelves, AC vents', days: [5] } ] }
   ],
   forms: [
    { id: 'temps', name: 'Fridge & freezer temperatures', group: 'kitchen', note: 'Record at opening and before closing. If a value is out of range, move the food, write the action and tell the chef.',
      fields: [ { k: 'walkin', n: 'Walk-in chiller', type: 'number', unit: '°C', min: 0, max: 5, agg: 'avg' },
                { k: 'reachin', n: 'Reach-in fridge', type: 'number', unit: '°C', min: 0, max: 5, agg: 'avg' },
                { k: 'freezer', n: 'Freezer', type: 'number', unit: '°C', max: -18, agg: 'avg' },
                { k: 'hot', n: 'Hot holding', type: 'number', unit: '°C', min: 63, agg: 'avg' },
                { k: 'notes', n: 'Notes / action taken', type: 'text' } ] },
    { id: 'waste', name: 'Food waste', group: 'kitchen', note: 'Weigh what is thrown away at closing. It shows where money is lost.',
      fields: [ { k: 'kitchen', n: 'Kitchen waste', type: 'number', unit: 'kg', max: 3, agg: 'sum' },
                { k: 'pastry', n: 'Unsold pastries', type: 'number', unit: 'pcs', max: 8, agg: 'sum' },
                { k: 'milk', n: 'Milk wasted', type: 'number', unit: 'L', max: 2, agg: 'sum' },
                { k: 'notes', n: 'Notes', type: 'text' } ] },
    { id: 'bar_daily', name: 'Bar daily readings', group: 'bar',
      fields: [ { k: 'dose', n: 'Espresso dose', type: 'number', unit: 'g', min: 17.5, max: 18.5, agg: 'avg' },
                { k: 'time', n: 'Shot time', type: 'number', unit: 's', min: 25, max: 32, agg: 'avg' },
                { k: 'chiller', n: 'Milk chiller', type: 'number', unit: '°C', min: 0, max: 5, agg: 'avg' },
                { k: 'notes', n: 'Notes', type: 'text' } ] },
    { id: 'sales', name: 'Daily cash-up', group: 'foh',
      fields: [ { k: 'covers', n: 'Customers served', type: 'number', agg: 'sum' },
                { k: 'diff', n: 'Cash difference', type: 'number', min: -5, max: 5, agg: 'sum' },
                { k: 'notes', n: 'Notes', type: 'text' } ] }
   ]
  }
 },
 blank: {
  label: 'Blank (any business)',
  config: { business: 'My Business', tz: 'Asia/Dubai', color: '#3a5a8c', lateGrace: 10, dayHours: 9, rotationStart: '2026-11-30',
   groups: [ { id: 'team', name: 'Team', color: '#3a5a8c', acts: [ { k: 'work', n: 'Work' } ] } ],
   checklists: [ { id: 'daily', name: 'Daily checklist', group: 'team', roles: [], items: [ { t: 'Opening done', days: 'daily' }, { t: 'Closing done', days: 'daily' } ] } ],
   forms: [] }
 }
};
