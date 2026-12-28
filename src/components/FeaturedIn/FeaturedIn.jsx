import React from 'react';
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
  const configuredOutlets = outlets.map((outlet) => {
    const configuredImage = homeMedia[outlet.mediaKey]?.url || homeMedia[outlet.mediaKey];
    return {
      ...outlet,
      image: configuredImage ? apiAssetUrl(configuredImage) : outlet.image,
    };
  });
  // Duplicate the list so the logo marquee loops without a visible jump.
  const loop = [...configuredOutlets, ...configuredOutlets];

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
              <img src={outlet.image} alt="" loading="lazy" decoding="async" />
              <span className="featured-card-name">{outlet.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
