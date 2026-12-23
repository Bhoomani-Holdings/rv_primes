import { useEffect, useRef } from 'react';
import homeGuideImage from '../../assets/home/active-projects-guide-home.jpeg';
import projectGuideImage from '../../assets/home/active-projects-guide-project.jpeg';
import './ActiveProjectsIntro.css';

// Pop-up shown as the visitor reaches featured projects.
// The Explore hotspot overlays the artwork CTA; close uses an overlaid control.
export default function ActiveProjectsIntro({ onClose, onExplore, showExploreAction = true }) {
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const closeGuide = () => {
    if (showExploreAction && onExplore) {
      onExplore({ fromClose: true });
      return;
    }
    onClose();
  };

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
      <section
        className={`aip-dialog aip-dialog--${showExploreAction ? 'home' : 'project'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="aip-title"
      >
        <h2 id="aip-title" className="aip-visually-hidden">Explore active projects</h2>

        <div className={`aip-stage aip-stage--${showExploreAction ? 'home' : 'project'}`}>
          <img
            src={showExploreAction ? homeGuideImage : projectGuideImage}
            alt="How to invest in 6 simple steps with Bhoomani Holdings Private Limited"
            width="1200"
            height={showExploreAction ? 1026 : 860}
          />

          <button
            ref={closeRef}
            type="button"
            className="aip-hotspot aip-hotspot-close"
            aria-label={showExploreAction ? 'Close and view featured projects' : 'Close investment guide'}
            onClick={closeGuide}
          />

          {showExploreAction && (
            <button
              type="button"
              className="aip-hotspot aip-hotspot-explore"
              aria-label="Explore active projects"
              onClick={() => onExplore({ fromClose: false })}
            />
          )}
        </div>

      </section>
    </div>
  );
}
