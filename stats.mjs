import { totals } from './domain.mjs';

function shift(month, offset) {
  const [year, number] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, number - 1 + offset, 1));
  return date.toISOString().slice(0, 7);
}

// Net spending for `count` months ending at `endMonth`, oldest first.
export function monthlySeries(entries, endMonth, count = 12) {
  return Array.from({ length: count }, (_, index) => {
    const month = shift(endMonth, index - count + 1);
    return { month, ...totals(entries, { month }) };
  });
}

// Average net spending per month, counting only months from the first recorded entry on,
// so months before the user started logging don't pull the average down.
export function monthlyAverage(series, entries) {
  const first = entries.reduce((min, entry) => !min || entry.date.slice(0, 7) < min ? entry.date.slice(0, 7) : min, '');
  const counted = first ? series.filter(item => item.month >= first) : [];
  const sum = counted.reduce((total, item) => total + item.net, 0);
  return { average: counted.length ? Math.round(sum / counted.length) : 0, months: counted.length };
}

// Net spending per game, biggest first. Games with no spending are left out.
export function gameBreakdown(entries, userGames) {
  return userGames.map(game => ({ gameId: game.id, ...totals(entries, { gameId: game.id }) }))
    .filter(item => item.paid || item.refunded).sort((a, b) => b.net - a.net);
}
