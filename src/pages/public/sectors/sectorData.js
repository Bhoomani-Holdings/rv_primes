import realEstateImg from '../../../assets/ecosystem/real-estate.jpg';
import fuelEnergyImg from '../../../assets/ecosystem/fuel-energy.jpg';
import farmlandImg from '../../../assets/ecosystem/farmland.jpg';
import commercialImg from '../../../assets/ecosystem/commercial.jpg';
import futureVenturesImg from '../../../assets/ecosystem/future-ventures.jpg';
import technologyImg from '../../../assets/aboutus/d-tech.svg';
import educationImg from '../../../assets/aboutus/d-education.svg';

// `category` must match the project category saved by the admin panel / backend.
// Future Ventures has no project category yet, so it shows a "coming soon" state.
export const sectors = [
  {
    slug: 'real-estate',
    name: 'Real Estate',
    category: 'Real Estate',
    icon: '🏢',
    image: realEstateImg,
    tagline: 'Premium residential and commercial properties across major metros.',
    intro:
      'Our real estate portfolio focuses on well-located residential and mixed-use properties in major metros. Each project is carefully evaluated and structured so investors can participate in tangible, income-generating assets.',
  },
  {
    slug: 'fuel-energy',
    name: 'Fuel & Energy',
    category: 'Energy',
    icon: '⛽',
    image: fuelEnergyImg,
    tagline: 'Strategic investments in renewable and conventional energy.',
    intro:
      'We invest in energy assets that serve growing demand, from fuel and EV charging infrastructure to solar and other renewable projects, giving investors exposure to the evolving energy landscape.',
  },
  {
    slug: 'farmland',
    name: 'Farmland',
    category: 'Farmland',
    icon: '🌾',
    image: farmlandImg,
    tagline: 'Agricultural land with modern farming practices and sustainability.',
    intro:
      'Our farmland projects combine agricultural land with modern, sustainable farming practices, offering long-term, nature-backed assets for patient investors.',
  },
  {
    slug: 'commercial',
    name: 'Commercial',
    category: 'Commercial',
    icon: '🏛️',
    image: commercialImg,
    tagline: 'High-yield commercial spaces in prime business districts.',
    intro:
      'We invest in commercial spaces in prime business districts, including offices and retail, designed to deliver steady rental-led returns over the long term.',
  },
  {
    slug: 'technology',
    name: 'Technology',
    category: null,
    icon: '💻',
    image: technologyImg,
    tagline: 'Digital platforms and tools supporting efficient, connected operations.',
    intro:
      'Technology is part of our broader ecosystem. We explore practical digital tools for asset tracking, communication, operational efficiency and investor information.',
  },
  {
    slug: 'education',
    name: 'Education',
    category: null,
    icon: '🎓',
    image: educationImg,
    tagline: 'Exploring educational infrastructure and institutional opportunities.',
    intro:
      'We are exploring opportunities connected with educational infrastructure and institutional assets as part of our future-sector expansion.',
  },
  {
    slug: 'future-ventures',
    name: 'Future Ventures',
    category: null,
    icon: '🚀',
    image: futureVenturesImg,
    // Simple solid banner (no background image) on this page
    plainHero: true,
    tagline: "Exploring new-age businesses and emerging opportunities that will define tomorrow's economy.",
    intro:
      "Future Ventures is where we explore new-age businesses and emerging opportunities that will define tomorrow's economy. Projects in this sector will be listed here as they are announced.",
  },
];

export const getSectorBySlug = (slug) => sectors.find((sector) => sector.slug === slug);
