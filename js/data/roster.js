// Everyone who can log books. Students pick their grade (7–12). Teachers pick a grade to help:
// their points add to that grade's total but they don't count as students in its average.
// Only names are stored here (no emails), because GitHub Pages sites are public.
// To add or remove someone, edit this list. Keep each name unique.

export const STUDENT_NAMES = [
  'Lucas Adams', 'Sophia Adams', 'Hebron Anandraj', 'Edmond Anderson', 'Paulette Arnfield',
  'Mark Arnfield', 'Bettie Arthur', 'Deepika Azariah', 'Lee Baker', 'Abby Bancroft',
  'Luke Bancroft', 'Laurel Barkei', 'Sherry Beezley', 'Taylor Benton', 'Summer Benton',
  'Grace Bergsma', 'Emma Bergsma', 'Destiny Berry', 'Dunay Biddulph', 'James Brandon',
  'Jessica L. Brandon', 'Anita Burks', 'Daniel Burns', 'Collin Chadwick', 'Conner Chadwick',
  'Landen Chadwick', 'Logan Arnold Chadwick', 'Chioma P. Chukwurah', 'Tessa Clayton', 'Chloe Cocomise',
  'Marcus Cocomise', 'Titus Cocomise', 'Yoshua Constantine', 'Samuel Coppola', 'Colt Crocker',
  'Julia Davison', 'Hannah Davison', 'Jakob Ewers', 'Gabriel Ezra Escobar', 'Ava Falk',
  'Fiona Fels', 'Rowan Fels', 'Brandon Floyd', 'Vienna Flurry', 'Abigail Ford',
  'Tristan Ford', 'Hektor Frederick', 'Zadok Frederick', 'Emilia Furmanski', 'Alek William Garber',
  'Brendan Gauvreau', 'Neriah Ghoghara', 'Jessica Danya Goddard', 'Rebekah Goddard', 'Zack Gordon',
  'Victor Granados', 'Abidah Grandinetti', 'Amorette Guillaume', 'Luc Guillaume', 'Sebastien Guillaume',
  'George E. Haddad', 'Isaac Halley', 'Sara Hardin', 'Dane Hardin', 'Beau Hardin',
  'Logan Jacob Harper', 'Catherine Henderson', 'Izabela Henderson', 'Emily Hensley', 'Steven Hercus',
  'Emily Hercus', 'Khayman Hernandez', 'Maggie Hilliker', 'Joel Hilliker', 'Tristan Hogan',
  'Shane Howard', 'Leah Hyde', 'Abrah Jenkins', 'Mark Jenkins', 'Addison Jones',
  'Ian Kaleho', 'Sydney Kaleho', 'Tariro Kankuni', 'Liam Kennedy', 'Milo Kessler',
  'Isabel Kessler', 'Isaac Ladenburg', 'Brielle Ladenburg', 'Ryan Lesser', 'Liam Lesser',
  'Eily López', 'Dorothy Lord', 'Izaak Lorenz', 'Makayla Lowe', 'Riley Lowe',
  'Travis Lugo', 'Jared Paul Lumpay', 'Jazer Lumpay', 'Eva Macdonald', 'Ewan Garth Macdonald',
  'Gabriel Rodrigues de Assis Mainardes', 'Ryan Malone', 'Emery March', 'Jennifer March', 'Khloë March',
  'Ethan Martinez', 'Joseph Martinez', 'Emma McKoy', 'Rachel Michael', 'Andrew Miiller',
  'Hannah Miller', 'Truman Wade Miller', 'Jefferson Miller', 'Zahara Miller', 'Amy Miller',
  'Seriah Miller', 'Liberty Mitrovic', 'Hasia Ruth Moolchan', 'Kariah Morgan', 'Micah Morgan',
  'Lilia Morris', 'Isaiah Morrison', 'Bailee Myers', 'Brent Nagtegaal', 'Maia Napier',
  'Nora Nice', 'Grace O’Rourke', 'Hope Oostendarp', 'Poppy Faith Oostendarp', 'Victoria Palmer',
  'Warren D. Reinsch', 'Michael Emilson Remo', 'Francesca Robinson', 'Reina Elizabeth Rosario', 'Joshua Savage',
  'James Scott', 'Ellie Scott', 'Jaiden Simmons', 'Ava Smart', 'Isaac Smart',
  'Misha Southgate', 'Isaiah Walker Stepter', 'Evelyn Stewart', 'James Stewart', 'Noah Stewart',
  'Analeigh Stowers', 'Steve Austin Szabo', 'Katrina Szabo', 'Hannah Morgan Tibbs', 'Victor Tongco',
  'Quinn Trebels', 'Stella Trebels', 'Charity Trowbridge', 'Brooke Ariel Turner', 'Daniel van Halteren',
  'Alexis Vejil', 'Ezra Vejil', 'Emery Vejil', 'Gavriella Vejil', 'Jennifer Vejil',
  'Heath Vejil', 'David Vejil', 'Zachary David Visconti', 'Charlotte Wainwright', 'Kendall Waldrup',
  'Saraa M. Warminski', 'Deziah Watson', 'Demeah Watson', 'Makena Webb', 'Joshua Westerbaan',
  'Ivory Westerbaan', 'Olivia Westerbaan', 'Isabella Lily Westerbaan', 'Dennis Wilder', 'Brooklyn Williams',
  'Liam Young', 'Katelynn Young', 'Scott Young', 'Emma Young', 'Alison Elizabeth Young',
  'Carlton Zoellner', 'Zachary Zuniga', 'Maxwell Zuniga',
];

export const TEACHER_NAMES = [
  'Monica Antonio', 'Jonathan Barkei', 'Zachary Bush', 'Stephen Coats', 'Christina Dattolo',
  'Jordan Ellis', 'Adiel Granados', 'Caitlin Heerma', 'Daryle Hochstetler', 'Sarah Icasiano',
  'Jeremiah Jacques', 'Krystal Lightfoot', 'Seth Ryan Malone', 'Cole March', 'Kayley Morris',
  'Steven Privratsky', 'Jeremiah Romanos', 'Victor Vejil',
];

export function slugify(name) {
  return name
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const ROSTER = [
  ...STUDENT_NAMES.map((name) => ({ id: slugify(name), name, teacher: false })),
  ...TEACHER_NAMES.map((name) => ({ id: slugify(name), name, teacher: true })),
]
  .sort((a, b) => lastName(a.name).localeCompare(lastName(b.name)) || a.name.localeCompare(b.name));

export const ROSTER_BY_ID = Object.fromEntries(ROSTER.map((s) => [s.id, s]));

function lastName(n) {
  const parts = n.split(' ');
  if (parts.length > 2 && parts[parts.length - 2].toLowerCase() === 'van') return parts.slice(-2).join(' ');
  return parts[parts.length - 1];
}
