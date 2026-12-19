import {readPreferences,readRushProgress,writePreferences} from "./rush-preferences";
import {districtLabel} from "../street/district-labels";
import "./rush-menu.css";

export function mountRushMenu(app:HTMLElement) {
  let storage:Storage|null=null;
  try{storage=window.localStorage;}catch{/* Session-only preferences. */}
  const prefs=readPreferences(storage);
  const progress=readRushProgress(storage);
  const title=progress.kind==="fresh"?"Start":progress.kind==="saved"?"Continue" : progress.kind==="blocked"?"Progress unavailable":"Open stall";
  const note=progress.kind==="saved"
    ? progress.day? `Saved Day ${progress.day} · Visit the supplier before opening.` : "Open your saved stall. This does not reset progress."
    : progress.kind==="fresh" ? `Day 1 · ${districtLabel(1)}`
    : progress.kind==="blocked" ? "Your saved record could not be read. It hasn’t been changed. Keep this browser profile; nothing was reset."
    : "Storage unavailable. Preferences may be session-only.";

  app.innerHTML=`<main class="rush-menu" aria-labelledby="rush-title">
    <section class="rush-board">
      <p class="rush-edition"><span>BAYANIHAN EDITION</span><span>•</span><span>MANILA, PH</span></p>
      <div class="rush-brand"><span>MANILA</span><span>RUSH</span></div>
      <div class="rush-cart" aria-hidden="true">
        <svg viewBox="0 0 280 168" focusable="false">
          <circle cx="140" cy="82" r="70" fill="#d39b54"/>
          <path d="M14 123V82h24v-9h13v16h24v34m139 0V78h16V62h17v20h20v41" fill="#52342e"/>
          <path d="M34 8q30 19 58 0m96 0q26 16 54 0" fill="none" stroke="#fbe2aa" stroke-width="2.5"/>
          <path d="M39 12l8 4-6 8zm16 5l10 1-5 9zm16 1l10-3-1 11zm121-4l10 4-6 8zm18 4l11-1-4 10zm17-3l11-5v12z" fill="#a34636"/>
          <path d="M111 81l-5-11m18 10-2-13m14 14 3-10" stroke="#fff0c5" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M27 147H253" stroke="#394e47" stroke-width="6" stroke-linecap="round"/>
          <circle cx="71" cy="140" r="19" fill="#182b2b" stroke="#eadbbc" stroke-width="4"/>
          <circle cx="212" cy="140" r="19" fill="#182b2b" stroke="#eadbbc" stroke-width="4"/>
          <path d="M49 67H233V135H49Z" fill="#276756" stroke="#223e35" stroke-width="6"/>
          <path d="M49 110H233V135H49Z" fill="#f0b756"/>
          <path d="M46 74H239" stroke="#f3d9a2" stroke-width="8" stroke-linecap="round"/>
          <path d="M62 67V24M220 67V24" stroke="#f3d9a2" stroke-width="8"/>
          <path d="M54 22H224L245 49H33Z" fill="#f5c76d" stroke="#263e32" stroke-width="5"/>
          <path d="M76 25H99L94 46H66Zm51 0h26v21h-26Zm51 0h24l11 21h-28Z" fill="#a84335"/>
          <path d="M33 50H245" stroke="#f4e7bd" stroke-width="7"/>
          <path d="M68 92H214" stroke="#b1cfaa" stroke-width="3" stroke-dasharray="4 7"/>
          <circle cx="137" cy="119" r="6" fill="#f9e6be"/>
        </svg>
      </div>
      <p class="rush-tag">Bayanihan · Manila street food</p>
      <h1 id="rush-title">Open for merienda</h1>
      <p class="rush-description">${note}</p>
      <div class="rush-actions">
        <button type="button" data-run${progress.kind==="blocked"?" disabled":""}>${title}</button>
        <button type="button" data-settings aria-haspopup="dialog">Settings</button>
      </div>
      <p data-failure role="status" hidden></p>
    </section>
    <dialog class="rush-settings" aria-labelledby="rush-settings-title">
      <p class="rush-dialog-kicker" aria-hidden="true">STALL SETTINGS</p>
      <h2 id="rush-settings-title">Settings</h2>
      <label><input type="checkbox" data-sound> Sound on</label>
      <label><input type="checkbox" data-motion aria-describedby="rush-motion-note"> Reduce motion</label>
      <p id="rush-motion-note">The game also respects your device’s reduced-motion setting.</p>
      <h3>Controls</h3>
      <p><strong>Mouse / touch:</strong> tap or click order controls; drag food to the cooking or serving station.</p>
      <p><strong>Keyboard:</strong> Tab moves between controls, Space activates the main action when no control is focused, F responds to incidents, and Esc pauses a shift.</p>
      <p data-save-status role="status" aria-live="polite"></p>
      <form method="dialog"><button type="submit">Done</button></form>
    </dialog>
  </main>`;
  const find=<E extends HTMLElement>(q:string)=>app.querySelector<E>(q)!;
  const dialog=find<HTMLDialogElement>(".rush-settings");
  const sound=find<HTMLInputElement>("[data-sound]"), motion=find<HTMLInputElement>("[data-motion]");
  const settings=find<HTMLButtonElement>("[data-settings]"), run=find<HTMLButtonElement>("[data-run]");
  const saveStatus=find<HTMLElement>("[data-save-status]");
  sound.checked=prefs.sound; motion.checked=prefs.reduceMotion;
  function save(){
    prefs.sound=sound.checked;prefs.reduceMotion=motion.checked;
    saveStatus.textContent=writePreferences(storage,prefs)?"Settings saved.":"Settings apply for this visit only.";
  }
  sound.addEventListener("change",save);motion.addEventListener("change",save);
  settings.addEventListener("click",()=>{dialog.showModal();sound.focus();});
  dialog.addEventListener("close",()=>settings.focus());
  run.addEventListener("click",async()=>{
    if(progress.kind==="blocked")return;
    run.disabled=true;settings.disabled=true;run.textContent="Opening stall…";
    try{
      const {startStall}=await import("../street/stall");
      await startStall({
        sound:prefs.sound,
        continueFromMenu:progress.kind==="saved",
        reduceMotion:prefs.reduceMotion,
        onSoundChanged(soundOn){prefs.sound=soundOn;writePreferences(storage,prefs);},
        onReturnToMenu(){window.location.reload();},
      });
    }catch(error){
      console.error(error);
      const errorPanel=document.createElement("div");
      errorPanel.className="load-street";errorPanel.setAttribute("role","status");
      const copy=document.createElement("p");
      copy.textContent="Manila Rush could not open. It needs WebGL 2 and graphics acceleration.";
      const retry=document.createElement("button");
      retry.type="button";retry.textContent="Reload menu";retry.onclick=()=>window.location.reload();
      errorPanel.append(copy,retry);app.replaceChildren(errorPanel);retry.focus();
    }
  });
}
