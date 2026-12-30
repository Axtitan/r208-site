/* Frames that come evenly look smoother than frames that come fast. Screens refresh 60 to 165 times a second; this draws on every first, second or
   third refresh and keeps to it, at about 55 to 60 pictures a second or more. If the device can't keep up it is given fewer pixels, then a slower
   rhythm, and last of all no moving shadows. That is settled in the first seconds: a picture that keeps changing sharpness is worse than a soft one. */
export function createPace(){
  const gaps = []; let ratio = 1, set = {}, last = 0, drawn = 0, beat = 0, every = 1, n = 0, late = 0, wait = 24, calm = 0, trial = 0, shadows = true, going = false, base = 1, from = 0, work = 0;
  // how often the screen refreshes: the shortest gaps between its calls, listened to from the start, while the room is being built
  const note = now => { const d = now - last; last = now; if (d > 2 && d < 60){ gaps.push(d); if (gaps.length > 120) gaps.shift(); } return d; };
  const measure = () => { const b = gaps.slice().sort((x, y) => x - y)[Math.floor(gaps.length*.1)]; if (b && (!beat || b < beat*.88)){ beat = b; base = every = Math.max(1, Math.floor(18.8/b)); n = late = 0; } };
  const listen = now => { if (going) return; note(now); requestAnimationFrame(listen); }; requestAnimationFrame(listen);
  const fits = (k, ms) => beat*k <= ms;
  // busy: the processor is the one that can't keep up, so fewer pixels wouldn't help and would only blur the picture
  function slow(busy){
    if (every < base) every = base;              // (it was going faster than it had to)
    else if (ratio > 1.01 && !busy) set.ratio(ratio = Math.max(1, ratio - .25));
    else if (fits(every + 1, 34.5)) every++;
    else if (shadows){ shadows = false; set.noShadows(); }
    else if (ratio > .8 && !busy) set.ratio(ratio = .75);
    else if (fits(every + 1, 51)) every++;
  }
  return {
    get state(){ return { beat:+beat.toFixed(1), every, ratio, shadows, calm }; },
    start(o){ set = o; ratio = o.start; },
    // how long a picture took to put together
    took(ms){ if (!wait) work += ms; },
    // is it time for the next picture? (now: the time the browser gives each refresh)
    due(now){
      if (!going){ going = true; measure(); drawn = now - 1e3; }
      const d = note(now); if (gaps.length % 40 === 0) measure();
      if (!beat || d > 250 || document.hidden){ drawn = now; return true; }        // (coming back to the tab)
      const gone = (now - drawn)/beat; if (gone < every - .5) return false;
      drawn = now; if (wait > 0){ wait--; from = now; return true; }     // the first pictures don't count, nor the ones right after a change
      n++; if (gone > every + .5) late++;
      if (n < 45 && (n < 12 || now - from < 900)) return true;
      const share = late/n, each = (now - from)/n, far = each/beat/every > 1.7, busy = work/n > each*.6; n = late = work = 0; from = now;
      if (trial === 1){ trial = 2; if (share > .08) every++; }
      else if (share > .2){ calm = 0; slow(busy); if (far) slow(busy); wait = 8; }
      else if (++calm === 3 && !trial && every > 1 && share < .03 && ratio === set.start){ trial = 1; every--; }      // steady with room to spare: see once if it can go faster
      return true;
    },
  };
}
