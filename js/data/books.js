// Book lists for the December Reading Challenge.
// Core books unlock on their drop date. Bonus books unlock on CHALLENGE.bonusUnlock (see config.js).
// Points: 1 per 5,000 words (core) or 1 per 18 pages (bonus), plus difficulty bonus (Easy +0, Medium +4, Hard +8).

export const CORE_BOOKS = [
  { id: 'core-01', title: 'Around the World in Seventy-Two Days', author: 'Nellie Bly', region: 'The globe', words: '50k', level: 'Easy', points: 10, gutenberg: 20975, drop: '2026-12-01' },
  { id: 'core-02', title: 'A Vagabond Journey Around the World', author: 'Harry Franck', region: 'The globe', words: '210k', level: 'Medium', points: 46, gutenberg: 56732, drop: '2026-12-01' },
  { id: 'core-03', title: 'The Cruise of the Snark', author: 'Jack London', region: 'Pacific', words: '80k', level: 'Easy', points: 16, gutenberg: 2512, drop: '2026-12-04' },
  { id: 'core-04', title: 'Sailing Alone Around the World', author: 'Joshua Slocum', region: 'The globe', words: '70k', level: 'Medium', points: 18, gutenberg: 6317, drop: '2026-12-07' },
  { id: 'core-05', title: 'Following the Equator', author: 'Mark Twain', region: 'The globe', words: '190k', level: 'Medium', points: 42, gutenberg: 2895, drop: '2026-12-07' },
  { id: 'core-06', title: 'In the South Seas', author: 'R.L. Stevenson', region: 'Pacific islands', words: '90k', level: 'Medium', points: 22, gutenberg: 464, drop: '2026-12-10' },
  { id: 'core-07', title: 'Unbeaten Tracks in Japan', author: 'Isabella Bird', region: 'Japan', words: '125k', level: 'Hard', points: 33, gutenberg: 2184, drop: '2026-12-10' },
  { id: 'core-08', title: 'Through the Brazilian Wilderness', author: 'Theodore Roosevelt', region: 'Brazil', words: '115k', level: 'Medium', points: 27, gutenberg: 11746, drop: '2026-12-13' },
  { id: 'core-09', title: 'The Innocents Abroad', author: 'Mark Twain', region: 'Europe, Holy Land', words: '200k', level: 'Medium', points: 44, gutenberg: 3176, drop: '2026-12-13' },
  { id: 'core-10', title: 'South', author: 'Ernest Shackleton', region: 'Antarctica', words: '140k', level: 'Medium', points: 32, gutenberg: 5199, drop: '2026-12-16' },
  { id: 'core-11', title: 'The South Pole', author: 'Roald Amundsen', region: 'Antarctica', words: '210k', level: 'Medium', points: 46, gutenberg: 4229, drop: '2026-12-16', note: 'Includes the killing of sled dogs. Both volumes are in one ebook.' },
  { id: 'core-12', title: 'Two Years Before the Mast', author: 'R.H. Dana', region: 'Cape Horn, California', words: '150k', level: 'Medium', points: 34, gutenberg: 2055, drop: '2026-12-19' },
  { id: 'core-13', title: 'The Worst Journey in the World', author: 'Apsley Cherry-Garrard', region: 'Antarctica', words: '230k', level: 'Hard', points: 54, gutenberg: 14363, drop: '2026-12-19', note: 'Includes deaths and the killing of sled dogs. Best for grades 9–12. Both volumes are in one ebook.' },
  { id: 'core-14', title: 'An Inland Voyage', author: 'R.L. Stevenson', region: 'France, Belgium', words: '35k', level: 'Easy', points: 7, gutenberg: 534, drop: '2026-12-22' },
  { id: 'core-15', title: 'The Home of the Blizzard', author: 'Douglas Mawson', region: 'Antarctica', words: '220k', level: 'Hard', points: 52, gutenberg: 6137, drop: '2026-12-22', note: 'Includes deaths and the killing of sled dogs.' },
  { id: 'core-16', title: 'Travels with a Donkey in the Cévennes', author: 'R.L. Stevenson', region: 'France', words: '36k', level: 'Medium', points: 11, gutenberg: 535, drop: '2026-12-25' },
].map((b) => ({ ...b, shelf: 'core' }));

