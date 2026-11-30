
export default function PreparationIcon({ text = '' }) {
  const name = String(text).toLowerCase();

  let icon = '🎒';

  if (/우산|양산|umbrella/.test(name)) icon = '☂️';
  else if (/겉옷|외투|자켓|재킷|코트|옷|jacket|coat/.test(name)) icon = '🧥';
  else if (/물병|생수|물|water/.test(name)) icon = '💧';
  else if (/마스크|mask/.test(name)) icon = '😷';
  else if (/선글라스|sunglasses/.test(name)) icon = '🕶️';
  else if (/모자|hat|cap/.test(name)) icon = '🧢';
  else if (/장갑|gloves/.test(name)) icon = '🧤';
  else if (/목도리|스카프|scarf/.test(name)) icon = '🧣';
  else if (/선크림|자외선|sunscreen/.test(name)) icon = '☀️';

  return (
    <span className="preparation-icon" aria-hidden="true">
      {icon}
    </span>
  );
}
