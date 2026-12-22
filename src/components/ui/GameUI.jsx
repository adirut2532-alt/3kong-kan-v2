import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Brand({ small = false }) {
  return <div className={`brand ${small ? 'brand--small' : ''}`} aria-label="3กอง"><span>3</span>กอง{!small && <em>กาญจนบุรี</em>}</div>;
}
export function GameButton({ children, variant = 'primary', className = '', ...props }) {
  return <button type="button" className={`game-button game-button--${variant} ${className}`} {...props}>{children}</button>;
}
// Players keep the emoji stored on their account; the table shows the painted portrait that belongs to it.
const PORTRAITS = ['🦊', '🐯', '🐻', '🐼', '🐶', '🐱', '🐸', '🦁', '🐰'];
const RIVAL_COLUMNS = { 'rival:uncle': 0, 'rival:auntie': 1, 'rival:dude': 2 };
const MOOD_ROWS = { calm: 0, happy: 1, upset: 2 };
export function Avatar({ value = '🦊', size = '', className = '', mood = 'calm' }) {
  const classes = `game-avatar ${size && `game-avatar--${size}`} ${className}`;
  const column = RIVAL_COLUMNS[value], cell = PORTRAITS.indexOf(value);
  if (column !== undefined) return <span className={`${classes} game-avatar--rival`} data-mood={mood} style={{ backgroundPosition: `${column * 50}% ${MOOD_ROWS[mood] * 50}%` }} aria-hidden="true"/>;
  if (cell >= 0) return <span className={`${classes} game-avatar--portrait`} data-mood={mood} style={{ backgroundPosition: `${(cell % 3) * 50}% ${Math.floor(cell / 3) * 50}%` }} aria-hidden="true"/>;
  return <span className={classes} aria-hidden="true">{value}</span>;
}
export function Badge({ children, tone = 'neutral' }) {
  return <span className={`game-badge game-badge--${tone}`}>{children}</span>;
}
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus?.(); };
  }, []);
  return <dialog ref={ref} className="game-sheet" aria-label={title} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <header><h2>{title}</h2><GameButton variant="icon" aria-label="ปิด" onClick={onClose}><X size={22}/></GameButton></header>
    <div className="game-sheet__body">{children}</div>
  </dialog>;
}
