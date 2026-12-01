import { initAudioPlayer } from "./modules/audioPlayer.js";
import { initCustomizeDrawer, renderCustomizePhotoStrip } from "./modules/customizeDrawer.js";
import { initGuestbook } from "./modules/guestbook.js";
import { initIphoneSurprise } from "./modules/iphoneSurprise.js";
import { buildPolaroidBoard, initPolaroidBoard } from "./modules/polaroidBoard.js";
import { buildRibbonCarousel, initRibbonCarousel } from "./modules/ribbonCarousel.js";
import { initScrapbook } from "./modules/scrapbook.js";
import { buildSpaceUniverse, initSpaceUniverse, initStarfield } from "./modules/spaceUniverse.js";
import { initTheaterCountdown, startTheaterIntro } from "./modules/theaterCountdown.js";

function bootstrap() {
  initAudioPlayer();
  initTheaterCountdown();
  initRibbonCarousel();
  initPolaroidBoard();
  initScrapbook({
    onPhotoSwap: () => {
      renderCustomizePhotoStrip();
      buildRibbonCarousel();
      buildPolaroidBoard();
      buildSpaceUniverse();
    }
  });
  initSpaceUniverse();
  initIphoneSurprise();
  initCustomizeDrawer();
  initGuestbook();

  let resizeDebounce;
  window.addEventListener("resize", () => {
    clearTimeout(resizeDebounce);
    resizeDebounce = setTimeout(() => {
      buildRibbonCarousel();
      buildPolaroidBoard();
      initStarfield();
      buildSpaceUniverse();
    }, 220);
  });

  startTheaterIntro();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
