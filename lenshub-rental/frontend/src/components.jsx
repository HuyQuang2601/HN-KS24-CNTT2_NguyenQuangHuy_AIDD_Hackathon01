import { useEffect, useRef } from "react";

export const money = (value) => Number(value).toLocaleString("vi-VN") + " ₫";
export const dateText = (date) => date?.split("-").reverse().join("/") || "…";

const icons = {
  aperture: <><circle cx="12" cy="12" r="10"/><path d="m14 2.2-6 10.4m13.5-3.9H9.6m8.8 10.9-6-10.5M9.9 21.8l6-10.4M2.6 15.3h12M5.6 4.4l6 10.4"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4"/></>,
  camera: <><path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/></>,
  lens: <><ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v14c0 4 14 4 14 0V5M5 10c0 4 14 4 14 0M5 15c0 4 14 4 14 0"/></>,
  plus: <path d="M5 12h14M12 5v14"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  reset: <path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>,
  history: <path d="M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2"/>,
};

export function Icon({ name }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

export function Dialog({ title, onClose, busy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onCancel={(event) => {
      event.preventDefault();
      if (!busy) onClose();
    }}>
      <div className="heading">
        <h2 id="dialog-title">{title}</h2>
        <button className="plain" disabled={busy} aria-label="Đóng" onClick={onClose}><Icon name="close" /></button>
      </div>
      {children}
    </dialog>
  );
}