// copy: 'Gutenberg' = free online, 'Library' = needs a library or personal copy, 'Check Gutenberg' = may be free.
const BONUS_ROWS = [
  ['As a Man Thinketh', 'James Allen', 68, 'Easy', 4, 'Gutenberg'],
  ["Adolfo Kaminsky: A Forger's Life", 'Sarah Kaminsky', 256, 'Easy', 14, 'Library'],
  ['The Creative Habit', 'Twyla Tharp', 256, 'Easy', 14, 'Library'],
  ['The Endless Steppe', 'Esther Hautzig', 256, 'Easy', 14, 'Library'],
  ['Fahrenheit 451', 'Ray Bradbury', 249, 'Easy', 14, 'Library'],
  ['Start With Why', 'Simon Sinek', 255, 'Easy', 14, 'Library'],
  ['Manvotionals', 'Brett and Kate McKay', 272, 'Easy', 15, 'Library'],
  ["George Washington's Secret Six", 'Brian Kilmeade and Don Yaeger', 272, 'Easy', 15, 'Library'],
  ['Washington', 'Paul Johnson', 192, 'Medium', 15, 'Library'],
  ['Churchill on Leadership', 'Stephen Hayward', 224, 'Medium', 16, 'Library'],
  ['How to Win Friends and Influence People', 'Dale Carnegie', 291, 'Easy', 16, 'Library'],
  ['Sam Houston and the Alamo Avengers', 'Brian Kilmeade', 288, 'Easy', 16, 'Library'],
  ['Born to Run', 'Christopher McDougall', 304, 'Easy', 17, 'Library'],
  ['Thoughts and Adventures', 'Winston Churchill', 235, 'Medium', 17, 'Library'],
  ['Where the Red Fern Grows', 'Wilson Rawls', 304, 'Easy', 17, 'Library'],
  ['Creativity, Inc.', 'Ed Catmull', 320, 'Easy', 18, 'Library'],
  ['Moonwalking With Einstein', 'Joshua Foer', 320, 'Easy', 18, 'Library'],
  ['20,000 Leagues Under the Sea', 'Jules Verne', 256, 'Medium', 18, 'Gutenberg'],
  ["Endurance: Shackleton's Incredible Voyage", 'Alfred Lansing', 357, 'Easy', 20, 'Library'],
  ['The Shallows', 'Nicholas Carr', 280, 'Medium', 20, 'Library'],
  ['Deep Work', 'Cal Newport', 304, 'Medium', 21, 'Library'],
  ['Extreme Ownership', 'Jocko Willink and Leif Babin', 384, 'Easy', 21, 'Library'],
  ['The Boys in the Boat', 'Daniel James Brown', 404, 'Easy', 22, 'Library'],
  ['The Magic of Math', 'Arthur Benjamin', 336, 'Medium', 23, 'Library'],
  ['The Killer Angels', 'Michael Shaara', 368, 'Medium', 24, 'Library'],
  ['1776', 'David McCullough', 370, 'Medium', 25, 'Library'],
  ['Mornings on Horseback', 'David McCullough', 370, 'Medium', 25, 'Library'],
  ['Hero of the Empire', 'Candice Millard', 400, 'Medium', 26, 'Library'],
  ['Lincoln and His Generals', 'T. Harry Williams', 400, 'Medium', 26, 'Library'],
  ['My Early Life', 'Winston Churchill', 400, 'Medium', 26, 'Check Gutenberg'],
  ['Things That Matter', 'Charles Krauthammer', 400, 'Medium', 26, 'Library', 'Parents: Chapter 3 contains inappropriate language.'],
  ['Washington: The Indispensable Man', 'James Thomas Flexner', 402, 'Medium', 26, 'Library'],
  ['Alexander the Great', 'Philip Freeman', 424, 'Medium', 28, 'Library'],
  ['How to Read a Book', 'Mortimer Adler', 426, 'Hard', 32, 'Library'],
  ['Pride and Prejudice', 'Jane Austen', 448, 'Hard', 33, 'Gutenberg'],
  ['Friends Divided: John Adams and Thomas Jefferson', 'Gordon Wood', 528, 'Medium', 33, 'Library'],
  ['The Tempting of America', 'Robert Bork', 448, 'Hard', 33, 'Library'],
  ['Great Expectations', 'Charles Dickens', 472, 'Hard', 34, 'Gutenberg'],
  ['My Darling Clementine', 'Jack Fishman', 597, 'Medium', 37, 'Library'],
  ['My Dearest Friend: Letters of Abigail and John Adams', 'Abigail and John Adams', 528, 'Hard', 37, 'Library'],
  ['Steve Jobs', 'Walter Isaacson', 656, 'Medium', 40, 'Library'],
  ['Einstein', 'Walter Isaacson', 675, 'Medium', 42, 'Library'],
  ['The Mysterious William Shakespeare', 'Charlton Ogburn', 768, 'Hard', 51, 'Library'],
  ['The Last Lion: Alone', 'William Manchester', 800, 'Hard', 52, 'Library'],
  ['American Caesar', 'William Manchester', 816, 'Hard', 53, 'Library'],
  ['Team of Rivals', 'Doris Kearns Goodwin', 944, 'Hard', 60, 'Library'],
  ['Napoleon: A Life', 'Andrew Roberts', 976, 'Hard', 62, 'Library'],
  ['The Last Lion: Visions of Glory', 'William Manchester', 973, 'Hard', 62, 'Library'],
  ['Grant', 'Ron Chernow', 1104, 'Hard', 69, 'Library'],
];

export const BONUS_BOOKS = BONUS_ROWS.map(([title, author, pages, level, points, copy, note], i) => ({
  id: 'bonus-' + String(i + 1).padStart(2, '0'),
  title, author, pages, level, points, copy, note,
  shelf: 'bonus',
}));

export const ALL_BOOKS = [...CORE_BOOKS, ...BONUS_BOOKS];
export const BOOK_BY_ID = Object.fromEntries(ALL_BOOKS.map((b) => [b.id, b]));

export function readLink(book) {
  if (book.gutenberg) return `https://www.gutenberg.org/ebooks/${book.gutenberg}`;
  if (book.copy && book.copy.includes('Gutenberg')) {
    return `https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(book.title)}`;
  }
  return null;
}
