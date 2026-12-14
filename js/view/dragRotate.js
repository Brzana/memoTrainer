/**
 * Mouse/touch input on the canvas: dragging rotates, a short press is a tap.
 * Only the first pointer is tracked, so a second finger is ignored.
 */
const TAP_TOLERANCE_PX = 6;

/**
 * @param {HTMLElement} element
 * @param {Object} handlers
 * @param {(dx: number, dy: number) => void} handlers.onDrag   pixels moved since the last event
 * @param {(clientX: number, clientY: number) => void} handlers.onTap
 * @param {(clientX: number|null, clientY: number|null) => void} [handlers.onHover]
 *        mouse moving without a button pressed; null when it leaves the element
 */
export function attachDragRotate(element, { onDrag, onTap, onHover }) {
  let drag = null;

  element.addEventListener('pointerdown', (e) => {
    if (drag) return;
    drag = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false };
    element.setPointerCapture(e.pointerId);
  });

  element.addEventListener('pointerleave', () => {
    if (!drag) onHover?.(null, null);
  });

  element.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType === 'mouse') onHover?.(e.clientX, e.clientY);
      return;
    }
    if (e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > TAP_TOLERANCE_PX) {
      drag.moved = true;
    }
    if (drag.moved && (dx || dy)) onDrag(dx, dy);
  });

  const finish = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const wasTap = !drag.moved && e.type === 'pointerup';
    drag = null;
    if (wasTap) onTap(e.clientX, e.clientY);
  };
  element.addEventListener('pointerup', finish);
  element.addEventListener('pointercancel', finish);
}
