// Cambric: Upload, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: lists the chosen files below the drop area (name, size, a remove button), marks the ones over the
// input's data-max-bytes, and shows drag over. A picture shows as itself. Without this the area still takes files by
// click or drop. A page that sends files on its own tells the list how each one is going, by its name:
//   input.dispatchEvent(new CustomEvent("cb-upload", { bubbles: true, detail: { name: "list.pdf", done: 0.62, say: "62%, 3 seconds left" } }))
// done: 1 ends it; error: "Didn't finish: the connection dropped" marks it and offers Try again. Pressing Stop or Try
// again sends "cb-upload-stop" or "cb-upload-retry" from the input, with the file's name in detail.
function uploadSize(bytes) {
  return bytes < 1024 ? `${bytes} bytes` : bytes < 1048576 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(2)} MB`;
}
function uploadList(input) {
  const list = input.closest(".cb-upload")?.querySelector(".cb-upload-list");
  if (!list || !input.files) return; // .files is null on anything but a file input
  const max = Number(input.dataset.maxBytes) || Infinity;
  // The words for a wide screen and, where there are some, the shorter ones for a phone.
  for (const title of input.closest(".cb-upload-drop").querySelectorAll("[data-more]")) {
    title.dataset.first ??= title.textContent;
    title.textContent = input.files.length ? title.dataset.more : title.dataset.first;
  }
  list.replaceChildren(...[...input.files].map((file, i) => {
    const li = document.createElement("li");
    const big = file.size > max;
    if (big) li.classList.add("cb-is-invalid");
    li.innerHTML = `<span class="cb-upload-pic"><svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#file-text"/></svg></span>` +
      '<div class="cb-list-text"><span class="cb-list-main"></span><span class="cb-list-sub"></span></div>' +
      `<span class="cb-upload-actions"><button type="button" class="cb-list-action"><svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#x"/></svg><span class="cb-upload-word">Remove</span></button></span>`;
    if (/^image\/(png|jpeg|gif|webp|avif)$/.test(file.type)) {
      const img = document.createElement("img");
      img.alt = "";
      img.onload = img.onerror = () => URL.revokeObjectURL(img.src);
      img.src = URL.createObjectURL(file);
      li.querySelector(".cb-upload-pic").replaceChildren(img);
    }
    li.querySelector(".cb-list-main").textContent = file.name;
    li.querySelector(".cb-list-sub").textContent = big ? `Error: ${uploadSize(file.size)}, too big. The limit is ${uploadSize(max)}.` : uploadSize(file.size);
    const remove = li.querySelector("button");
    remove.setAttribute("aria-label", `Remove ${file.name}`);
    remove.addEventListener("click", () => {
      const keep = new DataTransfer();
      [...input.files].forEach((f, j) => { if (j !== i) keep.items.add(f); });
      input.files = keep.files;
      uploadList(input);
      input.focus();
    });
    return li;
  }));
}
document.addEventListener("change", e => {
  if (e.target.matches && e.target.matches(".cb-upload-input")) uploadList(e.target);
});
const uploadAct = (row, action, icon, words, name) => {
  const input = row.closest(".cb-upload").querySelector(".cb-upload-input");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cb-list-action cb-upload-act";
  button.innerHTML = `<svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#${icon}"/></svg>${icon === "x" ? `<span class="cb-upload-word">${words}</span>` : words}`;
  button.setAttribute("aria-label", `${words}: ${name}`);
  button.addEventListener("click", () => input.dispatchEvent(new CustomEvent(action, { bubbles: true, detail: { name } })));
  row.querySelector(".cb-upload-actions").prepend(button);
};
document.addEventListener("cb-upload", e => {
  const { name, done, say, error } = e.detail || {};
  const row = [...(e.target.closest?.(".cb-upload")?.querySelectorAll(".cb-upload-list > li") || [])].find(li => li.querySelector(".cb-list-main").textContent === name);
  if (!row || !row.querySelector(".cb-upload-actions")) return;
  const sub = row.querySelector(".cb-list-sub"), remove = row.querySelector(".cb-list-action:not(.cb-upload-act)");
  sub.dataset.size ??= sub.textContent;
  let bar = row.querySelector(".cb-upload-bar");
  const going = !error && done < 1;
  if (!going || !bar) row.querySelectorAll(".cb-upload-act").forEach(b => b.remove());
  row.classList.toggle("cb-is-invalid", !!error);
  remove.hidden = going;
  if (going) {
    if (!bar) {
      bar = document.createElement("span");
      bar.className = "cb-upload-bar";
      bar.setAttribute("role", "progressbar");
      bar.setAttribute("aria-label", name);
      sub.before(bar);
      sub.setAttribute("aria-live", "off"); // the bar says how far; the words would be read at every step
      uploadAct(row, "cb-upload-stop", "x", "Stop", name);
    }
    bar.style.setProperty("--cb-value", done);
    bar.setAttribute("aria-valuenow", Math.round(done * 100));
    sub.textContent = say || `${Math.round(done * 100)}%`;
    return;
  }
  if (bar) bar.remove();
  sub.removeAttribute("aria-live");
  sub.textContent = error ? `Error: ${error}` : say || sub.dataset.size;
  if (error) uploadAct(row, "cb-upload-retry", "refresh", "Try again", name);
});
for (const type of ["dragenter", "dragleave", "drop"]) {
  document.addEventListener(type, e => {
    const drop = e.target.closest && e.target.closest(".cb-upload-drop");
    if (drop && !drop.querySelector(":disabled")) drop.classList.toggle("cb-is-over", type === "dragenter");
  });
}
// One file at once: say which file was opened, in the area's live line. The page decides first: the input sends
// "cb-upload-open" with the file in detail, and a page that won't take it calls preventDefault() and may set detail.say
// to its reason ("Not a picture: notes.txt"), which the line then says. Closing the file dialog without choosing keeps
// the line as it was, since the file opened before is still the one in use.
document.addEventListener("change", e => {
  const input = e.target;
  if (!(input.matches && input.matches(".cb-upload-single .cb-upload-input"))) return;
  const said = input.closest(".cb-upload")?.querySelector(".cb-upload-file");
  if (!said || !input.files || !input.files.length) return;
  const ask = new CustomEvent("cb-upload-open", { bubbles: true, cancelable: true, detail: { file: input.files[0], say: "" } });
  if (input.dispatchEvent(ask)) said.textContent = `Opened ${input.files[0].name}`;
  else if (ask.detail.say) said.textContent = ask.detail.say;
});
// A file the page can only judge later (a picture that won't decode): send "cb-upload-said" from the input with the
// words in detail.say, and the line says them. An empty say clears the line.
document.addEventListener("cb-upload-said", e => {
  const input = e.target;
  if (!(input.matches && input.matches(".cb-upload-single .cb-upload-input"))) return;
  const said = input.closest(".cb-upload")?.querySelector(".cb-upload-file");
  if (said) said.textContent = (e.detail && e.detail.say) || "";
});
// data-drop="page": a file dropped anywhere on the page goes to that input, as if dropped on its area.
let uploadHeld = 0;
const uploadPageInput = () => document.querySelector('.cb-upload-input[data-drop="page"]:not(:disabled)');
const uploadHasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes("Files");
document.addEventListener("dragenter", e => {
  const input = uploadPageInput();
  if (!input || !uploadHasFiles(e)) return;
  uploadHeld++;
  input.closest(".cb-upload-drop").classList.add("cb-is-over");
});
document.addEventListener("dragleave", e => {
  const input = uploadPageInput();
  if (!input || !uploadHasFiles(e)) return;
  if (--uploadHeld <= 0) { uploadHeld = 0; input.closest(".cb-upload-drop").classList.remove("cb-is-over"); }
});
document.addEventListener("dragover", e => { if (uploadPageInput() && uploadHasFiles(e) && !(e.target.matches && e.target.matches(".cb-upload-input"))) e.preventDefault(); });
document.addEventListener("drop", e => {
  const input = uploadPageInput();
  if (!input || !uploadHasFiles(e)) return;
  uploadHeld = 0;
  input.closest(".cb-upload-drop").classList.remove("cb-is-over");
  if (e.target === input) return; // dropped on the area itself: the input takes it natively
  e.preventDefault();
  const one = new DataTransfer();
  one.items.add(e.dataTransfer.files[0]);
  input.files = one.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
});
})();
