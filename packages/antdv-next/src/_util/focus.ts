/**
 * For a `focusin` or `focusout` listener on the root of a control: whether the focus only moves
 * between elements of that control, so that the control as a whole is neither focused nor blurred.
 */
export function isFocusMoveInside(event: FocusEvent) {
  return (event.currentTarget as Element).contains(event.relatedTarget as Node | null)
}
