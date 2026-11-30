import React from 'react';
import sun from '../assets/weather/sun.png';
import cloud from '../assets/weather/cloud.png';
import partly from '../assets/weather/partly_cloudy.png';
import rain from '../assets/weather/rain.png';
import snow from '../assets/weather/snow.png';
import wind from '../assets/weather/wind.png';
import heat from '../assets/weather/heat.png';
import dust from '../assets/weather/dust.png';

const pictures = { sun, partly, cloud, rain, snow, wind, heat, dust };
const labels = { sun: '맑음', partly: '구름 조금', cloud: '흐림', rain: '비', snow: '눈', wind: '강풍', heat: '폭염', dust: '미세먼지' };

export function getMascotCondition(weather, temperature, pm10, pm25) {
  const s = String(weather || '').toLowerCase();
  // 우선순위: 눈 > 비 > 폭염 > 미세먼지 > 강풍 > 흐림 > 맑음
  if (/눈|snow|sleet|진눈/.test(s)) return 'snow';
  if (/비|rain|drizzle|shower|소나기|강수|뇌우|번개/.test(s)) return 'rain';
  if (/폭염|heat|hot/.test(s) || (Number.isFinite(Number(temperature)) && temperature !== null && temperature !== '' && Number(temperature) >= 33)) return 'heat';
  if ((pm10 !== null && pm10 !== undefined && Number(pm10) > 80) || (pm25 !== null && pm25 !== undefined && Number(pm25) > 35) || /미세먼지|황사|dust|pollution/.test(s)) return 'dust';
  if (/바람|강풍|wind|storm/.test(s)) return 'wind';
  if (/흐림|overcast|먹구름|안개|fog|mist/.test(s)) return 'cloud';
  if (/구름|cloud|partly/.test(s)) return 'partly';
  return 'sun';
}

/** 가이드보드의 캐릭터 이미지를 표시하며 날씨 데이터는 변경하지 않습니다. */
export default function WeatherMascot({ weather, temperature, pm10, pm25, size = 'large', className = '' }) {
  const kind = getMascotCondition(weather, temperature, pm10, pm25);
  return (
    <img
      className={`dayair-mascot dayair-mascot--${size} ${className}`}
      src={pictures[kind]}
      alt={`${labels[kind]} 날씨 캐릭터`}
      draggable={false}
      style={{ objectFit: 'contain', maxWidth: '100%', height: 'auto' }}
    />
  );
}
