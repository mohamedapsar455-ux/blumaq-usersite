import { useEffect, useState } from 'react';

const subscribers = new Set();
let refreshTimer = null;

function reload() {
  if (document.hidden) return;
  subscribers.forEach((subscriber) => subscriber());
}

function subscribe(subscriber) {
  subscribers.add(subscriber);
  if (subscribers.size === 1) {
    window.addEventListener('focus', reload);
    refreshTimer = window.setInterval(reload, 60000);
  }

  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size === 0) {
      window.removeEventListener('focus', reload);
      window.clearInterval(refreshTimer);
      refreshTimer = null;
    }
  };
}

export default function useStoreRefresh() {
  const [revision, refresh] = useState(0);
  useEffect(() => {
    return subscribe(() => refresh((value) => value + 1));
  }, []);
  return revision;
}
