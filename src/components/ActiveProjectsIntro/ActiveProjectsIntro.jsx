import { useEffect, useRef } from 'react';
import guideImage from '../../assets/home/active-projects-guide.jpeg';
import './ActiveProjectsIntro.css';

// Pop-up shown while the visitor scrolls from "Our Ecosystem" towards "Featured Projects".
// The clickable areas sit over the button and the close icon printed in the artwork.
export default function ActiveProjectsIntro({ onClose, onExplore }) {
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKey = (event) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <div
      className="aip-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="aip-dialog" role="dialog" aria-modal="true" aria-labelledby="aip-title">
        <h2 id="aip-title" className="aip-visually-hidden">Explore active projects</h2>

        <div className="aip-stage">
          <img
            src={guideImage}
            alt="How to invest in 6 simple steps with Bhoomani Holdings Private Limited"
            width="1600"
            height="1200"
          />

          <button
            ref={closeRef}
            type="button"
            className="aip-hotspot aip-hotspot-close"
            aria-label="Close and view featured projects"
            onClick={() => onExplore({ fromClose: true })}
          />

          <button
            type="button"
            className="aip-hotspot aip-hotspot-explore"
            aria-label="Explore active projects"
            onClick={() => onExplore({ fromClose: false })}
          />
        </div>

      </section>
    </div>
  );
}
