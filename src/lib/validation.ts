/**
 * Keeps aria-invalid and aria-describedby synchronized with CSS :user-invalid
 * and provides a graceful fallback for browsers without :user-invalid.
 */
export function attachValidationAria(root: HTMLElement | Document = document): () => void {
  const supportsUserInvalid =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('selector(:user-invalid)');

  const dirtyState = new WeakMap<Element, { hasInteracted: boolean; hasBlurred: boolean }>();
  const flagged = new WeakSet<Element>();
  const announced = new WeakSet<Element>();

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);
  let timer: number | undefined;

  const linkError = (el: HTMLElement, shown: boolean) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announce = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const errorEl = document.getElementById(errorId);
    if (!errorEl) return;
    const label = el.labels?.[0]?.textContent?.trim();
    window.clearTimeout(timer);
    announcer.textContent = '';
    timer = window.setTimeout(() => {
      announcer.textContent = label ? `${label}: ${errorEl.textContent?.trim() || ''}` : errorEl.textContent?.trim() || '';
    }, 450);
  };

  const sync = (target: EventTarget | null, shouldAnnounce = false) => {
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) {
      return;
    }
    const invalid = supportsUserInvalid
      ? target.matches(':user-invalid')
      : (() => {
          const st = dirtyState.get(target);
          return Boolean(st?.hasInteracted && st?.hasBlurred && !target.validity.valid);
        })();

    if (!supportsUserInvalid) {
      const st = dirtyState.get(target);
      if (st?.hasInteracted && st?.hasBlurred) {
        target.classList.toggle('user-invalid-fallback', !target.validity.valid);
        target.classList.toggle('user-valid-fallback', target.validity.valid);
      }
    }

    if (invalid) {
      if (shouldAnnounce && !announced.has(target)) {
        announce(target);
        announced.add(target);
      }
      target.setAttribute('aria-invalid', 'true');
      linkError(target, true);
      flagged.add(target);
    } else if (flagged.has(target) || target.getAttribute('aria-invalid') !== 'true') {
      target.setAttribute('aria-invalid', 'false');
      linkError(target, false);
      flagged.delete(target);
      announced.delete(target);
    }
  };

  root.querySelectorAll('input, select, textarea').forEach((el) => {
    if (!el.hasAttribute('aria-invalid')) el.setAttribute('aria-invalid', 'false');
  });

  const onBlur = (e: Event) => {
    const t = e.target;
    if (t instanceof Element) {
      const st = dirtyState.get(t) || { hasInteracted: false, hasBlurred: false };
      st.hasBlurred = true;
      dirtyState.set(t, st);
    }
    sync(t, true);
  };
  const onInput = (e: Event) => {
    const t = e.target;
    if (t instanceof Element) {
      const st = dirtyState.get(t) || { hasInteracted: false, hasBlurred: false };
      st.hasInteracted = true;
      dirtyState.set(t, st);
    }
    sync(t, false);
  };
  const onChange = (e: Event) => onInput(e);
  const onInvalid = (e: Event) => {
    const t = e.target;
    if (t instanceof Element) {
      dirtyState.set(t, { hasInteracted: true, hasBlurred: true });
      announced.add(t);
    }
    sync(t, false);
  };

  root.addEventListener('blur', onBlur, true);
  root.addEventListener('input', onInput, true);
  root.addEventListener('change', onChange, true);
  root.addEventListener('invalid', onInvalid, true);

  return () => {
    window.clearTimeout(timer);
    announcer.remove();
    root.removeEventListener('blur', onBlur, true);
    root.removeEventListener('input', onInput, true);
    root.removeEventListener('change', onChange, true);
    root.removeEventListener('invalid', onInvalid, true);
  };
}

/** Light-dismiss click fallback for browsers without <dialog closedby="any"> */
export function attachDialogLightDismiss(dialog: HTMLDialogElement): () => void {
  if ('closedBy' in HTMLDialogElement.prototype) return () => {};
  const handler = (event: MouseEvent) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) dialog.close();
  };
  dialog.addEventListener('click', handler);
  return () => dialog.removeEventListener('click', handler);
}
