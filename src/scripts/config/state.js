export const PHOTO_GALLERY = [
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.54%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.55%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.55%20PM%20(1).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.56%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.57%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.57%20PM%20(1).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.58%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.58%20PM%20(1).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.58%20PM%20(2).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.58%20PM%20(3).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.43.31%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.10%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.11%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.14%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.14%20AM%20(1).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.15%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.15%20AM%20(1).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.16%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.17%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.18%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%202.13.11%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%202.14.53%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%202.15.13%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%202.15.34%20AM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.08%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.19%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.20%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.23%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.24%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.24%20PM%20(1).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.25%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.25%20PM%20(1).jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.26%20PM.jpeg",
  "./assets/images/WhatsApp%20Image%202026-12-08%20at%206.46.29%20PM.jpeg"
];

export const APP_STATE = {
  recipientName: "Bestie",
  targetAge: 23,
  lockTitle: "A little birthday surprise for my Bestie 🎉",
  chatName: "Bestie Forever 🙌",
  chatAvatar: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.43.31%20PM.jpeg",
  chatMessages: [
    "Happy Birthday Bestie!! 🎉🔥",
    "Thanks for being my ultimate partner in crime, surviving all our chaotic plans, and making every hangout iconic.",
    "Now go make the biggest wish—this year is officially yours! 🙌🥳"
  ]
};

export const DEFAULT_SEED_WISHES = [
  {
    id: "seed-aayush",
    sender: "Aayush",
    text: "Happy Birthday legend!! Wishing you non-stop laughs, zero stress, and an epic year ahead 🎂🔥",
    createdAt: Date.now() - 3600000
  },
  {
    id: "seed-rishi",
    sender: "Rishi",
    text: "Many happy returns of the day! Keep bringing the best energy everywhere you go 🎉🙌",
    createdAt: Date.now() - 1800000
  }
];

let visitorWishes = [...DEFAULT_SEED_WISHES];

export function getVisitorWishes() {
  return visitorWishes;
}

export function setVisitorWishes(nextWishes) {
  visitorWishes = nextWishes;
}

export function addLocalVisitorWish(wish) {
  visitorWishes = [...visitorWishes, wish];
}
