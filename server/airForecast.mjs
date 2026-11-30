// Both operations belong to the existing AirKorea ArpltnInforInqireSvc subscription.
const dateKey = date => new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 10);
const grades = new Set(['좋음', '보통', '나쁨', '매우나쁨']);
const risks = new Set(['낮음', '높음']);
const text = value => typeof value === 'string' ? value.slice(0, 6000) : '';
const regional = (value, region, allowed) => {
  for (const part of text(value).split(',')) {
    const [name, grade] = part.split(/[:：]/).map(s => s.trim());
    if (name === region && allowed.has(grade)) return grade;
  }
  return null;
};
const published = value => {
  const match = /^(\d{4}-\d{2}-\d{2})\s+(\d{1,2})(?::(\d{2})|시)/.exec(value || '');
  if (!match || Number(match[2]) > 23 || Number(match[3] || 0) > 59) return null;
  const at = new Date(`${match[1]}T${match[2].padStart(2, '0')}:${match[3] || '00'}:00+09:00`);
  return Number.isFinite(at.getTime()) ? at.toISOString() : null;
};

export function cleanAirForecastRows(rows, weekly = false) {
  return rows.slice(0, 300).map(row => weekly ? Object.fromEntries(
    ['presnatnDt', 'frcstOneDt', 'frcstOneCn', 'frcstTwoDt', 'frcstTwoCn', 'frcstThreeDt', 'frcstThreeCn', 'frcstFourDt', 'frcstFourCn'].map(key => [key, text(row[key])])
  ) : { dataTime: text(row.dataTime), informCode: text(row.informCode), informData: text(row.informData), informGrade: text(row.informGrade) });
}

export function regionalAirForecasts(daily, weekly, region, now = new Date()) {
  const days = {};
  for (const row of daily) {
    if (!['PM10', 'PM25'].includes(row.informCode) || !/^\d{4}-\d{2}-\d{2}$/.test(row.informData)) continue;
    const issuedAt = published(row.dataTime);
    if (!issuedAt || new Date(issuedAt).getTime() > now.getTime()) continue;
    const grade = regional(row.informGrade, region, grades);
    if (!grade) continue;
    const day = days[row.informData] ??= {};
    const key = row.informCode === 'PM10' ? 'pm10' : 'pm25';
    if (!day[key] || issuedAt > day[key].issuedAt) day[key] = { grade, issuedAt, region, source: 'airkorea-forecast' };
  }
  for (const row of weekly) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.presnatnDt) || row.presnatnDt > dateKey(now)) continue;
    for (const n of ['One', 'Two', 'Three', 'Four']) {
      const date = row['frcst' + n + 'Dt'];
      const risk = regional(row['frcst' + n + 'Cn'], region, risks);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !risk) continue;
      const day = days[date] ??= {};
      if (!day.weekly || row.presnatnDt > day.weekly.publishedDate) day.weekly = { risk, publishedDate: row.presnatnDt, region, source: 'airkorea-weekly' };
    }
  }
  return days;
}

export function createAirForecastLoader({ store, now, request }) {
  const pending = new Map();
  async function load(date, weekly) {
    const key = `${weekly ? 'air-weekly' : 'air-forecast'}:${date}`;
    const saved = store.getProduct(key); const at = now().getTime();
    // Completed past bulletins are immutable; today's bulletins can be revised.
    if (saved && (saved.ok && saved.rows.length > 0 && date < dateKey(now()) || at - saved.checkedAt < (saved.ok ? 30 * 60000 : 60000))) return saved.rows;
    if (pending.has(key)) return pending.get(key);
    const operation = (async () => {
      try {
        const result = await request(weekly ? 'getMinuDustWeekFrcstDspth' : 'getMinuDustFrcstDspth', { returnType: 'json', searchDate: date, numOfRows: '100', pageNo: '1' });
        const rows = cleanAirForecastRows(result.items, weekly);
        store.saveProduct(key, rows, now().getTime()); return rows;
      } catch {
        const rows = saved?.rows || [];
        store.saveProduct(key, rows, now().getTime(), false); return rows;
      }
    })();
    pending.set(key, operation);
    try { return await operation; } finally { pending.delete(key); }
  }
  return async () => {
    const at = now(); const today = dateKey(at); const yesterday = dateKey(new Date(at.getTime() - 86400000));
    const [dailyToday, weeklyToday] = await Promise.all([load(today, false), load(today, true)]);
    const [dailyYesterday, weeklyYesterday] = await Promise.all([
      dailyToday.length ? [] : load(yesterday, false), weeklyToday.length ? [] : load(yesterday, true),
    ]);
    return { daily: [...dailyYesterday, ...dailyToday], weekly: [...weeklyYesterday, ...weeklyToday] };
  };
}
