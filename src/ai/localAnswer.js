
function validNumber(value) {
  return value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isFinite(Number(value));
}

// 단기예보와 중기예보 기온 표시
function temperatureText(env) {
  if (validNumber(env.temperature)) {
    return `기온 ${env.temperature}°C`;
  }

  if (validNumber(env.low) && validNumber(env.high)) {
    return `최저 ${env.low}°C, 최고 ${env.high}°C`;
  }

  return '기온 정보 없음';
}

// 기온에 따른 옷차림 추천
function clothingAdvice(env) {
  const temp = validNumber(env.temperature)
    ? Number(env.temperature)
    : validNumber(env.high)
      ? Number(env.high)
      : null;

  if (temp === null) {
    return '기온 정보가 없어 옷차림을 정확히 추천하기 어려워요.';
  }

  if (temp >= 27) {
    return '가벼운 반팔 옷차림을 추천해요.';
  }

  if (temp >= 24) {
    return '얇은 셔츠나 반팔을 추천해요.';
  }

  if (temp >= 17) {
    return '긴팔이나 얇은 겉옷을 추천해요.';
  }

  return '따뜻한 겉옷을 준비하는 것이 좋아요.';
}

// 날씨에 따른 준비물 추천

function preparationAdvice(env) {
  const items = new Set();

  const low = validNumber(env.low)
    ? Number(env.low)
    : validNumber(env.temperature)
      ? Number(env.temperature)
      : null;

  const high = validNumber(env.high)
    ? Number(env.high)
    : validNumber(env.temperature)
      ? Number(env.temperature)
      : null;

  const precipProb = validNumber(env.precipProb)
    ? Number(env.precipProb)
    : null;

  // 1. 기온에 따른 준비물
  if (low !== null && low <= 15) {
    items.add('겉옷');
  }

  if (low !== null && low <= 5) {
    items.add('목도리');
  }

  if (high !== null && high >= 27) {
    items.add('물');
  }

  // 2. 강수 예보에 따른 준비물
  if (env.rain === true || (
    precipProb !== null && precipProb >= 50
  )) {
    items.add('우산');
  }

  // 3. 대기질에 따른 준비물
  if (
    env.airKnown === true &&
    ['나쁨', '매우 나쁨'].includes(env.air)
  ) {
    items.add('마스크');
  }

  return [...items];
}


// AI 기본 응답 생성
export function localAnswer({
  question,
  when,
  env = {},
  entries = [],
  preference = null
}) {
  const text = String(question ?? '').trim();

  // 일정 및 메모 정보
  const schedule = entries
    .map(e =>
      `${e.type === '메모'
        ? '메모: '
        : e.time
          ? `${e.time} `
          : ''}${e.text}`
    )
    .join(', ');

  const weather = env.weather || '정보 없음';
  const temp = temperatureText(env);
  const air = env.airText ?? env.air ?? '정보 없음';

  // MLP 쾌적도 안내
  const comfort = preference
    ? `AI 예측 쾌적도는 ${
        preference.displayLabel || preference.label
      }이에요.`
    : '이 날짜는 쾌적도 예측에 필요한 상세 기상정보가 부족해요.';

  // 1. 메모 질문
  if (
    /메모/.test(text) &&
    !/일정|스케줄|캘린더/.test(text)
  ) {
    const notes = entries.filter(
      e => e.type === '메모' || (!e.type && !e.time)
    );

    return notes.length
      ? `${when}의 메모는 ${
          notes.map(e => e.text).join(', ')
        }이에요.`
      : `${when}에는 등록된 메모가 없어요.`;
  }

  // 2. 일정 질문
  if (/일정|스케줄|캘린더/.test(text)) {
    return entries.length
      ? `${when}의 일정은 ${schedule}이에요.`
      : `${when}에는 등록된 일정이 없어요.`;
  }

  // 3. 준비물 질문 (강수확률보다 우선 처리)
  if (/준비물|챙|가져|필요한 것/.test(text)) {
    const items = preparationAdvice(env);

    if (items.length > 0) {
      return `${when}의 날씨는 ${weather}, ${temp}예요. ` +
        `추천 준비물은 ${items.join(', ')}이에요. ` +
        '외출 전에 필요한 물건을 확인해 보세요.';
    }

    return `${when}의 날씨는 ${weather}, ${temp}예요. ` +
      '현재 예보 기준으로 특별히 추천할 준비물은 없어요.';
  }

  // 4. 비 및 우산 질문
  // '준비물'에 포함된 '비'를 잘못 감지하지 않도록 수정
  if (/우산|비가|비는|비 올|비 오|강수|비 예보/.test(text)) {
    if (env.precipProb != null) {
      return `${when}의 강수확률은 최대 ${
        env.precipProb
      }%예요. ${weather} 예보를 참고해 우산을 준비할지 결정하세요.`;
    }

    return env.rain
      ? `${when}에는 비 예보가 있어요. 우산을 준비하세요.`
      : `${when}에는 강수확률 정보가 부족해요.`;
  }

  // 5. 미세먼지 질문
  if (/공기|미세|먼지|마스크/.test(text)) {
    return `${when}의 대기질 정보는 ${air}이에요. ` +
      '외출 전 최신 미세먼지 정보를 확인하세요.';
  }

  // 6. 옷차림 및 기온 질문
  if (/옷|입을|기온|온도/.test(text)) {
    return `${when}은 ${weather}, ${temp}예요. ` +
      `${clothingAdvice(env)} ${comfort}`;
  }

  // 7. 일반 날씨 질문
  return `${when}의 날씨는 ${weather}, ${temp}예요. ` +
    `대기질은 ${air}이에요. ${comfort}`;
}
