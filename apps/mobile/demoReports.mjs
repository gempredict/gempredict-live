// Fictional records for UI testing. No private, licensed or provider data.
const reports = new Map([
  ['river-drake', Object.freeze({ id: 'river-drake', name: 'River Drake #014', set: 'Illustrated Creatures', category: 'Trading card' })],
  ['nolan-pierce', Object.freeze({ id: 'nolan-pierce', name: 'Nolan Pierce #BCP-79', set: 'Prospect Collection', category: 'Baseball' })],
]);

export const demoReports = Object.freeze([...reports.values()]);
export const getDemoReport = id => reports.get(id) ?? null;
