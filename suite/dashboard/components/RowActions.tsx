// For the buttons at the end of a clickable table row: spread on their wrapper. Clicks and keys on them (and in any
// dialog they open, whose events bubble through React's tree) stay there; otherwise the row takes Enter or Space as
// "open this row" as well, and a Space typed in the dialog never arrives.
import type { KeyboardEvent, MouseEvent } from 'react';

export const STOP = {
  onClick: (event: MouseEvent) => event.stopPropagation(),
  onKeyDown: (event: KeyboardEvent) => event.stopPropagation(),
};
