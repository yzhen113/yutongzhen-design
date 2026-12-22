/**
 * Marks the page with `data-text-selected` on <html> while some text is
 * highlighted, so the bio links' hand-drawn scribbles can stay hidden then:
 * dragging across a sentence passes over its links, and they should only
 * draw on a deliberate hover (see the scribble rules in globals.css).
 * Installed once, by the first scribble that mounts.
 */
let watching = false;

export function watchTextSelection() {
  if (watching || typeof document === "undefined") return;
  watching = true;
  const root = document.documentElement;
  const update = () => {
    const selection = document.getSelection();
    const selected = !!selection && !selection.isCollapsed && selection.toString().trim() !== "";
    root.toggleAttribute("data-text-selected", selected);
  };
  document.addEventListener("selectionchange", update);
  update();
}
