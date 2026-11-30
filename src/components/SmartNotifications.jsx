
import { useEffect, useRef, useState } from 'react';

export default function SmartNotifications({
  message = '',
  enabled = true,
}) {
  const [notification, setNotification] = useState('');
  const lastMessage = useRef('');

  useEffect(() => {
    if (!enabled) {
      setNotification('');
      return;
    }

    if (!message || message === lastMessage.current) return;

    lastMessage.current = message;
    setNotification(message);

    const timer = setTimeout(() => {
      setNotification('');
    }, 5000);

    return () => clearTimeout(timer);
  }, [message, enabled]);

  if (!notification || !enabled) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: 420,
        padding: '16px 20px',
        borderRadius: 14,
        background: 'rgba(22, 43, 69, 0.82)',
        backdropFilter: 'blur(22px)',
        WebkitBackdropFilter: 'blur(22px)',
        border: '1px solid rgba(255,255,255,0.28)',
        color: '#ffffff',
        boxShadow: '0 8px 28px rgba(0,0,0,0.2)',
        zIndex: 9999,
        fontSize: 14,
        lineHeight: 1.5,
      }}
    >
      <strong>DayAir 스마트 알림</strong>
      <div style={{ marginTop: 6 }}>{notification}</div>
    </div>
  );
}
