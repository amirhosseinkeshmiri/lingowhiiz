import examBackground from "../../../images/Exambackground.png";
import footBanner from "../../../images/FootBanner.png";
import heroDesktopOne from "../../../images/Hero1.png";
import heroDesktopTwo from "../../../images/Hero2.png";
import heroMobileOne from "../../../images/mobilehero1.png";
import heroMobileTwo from "../../../images/mobilehero2.png";
import boyReading from "../../../images/Section3_Boyreading.png";
import girlReading from "../../../images/Section3_Girlread.png";

export const homepageAssets = {
  heroSlides: [
    { desktop: heroDesktopOne, mobile: heroMobileOne },
    { desktop: heroDesktopTwo, mobile: heroMobileTwo },
  ],
  girlReading,
  boyReading,
  examBackground,
  footBanner,
} as const;
