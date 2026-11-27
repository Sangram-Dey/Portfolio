import { useEffect } from 'react';
import { initAudio, setChapterAmbience, setMuted } from './audio';
import { useJourney } from './store';

/** Top-right sound switch; also keeps the ambience pad in step with the chapter. */
export function SoundToggle() {
  const soundOn = useJourney((s) => s.soundOn);
  const chapter = useJourney((s) => s.chapter);

  useEffect(() => setChapterAmbience(chapter), [chapter, soundOn]);

  const toggle = () => {
    const next = !soundOn;
    useJourney.getState().setSoundOn(next);
    if (next) initAudio(); // runs inside the click, so the browser allows audio to start
    setMuted(!next);
  };

  return (
    <button
      onClick={toggle}
      aria-pressed={soundOn}
      style={{
        position: 'fixed', top: 18, right: 18, zIndex: 20, padding: '8px 14px', borderRadius: 999,
        border: '1px solid rgba(20,32,46,.15)', background: 'rgba(255,255,255,.6)', backdropFilter: 'blur(10px)',
        font: '500 13px Inter, system-ui, sans-serif', color: '#14202e', cursor: 'pointer',
      }}
    >
      Sound {soundOn ? 'on' : 'off'}
    </button>
  );
}
