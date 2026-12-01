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
  "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.43.31%20PM.jpeg"
];

export const APP_STATE = {
  recipientName: "Sweety",
  targetAge: 23,
  lockTitle: "A little surprise for Pipi",
  chatName: "My love ❤️",
  chatAvatar: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.43.31%20PM.jpeg",
  chatMessages: [
    "Happpyyyyy birthday love.",
    "Ik not easy pr ek problem hogi to kya ye wala bilkul special banana chahta hu.",
    "Thank you didi itni achi chiz ke liye pta h kal Bhi nhi buna"
  ]
};

export const DEFAULT_SEED_WISHES = [
  {
    id: "seed-aayush",
    sender: "Aayush",
    text: "Happy Birthday! Wishing you endless smiles, laughter, and the best year ahead 🎂✨",
    createdAt: Date.now() - 3600000
  },
  {
    id: "seed-rishi",
    sender: "Rishi",
    text: "Many many happy returns of the day! Stay blessed and keep shining always 🎉❤️",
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
