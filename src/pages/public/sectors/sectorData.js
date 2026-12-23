import realEstateImg from '../../../assets/ecosystem/real-estate.jpg';
import fuelEnergyImg from '../../../assets/ecosystem/fuel-energy.jpg';
import farmlandImg from '../../../assets/ecosystem/farmland.jpg';
import commercialImg from '../../../assets/ecosystem/commercial.jpg';
import futureVenturesImg from '../../../assets/ecosystem/future-ventures.jpg';

// `category` must match the project category saved by the admin panel / backend.
// Sectors without a project category show a "coming soon" state.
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
    image: futureVenturesImg,
    plainHero: true,
    tagline: 'Technology-driven solutions for smarter assets and operations.',
    intro: 'Technology supports our broader ecosystem through asset tracking, communication, operational efficiency and digital platforms. Opportunities in this sector will be shared here as they are announced.',
  },
  {
    slug: 'education',
    name: 'Education',
    category: null,
    icon: '🎓',
    image: realEstateImg,
    plainHero: true,
    tagline: 'Education initiatives creating knowledge and opportunity for the future.',
    intro: 'We see education as an important part of long-term growth and opportunity. Projects in this sector will be listed here as they are announced.',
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
