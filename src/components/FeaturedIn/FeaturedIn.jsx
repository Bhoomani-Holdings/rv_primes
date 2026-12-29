import { useEffect, useState } from 'react';
import './FeaturedIn.css';
import economicTimesImg from '../../assets/featured/economic-times.svg';
import moneycontrolImg from '../../assets/featured/moneycontrol.svg';
import livemintImg from '../../assets/featured/livemint.svg';
import businessTodayImg from '../../assets/featured/business-today.svg';
import entrepreneurImg from '../../assets/featured/entrepreneur.svg';
import { apiAssetUrl } from '../../config/api';

const outlets = [
  { name: 'Economic Times', image: economicTimesImg, mediaKey: 'pressEconomicTimes' },
  { name: 'Moneycontrol', image: moneycontrolImg, mediaKey: 'pressMoneycontrol' },
  { name: 'LiveMint', image: livemintImg, mediaKey: 'pressLiveMint' },
  { name: 'Business Today', image: businessTodayImg, mediaKey: 'pressBusinessToday' },
  { name: 'Entrepreneur', image: entrepreneurImg, mediaKey: 'pressEntrepreneur' },
];

export default function FeaturedIn({ homeMedia = {} }) {
  const [selectedOutlet, setSelectedOutlet] = useState(null);
  const configuredOutlets = outlets.map((outlet) => {
    const configuredImage = homeMedia[outlet.mediaKey]?.url || homeMedia[outlet.mediaKey];
    return {
      ...outlet,
      image: configuredImage ? apiAssetUrl(configuredImage) : outlet.image,
      popupImage: homeMedia[`${outlet.mediaKey}Popup`]?.url
        ? apiAssetUrl(homeMedia[`${outlet.mediaKey}Popup`].url)
        : homeMedia[`${outlet.mediaKey}Popup`]
          ? apiAssetUrl(homeMedia[`${outlet.mediaKey}Popup`])
          : '',
    };
  });
  // Duplicate the list so the logo marquee loops without a visible jump.
  const loop = [...configuredOutlets, ...configuredOutlets];

  useEffect(() => {
    if (!selectedOutlet) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSelectedOutlet(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedOutlet]);

  return (
    <div className="featured-in" role="region" aria-label="As featured in">
      <div className="featured-in-label">As Featured In</div>
      <div className="featured-in-viewport">
        <ul className="featured-in-track">
          {loop.map((outlet, i) => (
            <li
              className="featured-card"
              key={`${outlet.name}-${i}`}
              aria-hidden={i >= outlets.length ? 'true' : undefined}
            >
              <button
                type="button"
                className="featured-card-button"
                aria-label={`View ${outlet.name} image`}
                tabIndex={i >= outlets.length ? -1 : 0}
                onClick={() => setSelectedOutlet(outlet)}
              >
                <img src={outlet.image} alt="" loading="lazy" decoding="async" />
                <span className="featured-card-name">{outlet.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {selectedOutlet && (
        <div
          className="featured-image-modal"
          role="presentation"
          onClick={() => setSelectedOutlet(null)}
        >
          <div
            className="featured-image-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedOutlet.name} image`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="featured-image-close"
              aria-label="Close image"
              onClick={() => setSelectedOutlet(null)}
            >
              ×
            </button>
            {selectedOutlet.popupImage ? (
              <img src={selectedOutlet.popupImage} alt={`${selectedOutlet.name} feature`} />
            ) : (
              <p className="featured-image-missing">
                Add a popup image for {selectedOutlet.name} in Home Configurations.
              </p>
            )}
            <span>{selectedOutlet.name}</span>
          </div>
        </div>
      )}
    </div>
  );
}
