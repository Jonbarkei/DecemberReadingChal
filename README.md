# Imperial Academy December Reading Challenge: Around the World

A static website (plain HTML, CSS and JavaScript) for GitHub Pages, with **Cloud Firestore** as the database.

**Pages**

| Page | What it does |
|---|---|
| `index.html` | Home: countdown to the next drop, how it works, scoring, class standings snapshot |
| `books.html` | Bookshelf: the core drop schedule (locked until each drop) and the 49-book bonus shelf, with free reading links |
| `log.html` | Log a Book: pick your name and grade, pick the book, answer 3 random questions, earn points |
| `mybooks.html` | My Books: see your books, rate them, write notes, change your grade, remove a book |
| `leaderboard.html` | Class leaderboard (grades 7–12, by average points per student) and individual leaderboard, updates live |
| `teacher.html` | Teacher page (passcode): see every quiz answer next to the answer key, remove entries, export CSVs |

**Rules built in**

- Students pick their name from the roster (no passwords) and pick their grade (7–12).
- Core books unlock on their drop date. Bonus books unlock Dec 1. Logging closes Dec 31 at 11:59 pm.
- Quiz: 3 random questions out of 15 (at most one open-ended question when possible). The site grades each answer instantly. Small typos, plurals and number words like "eight" for "8" are accepted.
- You need 2 of 3 correct to pass. If you fail, or leave partway through, you wait **15 minutes** and get different questions next time.
- Speed multiplier for core books, counted from the drop date: **1.5x** for days 1–3, **1.25x** for days 4–6, **1x** after that. Bonus books always score 1x. The multiplier is locked in when the quiz starts.
- Each student earns each book once.

All of these settings are in `js/config.js`.

---

## Try it on your computer first (demo mode)

Until you add a Firebase config, the site runs in **demo mode** and saves everything in your own browser only.

```bash
cd "Dec reading Chall"
python3 -m http.server 8000
```

Open http://localhost:8000. The books are locked until Dec 1. To try the quiz now, add `?unlock=1` to the Log a Book address (http://localhost:8000/log.html?unlock=1). This works only in demo mode.

---

## Go live: Firebase setup (about 10 minutes)

1. Go to https://console.firebase.google.com and click **Create a project**. Google Analytics isn't needed.
2. In the project, open **Build → Firestore Database → Create database**. Pick a location near you and start in **production mode**.
3. Open the **Rules** tab, delete what's there, paste in the contents of [`firestore.rules`](firestore.rules), and click **Publish**.
4. Go to **Project settings** (the gear icon) → **Your apps** → click the web icon `</>`. Name the app (for example "reading-challenge"). You don't need Firebase Hosting.
5. Firebase shows a `firebaseConfig` object. Copy its values into `js/config.js`, replacing the `YOUR_...` placeholders.
6. Change the teacher passcode in `js/config.js`. The default is `readtheworld`. To make a new one, run:
   ```bash
   echo -n 'your-new-passcode' | shasum -a 256
   ```
   Paste the long hash into `teacherPasscodeSha256`.

The Firebase web config is safe to publish. It identifies the project, and the security rules control what anyone can do with the data.

## Publish on GitHub Pages

1. Create a new repository on GitHub (for example `reading-challenge`) and upload every file in this folder, including `.nojekyll`.
2. In the repo, go to **Settings → Pages → Build and deployment**. Set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, then click Save.
3. After a minute the site is live at `https://<your-username>.github.io/reading-challenge/`.

---

## Editing content

- **Students:** `js/data/roster.js`. Teachers, managers and the suspended duplicate account are already left out. If some people on the list are parents or staff who shouldn't compete, delete their names.
- **Books and points:** `js/data/books.js`.
- **Quiz questions:** `js/data/quizzes.js`. Each book is an `@book-id` line followed by one `Question | Answer` per line. Start a question or answer with `Open:` when any specific detail from the book should count.
- **Dates, multiplier, pass score, retry wait:** `js/config.js`.

## Things to know

- **Name-only sign-in is honor-system.** Anyone can pick any name, so one student could log books or remove books for another. The Teacher page shows every quiz answer, so you can spot and remove anything suspicious.
- **The answer key is in the website's files.** GitHub Pages serves every file publicly, so a tech-savvy student could find `js/data/quizzes.js`. The 15-minute wait and random questions make guessing slow, but this can't be fully prevented without a server.
- **Open answers are auto-accepted** when they include a specific detail that clearly comes from the book (a name, place, or event). They're tagged "open" on the Teacher page so you can review them.
- **Class averages** count every student who has picked that grade, including students who haven't logged a book yet.
- **Firestore free tier** (50,000 reads/day) is plenty for about 150 students.
