/* =========================================================
   EDIT THIS FILE TO MAKE THE ALBUM YOURS
   Save it, then refresh index.html in your browser.
   ========================================================= */

window.ALBUM = {

  // Who is it for?
  birthdayPerson: "Sanjana",
  partner: "Aman",
  birthdayDate: "December 7",
  age: "",                            // e.g. "21" (leave "" to hide badge)

  // First screen (the bow and heart)
  introHint: "Tap to shoot the arrow ♥",
  firstPageTitle: "Happy Birthday Babe!",
  firstPageNote: "21 pages of us, made by hand, just for you. Open it slowly.",

  // Big heading on the cover
  coverLine: "Happy Birthday Babe!",
  coverSub: "A little book of us, made with all my love, for you.",

  // Default theme: "rose", "midnight" or "garden"
  theme: "rose",

  // Background song (built-in romantic felt-piano & music-box track works right away)
  // To use your own .mp3 instead, drop it in music/ and change the line below.
  music: "music/our-song.wav",
  songTitle: "Our Song · For Sanju",

  // Subtle interactive sound effects (bow twang, page flip, jar chimes, scratch reveal)
  soundEffects: true,

  /* ---------------------------------------------------------
     ALL 21 SCRAPBOOK PAGES IN SEQUENCE
     --------------------------------------------------------- */
  samplePhotos: false,

  photos: [
    { file: "photos/01.jpg", caption: "Happiest Birthday, Sanju ♥" },
    { file: "photos/02.jpg", caption: "Little moments worth their weight in gold" },
    { file: "photos/03.jpg", caption: "Every shade of you outshines the lights" },
    { file: "photos/04.jpg", caption: "Sunsets, smiles, and our favourite walks" },
    { file: "photos/05.jpg", caption: "Even the ocean doesn't compare to you" },
    { file: "photos/06.jpg", caption: "Film reels of my favourite person" },
    { file: "photos/07.jpg", caption: "From warm dinners to beach sunsets" },
    { file: "photos/08.jpg", caption: "My favourite peace in the whole world" },
    { file: "photos/09.jpg", caption: "Blessed to walk through life beside you" },
    { file: "photos/10.jpg", caption: "My favourite view, my calm, my horizon" },
    { file: "photos/11.jpg", caption: "Closer to you is my favourite place" },
    { file: "photos/12.jpg", caption: "A hundred little frames of us" },
    { file: "photos/13.jpg", caption: "A masterpiece, a dazzling star" },
    { file: "photos/14.jpg", caption: "Silly selfies & skies full of colour" },
    { file: "photos/15.jpg", caption: "Mirror moments & evening glow" },
    { file: "photos/16.jpg", caption: "Mai andheri raat hu, tum meri chand banogi kya?" },
    { file: "photos/17.jpg", caption: "Ek chota sa sapna hai mera, saath dogi kya?" },
    { file: "photos/18.jpg", caption: "Prayers, blessings & holding hands" },
    { file: "photos/19.jpg", caption: "Tum lafzo me humari zikar krke dekho" },
    { file: "photos/20.jpg", caption: "Here's to you — shining bright and strong" },
    { file: "photos/21.jpg", caption: "Happy Birthday Babe — our picture book of memories ♥" }
  ],

  // Our story timeline (uses photo numbers 1 to 21)
  story: [
    { when: "Page 01", title: "Holding your hand", text: "Every path feels brighter the moment your hand is in mine.", photo: 1 },
    { when: "Page 05", title: "Late-night talks", text: "Midnight texts, sleepy goodnights, and never wanting the day to end.", photo: 5 },
    { when: "Page 12", title: "All our little adventures", text: "From mangrove boardwalks to coastal sunsets, every frame is gold.", photo: 12 },
    { when: "Page 17", title: "A quiet dream together", text: "Ek chota sa sapna hai mera — walking through every season with you.", photo: 17 },
    { when: "Today", title: "Happy Birthday Babe!", text: "21 pages of us so far, and a whole lifetime waiting ahead of us.", photo: 21 }
  ],

  // Scratch-off gold-foil birthday vouchers
  vouchers: [
    {
      icon: "🌅",
      title: "Sunset Date & Dessert On Me",
      desc: "Good for one dreamy evening out — your favourite food, a long walk, and the best dessert in town. Zero excuses, 100% spoiled.",
      foot: "Redeemable anytime · with love, Aman ♥"
    },
    {
      icon: "🌊",
      title: "Our Next Coastal Getaway",
      desc: "One beach trip planned just for the two of us — golden sunsets, endless photos, and holding hands by the waves.",
      foot: "No expiry date · valid forever · Aman ♥"
    },
    {
      icon: "🎁",
      title: "One Free Wish — No Questions Asked",
      desc: "Whatever you want on your birthday (or any random Tuesday) — say the word and it's yours, babe.",
      foot: "Signed & sealed by Aman ♥"
    }
  ],

  // Notes inside the jar (tap the jar to pull one out)
  reasons: [
    "The way your smile lights up every single photo",
    "You turn the simplest moments into gold",
    "Our late-night goodnight texts I never want to end",
    "How peaceful you look hugging your pink teddy",
    "You make ordinary days feel like holidays",
    "Holding your hand on every walk and every trip",
    "You remember the small things",
    "You believe in me on the days I don't",
    "Every sunset looks better next to you",
    "Everything about you, Sanju — honestly"
  ],

  // The letter at the end (hidden behind the A♥S wax seal!)
  letter: [
    "My dearest Babe,",
    "Happy Birthday, Sanju — to the person who turned my everyday into something I look forward to with my whole heart.",
    "Putting these 21 pages together reminded me of how lucky I am. Every sunset walk, every silly selfie, every late-night talk, and every quiet moment with you is worth its weight in gold.",
    "The ocean is deeply moving, no matter which coast I'm on — but nothing in this world compares to you.",
    "Here's to another year of adventures, inside jokes, endless photos, and holding your hand through it all.",
    "Forever yours,"
  ],
  letterSignature: "Yours always, Aman ♥"
};
