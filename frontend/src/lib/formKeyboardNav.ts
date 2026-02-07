/**
 * Maneja tecla abajo/arriba en formularios: mueve el foco al siguiente/anterior
 * campo focusable y hace scroll para mantenerlo visible.
 */
export function handleFormArrowKeys(e: React.KeyboardEvent<HTMLFormElement>) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const form = e.currentTarget;
  const focusable = form.querySelectorAll<HTMLElement>(
    'input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])'
  );
  const arr = Array.from(focusable);
  const i = arr.indexOf(document.activeElement as HTMLElement);
  if (i === -1) return;
  if (e.key === 'ArrowDown' && i < arr.length - 1) {
    e.preventDefault();
    const next = arr[i + 1];
    next.focus();
    next.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else if (e.key === 'ArrowUp' && i > 0) {
    e.preventDefault();
    const prev = arr[i - 1];
    prev.focus();
    prev.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}
