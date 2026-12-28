// Cambric: Segmented control, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: a segmented control with data-theme-switch sets the page's theme. Each choice's value is a theme's name in
// lower case, or "auto" to follow the device. With a name in data-theme-switch the choice is remembered on this device
// under it; to use it before the first paint, put this in <head>, with the same name:
//   <script>try{document.documentElement.dataset.theme=localStorage.getItem("my-theme")||"auto"}catch(e){}</script>
{
  const root = document.documentElement;
  const every = () => [...document.querySelectorAll("[data-theme-switch]")];
  const show = theme => {
    for (const set of every()) for (const input of set.querySelectorAll("input[type=radio]")) input.checked = input.value === theme;
  };
  const known = theme => every().some(set => [...set.querySelectorAll("input[type=radio]")].some(input => input.value === theme));
  addEventListener("change", e => {
    const set = e.target.closest && e.target.closest("[data-theme-switch]");
    if (!set) return;
    root.dataset.theme = e.target.value;
    show(e.target.value);
    if (set.dataset.themeSwitch) try { localStorage.setItem(set.dataset.themeSwitch, e.target.value); } catch (e) {}
  });
  let saved = null;
  const named = every().find(set => set.dataset.themeSwitch);
  if (named) try { saved = localStorage.getItem(named.dataset.themeSwitch); } catch (e) {}
  if (saved && known(saved)) root.dataset.theme = saved;
  if (known(root.dataset.theme)) show(root.dataset.theme);
}
})();
