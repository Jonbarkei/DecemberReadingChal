// ============================================================
//  1) FIREBASE: paste your web app config here (see README.md).
//     While these still say "YOUR_...", the site runs in DEMO MODE
//     and saves data only in the current browser.
// ============================================================
export const firebaseConfig = {
  apiKey: 'AIzaSyB6PcySV464hzmcu80QaLl4bThvXaeDBjU',
  authDomain: 'decrc-c56f0.firebaseapp.com',
  projectId: 'decrc-c56f0',
  storageBucket: 'decrc-c56f0.firebasestorage.app',
  messagingSenderId: '225126600118',
  appId: '1:225126600118:web:c125bc8758aba876324517',
};

// ============================================================
//  2) CHALLENGE SETTINGS
// ============================================================
export const CHALLENGE = {
  // Everyone must type this code before using the site. Each device remembers it after the first time.
  // Changing it makes everyone enter the new code. Set to '' to turn the code screen off.
  siteCode: '2008',
  school: 'Imperial Academy',
  title: 'December Reading Challenge',
  subtitle: 'Around the World',
  // Logging closes at this moment (local time of the student's device).
  end: '2026-12-31T23:59:59',
  // Bonus-shelf books unlock on this date (core books unlock on their own drop date).
  bonusUnlock: '2026-12-01',
  grades: [7, 8, 9, 10, 11, 12],
  questionsPerQuiz: 3,
  passScore: 2, // correct answers needed to earn the book
  retryMinutes: 15, // wait after a failed (or abandoned) quiz
  // Speed multiplier for core books, counted from the book's drop date.
  speedTiers: [
    { withinDays: 3, mult: 1.5 },
    { withinDays: 6, mult: 1.25 },
  ],
  // Teacher page passcode, stored as a SHA-256 hash. Default passcode: readtheworld
  // Make your own:  echo -n 'your-new-code' | shasum -a 256
  teacherPasscodeSha256: '915da7bb7588f9aa87b820c79425b1091c5a61dafd5bcc66767439247e061730',
  // Set true to unlock every book right now (for trying the site before Dec 1). Set back to false!
  unlockAllForTesting: false,
  // Early access: books unlocked now for specific people only (for testing on the live site).
  // Key = name in lowercase with dashes, value = list of book ids from js/data/books.js.
  // Remove the entry (and the test entry on the Teacher page) when you're done testing.
  earlyAccess: {
    'jonathan-barkei': ['core-01'], // Around the World in Seventy-Two Days
  },
};
