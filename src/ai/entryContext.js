// Selected-day schedules and notes are model data. Exclude account/DB identifiers.
export function entryContext(entries, date) {
  return (Array.isArray(entries) ? entries : [])
    .filter(item => item && typeof item.text === 'string' && (!item.date || item.date === date)
      && (item.type == null || ['일정', '메모'].includes(item.type)))
    .slice(0, 20)
    .map(item => {
      const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.time || '') ? item.time : '';
      const entry = { text: item.text.slice(0, 120), time: item.type === '메모' ? '' : time };
      // Preserve the legacy shape for frozen benchmark inputs without a type.
      if (item.type) Object.assign(entry, { type: item.type, date, important: item.type === '일정' && item.important === true });
      return entry;
    });
}
