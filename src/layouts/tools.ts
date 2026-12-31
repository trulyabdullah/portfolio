export const magnifier = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';
const close = '<button class="dismiss" aria-label="Close" data-dismiss>×</button>';
export const tools = `
<dialog id="palette" class="sheet" aria-label="Command palette">
  <div class="query-box">
    ${magnifier}
    <input id="commands" type="text" role="combobox" aria-label="Search pages and actions" placeholder="Search pages and actions" maxlength="160"
      aria-autocomplete="list" aria-controls="options" aria-expanded="true" autocomplete="off" autofocus>
    ${close}
  </div>
  <div id="options" role="listbox" aria-label="Pages and actions"></div>
  <p id="palette-status" aria-live="polite"></p>
  <div class="sheet-foot">
    <a class="text-link" id="all-results" href="/search/">Full search ↗</a>
    <button id="clear-recent" hidden>Clear history</button>
    <button data-help>Shortcuts <kbd>?</kbd></button>
  </div>
</dialog>
<dialog id="preferences" class="sheet" aria-labelledby="preferences-title">
  <div class="sheet-title"><h2 id="preferences-title">Appearance</h2>${close}</div>
  <fieldset><legend>Theme</legend>
    <button data-mode="system">System</button>
    <button data-mode="light">Light</button>
    <button data-mode="dark">Dark</button>
  </fieldset>
  <fieldset><legend>Accent</legend>
    <button data-color="blue">Blue</button>
    <button data-color="forest">Forest</button>
    <button data-color="plum">Plum</button>
  </fieldset>
  <div class="sheet-foot">
    <button id="reduce">Pause motion</button>
    <button class="text-link" id="reset-colors">Reset appearance</button>
  </div>
  <label><input type="checkbox" id="effects" checked> Enable playful effects</label>
  <button class="text-link" data-pet-reset hidden>Invite the cat back</button>
</dialog>
<dialog id="key-help" class="sheet" aria-labelledby="help-title">
  <div class="sheet-title"><h2 id="help-title">Keyboard shortcuts</h2>${close}</div>
  <dl>
    <div><dt>Command palette</dt><dd><kbd>Ctrl</kbd> or <kbd>⌘</kbd> + <kbd>K</kbd></dd></div>
    <div><dt>Move and choose</dt><dd><kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd></dd></div>
    <div><dt>Close</dt><dd><kbd>Esc</kbd></dd></div>
    <div><dt>Work</dt><dd><kbd>G</kbd> then <kbd>P</kbd></dd></div>
    <div><dt>Lab</dt><dd><kbd>G</kbd> then <kbd>L</kbd></dd></div>
    <div><dt>Home</dt><dd><kbd>G</kbd> then <kbd>H</kbd></dd></div>
    <div><dt>Show this guide</dt><dd><kbd>?</kbd></dd></div>
  </dl>
  <label><input type="checkbox" id="single-keys" checked> Enable single-key shortcuts (G and ?)</label>
</dialog>`;
