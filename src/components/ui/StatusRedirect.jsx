import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Counts down, then goes to `to` (a site path) or calls `onDone`. Shown under a success or failure message.
export default function StatusRedirect({ seconds = 8, to, onDone, label }) {
  const navigate = useNavigate();
  const [left, setLeft] = useState(seconds);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);

  useEffect(() => {
    const timer = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (left > 0) return;
    if (to) navigate(to);
    else done.current?.();
  }, [left, to, navigate]);

  return (
    <p className="mute status-redirect" aria-live="polite" style={{ fontSize: 13, marginTop: 14 }}>
      Taking you to {label} in {left}s…
    </p>
  );
}
