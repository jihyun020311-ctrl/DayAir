import { useLanguage } from '../i18n';
export default function Rating({ score }) {
  const { t } = useLanguage();
  return (
    <span className="rating" aria-label={`5단계 중 ${score}단계`}>
      {[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= score ? 'filled' : ''} />)}
    </span>
  );
}
