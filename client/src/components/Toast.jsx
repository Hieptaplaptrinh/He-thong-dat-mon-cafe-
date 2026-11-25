import { useState, useCallback } from 'react';

// Hook hiển thị thông báo nhỏ: const [toast, show] = useToast();  ... {toast}
export function useToast() {
  const [msg, setMsg] = useState('');
  const show = useCallback((m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 1800);
  }, []);
  return [msg ? <div className="toast">{msg}</div> : null, show];
}
