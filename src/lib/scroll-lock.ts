let locks = 0;
let previousOverflow = "";

/**
 * Lock body scroll and return the function that releases it. Ref-counted so
 * overlapping modals (the mobile drawer handing off to the chat sheet) can't
 * restore each other's stale `overflow` value and leave the page stuck.
 */
export function lockBodyScroll(): () => void {
  if (locks === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  locks += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0) document.body.style.overflow = previousOverflow;
  };
}
