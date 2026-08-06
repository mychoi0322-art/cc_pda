const toDateOnly = (date) => date.toISOString().slice(0, 10);

export function dateRangeForView(view, now = new Date()) {
  if (!view) {
    return {};
  }

  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  if (view === 'today') {
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    return { from: toDateOnly(start), to: toDateOnly(end) };
  }

  if (view === 'week') {
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    return { from: toDateOnly(start), to: toDateOnly(end) };
  }

  if (view === 'month') {
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return { from: toDateOnly(monthStart), to: toDateOnly(monthEnd) };
  }

  return {};
}
