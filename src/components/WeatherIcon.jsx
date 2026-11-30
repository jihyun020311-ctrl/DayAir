import React from 'react';
import sun from '../assets/weather/icons/sun.png';
import partly from '../assets/weather/icons/partly.png';
import cloud from '../assets/weather/icons/cloud.png';
import rain from '../assets/weather/icons/rain.png';
import snow from '../assets/weather/icons/snow.png';
import wind from '../assets/weather/icons/wind.png';
import heat from '../assets/weather/icons/heat.png';
import dust from '../assets/weather/icons/dust.png';
const icons = {sun,partly,cloud,rain,snow,wind,heat,dust};
export function getWeatherIconCondition(weather, temperature, pm10, pm25) {
 const s=String(weather||'').toLowerCase();
 if (/눈|snow|sleet|진눈/.test(s)) return 'snow';
 if (/비|rain|drizzle|shower|소나기|강수|뇌우|번개/.test(s)) return 'rain';
 if (/폭염|heat|hot/.test(s) || (temperature != null && temperature !== '' && Number(temperature)>=33)) return 'heat';
 if (/미세먼지|황사|dust|pollution/.test(s) || (pm10 != null && Number(pm10)>80) || (pm25 != null && Number(pm25)>35)) return 'dust';
 if (/바람|강풍|wind|storm/.test(s)) return 'wind';
 if (/흐림|overcast|먹구름/.test(s)) return 'cloud';
 if (/구름|partly|cloud/.test(s)) return 'partly';
 return 'sun';
}
export default function WeatherIcon({weather, temperature, pm10, pm25, size='medium', night=false}) {
 const condition=getWeatherIconCondition(weather,temperature,pm10,pm25);
 return <img className={`dayair-weather-icon ${size}`} src={icons[condition]} alt={`${weather || '맑음'} 날씨 아이콘`} draggable={false} loading="lazy" />;
}
