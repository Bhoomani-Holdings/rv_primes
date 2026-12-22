import realEstateImg from "../assets/ecosystem/real-estate.jpg";
import fuelEnergyImg from "../assets/ecosystem/fuel-energy.jpg";
import farmlandImg from "../assets/ecosystem/farmland.jpg";
import commercialImg from "../assets/ecosystem/commercial.jpg";
import futureVenturesImg from "../assets/ecosystem/future-ventures.jpg";
import futureVenturesVideo from "../assets/ecosystem/future-ventures-horizontal.mp4";
import heroBgImg from "../assets/hero-bg.jpg";
import economicTimesImg from "../assets/featured/economic-times.svg";
import moneycontrolImg from "../assets/featured/moneycontrol.svg";
import livemintImg from "../assets/featured/livemint.svg";
import businessTodayImg from "../assets/featured/business-today.svg";
import entrepreneurImg from "../assets/featured/entrepreneur.svg";

export const HOME_MEDIA_SLOTS = [
  { key: "heroBackground", title: "Hero background", type: "image", defaultAsset: heroBgImg },
  { key: "ecosystemRealEstate", title: "Real Estate image", type: "image", defaultAsset: realEstateImg },
  { key: "ecosystemFuelEnergy", title: "Fuel & Energy image", type: "image", defaultAsset: fuelEnergyImg },
  { key: "ecosystemFarmland", title: "Farmland image", type: "image", defaultAsset: farmlandImg },
  { key: "ecosystemCommercial", title: "Commercial image", type: "image", defaultAsset: commercialImg },
  { key: "ecosystemFutureVentures", title: "Future Ventures image", type: "image", defaultAsset: futureVenturesImg },
  { key: "ecosystemRealEstateVideo", title: "Real Estate hover video", type: "video", defaultAsset: futureVenturesVideo },
  { key: "ecosystemFuelEnergyVideo", title: "Fuel & Energy hover video", type: "video", defaultAsset: futureVenturesVideo },
  { key: "ecosystemFarmlandVideo", title: "Farmland hover video", type: "video", defaultAsset: futureVenturesVideo },
  { key: "ecosystemCommercialVideo", title: "Commercial hover video", type: "video", defaultAsset: futureVenturesVideo },
  { key: "ecosystemTechnologyVideo", title: "Technology hover video", type: "video", defaultAsset: futureVenturesVideo },
  { key: "ecosystemEducationVideo", title: "Education hover video", type: "video", defaultAsset: futureVenturesVideo },
  { key: "ecosystemFutureVenturesVideo", title: "Future Ventures hover video", type: "video", defaultAsset: futureVenturesVideo },
  { key: "storyVideo", title: "Building Tomorrow video", type: "video", defaultAsset: "" },
  { key: "pressEconomicTimes", title: "Economic Times logo", type: "image", defaultAsset: economicTimesImg },
  { key: "pressMoneycontrol", title: "Moneycontrol logo", type: "image", defaultAsset: moneycontrolImg },
  { key: "pressLiveMint", title: "LiveMint logo", type: "image", defaultAsset: livemintImg },
  { key: "pressBusinessToday", title: "Business Today logo", type: "image", defaultAsset: businessTodayImg },
  { key: "pressEntrepreneur", title: "Entrepreneur logo", type: "image", defaultAsset: entrepreneurImg },
];
