// Demo data. Prices, durations, hours and the hair/nail stylists' names are
// placeholders for the pitch; Justyna Bukowska (Beauty Blender) and Sculpte
// Studio by K are the salon's real partners.

export const SALON = {
  name: 'O włos',
  street: 'ul. Wolności 263',
  city: '58-560 Jelenia Góra – Cieplice',
  phone: '789 327 410',
  phonePmu: '782 302 367',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Wolno%C5%9Bci+263+Jelenia+G%C3%B3ra',
  instagram: 'https://www.instagram.com/oo.wlos/',
  facebook: 'https://www.facebook.com/Oo.wlos/',
};

// Opening hours per weekday (0 = Sunday), in minutes from midnight.
export const HOURS = {
  0: null,
  1: [9 * 60, 19 * 60],
  2: [9 * 60, 19 * 60],
  3: [9 * 60, 19 * 60],
  4: [9 * 60, 19 * 60],
  5: [9 * 60, 19 * 60],
  6: [8 * 60, 15 * 60],
};

// Days the salon is closed whatever the weekday (MM-DD), and short days.
export const CLOSED_DAYS = ['12-24', '12-25', '12-26', '01-01', '01-06'];
export const SHORT_DAYS = { '12-31': [9 * 60, 14 * 60] };
// The salon posted "no free slots before Christmas": the run-up fills up.
export const BUSY_STRETCH = ['12-15', '12-23'];

export const STAFF = [
  { id: 'marta', name: 'Marta', role: 'Koloryzacja, Hairstick', demo: true },
  { id: 'natalia', name: 'Natalia', role: 'Strzyżenie damskie i męskie', demo: true },
  { id: 'justyna', name: 'Justyna Bukowska', role: 'Rzęsy i makijaż permanentny · Beauty Blender' },
  { id: 'ola', name: 'Ola', role: 'Paznokcie', demo: true },
  { id: 'sculpte', name: 'Sculpte Studio by K', role: 'Masaż' },
];

export const CATEGORIES = [
  { id: 'kolor', name: 'Koloryzacja' },
  { id: 'ciecie', name: 'Strzyżenie' },
  { id: 'pielegnacja', name: 'Pielęgnacja' },
  { id: 'rzesy', name: 'Rzęsy' },
  { id: 'pmu', name: 'Makijaż permanentny' },
  { id: 'paznokcie', name: 'Paznokcie' },
  { id: 'masaz', name: 'Masaż' },
];

// minutes: time in the chair; price: PLN; from: "od" (price depends on length).
export const SERVICES = [
  { id: 'hairstick', cat: 'kolor', name: 'Hairstick: odświeżenie koloru', minutes: 180, price: 380, from: true, staff: ['marta'] },
  { id: 'koloryzacja', cat: 'kolor', name: 'Koloryzacja globalna', minutes: 120, price: 220, from: true, staff: ['marta', 'natalia'] },
  { id: 'balayage', cat: 'kolor', name: 'Balayage lub ombre', minutes: 240, price: 450, from: true, staff: ['marta'] },
  { id: 'tonowanie', cat: 'kolor', name: 'Tonowanie', minutes: 60, price: 120, from: true, staff: ['marta', 'natalia'] },
  { id: 'damskie', cat: 'ciecie', name: 'Strzyżenie damskie z modelowaniem', minutes: 60, price: 110, from: true, staff: ['natalia', 'marta'] },
  { id: 'meskie', cat: 'ciecie', name: 'Strzyżenie męskie', minutes: 30, price: 70, staff: ['natalia'] },
  { id: 'fale', cat: 'ciecie', name: 'Modelowanie i fale', minutes: 60, price: 90, from: true, staff: ['natalia', 'marta'] },
  { id: 'rytual', cat: 'pielegnacja', name: 'Rytuał regenerujący', minutes: 60, price: 150, from: true, staff: ['natalia', 'marta'] },
  { id: 'rzesy11', cat: 'rzesy', name: 'Przedłużanie rzęs 1:1', minutes: 120, price: 200, staff: ['justyna'] },
  { id: 'laminacja', cat: 'rzesy', name: 'Laminacja rzęs', minutes: 60, price: 140, staff: ['justyna'] },
  { id: 'brwi', cat: 'pmu', name: 'Brwi permanentne, efekt pudrowy', minutes: 150, price: 900, staff: ['justyna'] },
  { id: 'usta', cat: 'pmu', name: 'Usta permanentne', minutes: 150, price: 1000, staff: ['justyna'] },
  { id: 'dopigmentowanie', cat: 'pmu', name: 'Dopigmentowanie', minutes: 90, price: 300, from: true, staff: ['justyna'] },
  { id: 'hybryda', cat: 'paznokcie', name: 'Manicure hybrydowy', minutes: 90, price: 130, staff: ['ola'] },
  { id: 'masaz60', cat: 'masaz', name: 'Masaż relaksacyjny, 60 min', minutes: 60, price: 180, staff: ['sculpte'] },
];

export const serviceById = (id) => SERVICES.find((s) => s.id === id);
export const staffById = (id) => STAFF.find((s) => s.id === id);
