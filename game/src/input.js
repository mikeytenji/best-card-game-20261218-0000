// input.js — full keyboard play beside the mouse: 1-5 pick a hand card,
// arrows or A/D move between beds, Enter plants, Space ends the turn,
// H toggles help, R starts a rematch. Draft picks reuse 1-3.

export function bindKeyboard(actions) {
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key >= '1' && key <= '5') {
      actions.onNumber(Number(key) - 1);
      event.preventDefault();
    } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      actions.onLaneMove(-1);
      event.preventDefault();
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      actions.onLaneMove(1);
      event.preventDefault();
    } else if (key === 'Enter') {
      actions.onConfirm();
      event.preventDefault();
    } else if (key === ' ') {
      actions.onEndTurn();
      event.preventDefault();
    } else if (key === 'h' || key === 'H' || key === 'Escape') {
      actions.onHelp();
    } else if (key === 'r' || key === 'R') {
      actions.onRematch();
    }
  });
}
