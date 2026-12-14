import { useEffect, useState } from 'react';

export default function useStoreRefresh() {
  const [revision, refresh] = useState(0);
  useEffect(() => {
    function reload() {
      if (!document.hidden) refresh(value => value + 1);
    }
    const timer = setInterval(reload, 60000);
    window.addEventListener('focus', reload);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', reload);
    };
  }, []);
  return revision;
}
