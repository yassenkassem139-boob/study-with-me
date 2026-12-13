import { createProgress, isSuccessfulRound, makeQuestion, type Language, type Progress, type Question, type Topic } from "./game.js";

interface Player {
  username: string;
  progress: Progress;
}

const topics: { id: Topic; emoji: string }[] = [
  { id: "math", emoji: "🔢" },
  { id: "science", emoji: "🔬" },
  { id: "words", emoji: "📚" },
  { id: "patterns", emoji: "🧩" },
];
const worldIcons: Record<Topic, string[]> = {
  math: ["🚀", "🪐"],
  science: ["🧪", "🦖"],
  words: ["📖", "🦊"],
  patterns: ["🎨", "🧸"],
};
const translations: Record<string, Record<Language, string>> = {
  welcome: { en: "A little learning adventure, just for you!", ar: "مغامرة تعليمية صغيرة من أجلك!" },
  playerName: { en: "Player name", ar: "اسم اللاعب" },
  password: { en: "Password", ar: "كلمة المرور" },
  createPassword: { en: "Create a password (at least 8 characters)", ar: "أنشئ كلمة مرور (٨ أحرف على الأقل)" },
  login: { en: "Log in", ar: "تسجيل الدخول" },
  createAccount: { en: "Create account", ar: "إنشاء حساب" },
  dashboard: { en: "Study With Me", ar: "ادرس معي" },
  welcomePlayer: { en: "Ready for an adventure, {name}?", ar: "هل أنت مستعد للمغامرة يا {name}؟" },
  chooseGame: { en: "Pick a world. Play a round. Earn your stars!", ar: "اختر عالماً، العب جولة، واجمع نجومك!" },
  stars: { en: "⭐ {count} stars", ar: "⭐ {count} نجمة" },
  xp: { en: "✨ {count} XP", ar: "✨ {count} نقطة" },
  streak: { en: "🔥 {count} streak", ar: "🔥 سلسلة {count}" },
  math: { en: "Math", ar: "الرياضيات" },
  mathDescription: { en: "Blast off for number quests!", ar: "انطلق في مهام الأرقام!" },
  science: { en: "Science", ar: "العلوم" },
  scienceDescription: { en: "Discover wild science facts!", ar: "اكتشف أسرار العلوم!" },
  words: { en: "Words", ar: "الكلمات" },
  wordsDescription: { en: "Go on a word treasure hunt!", ar: "انطلق في رحلة كنز الكلمات!" },
  patterns: { en: "Patterns", ar: "الأنماط" },
  patternsDescription: { en: "Crack the colorful code!", ar: "اكشف الشيفرة الملونة!" },
  level: { en: "Level {level} of 10", ar: "المستوى {level} من ١٠" },
  play: { en: "▶ Enter world", ar: "▶ ادخل العالم" },
  chooseAnother: { en: "← Back to worlds", ar: "← عودة إلى العوالم" },
  question: { en: "CHALLENGE {current} / {total}", ar: "التحدي {current} / {total}" },
  great: { en: "SUPER STAR! +10 XP ✨", ar: "نجم رائع! +١٠ نقاط ✨" },
  tryAgain: { en: "Nice try, explorer! {hint}", ar: "محاولة رائعة يا بطل! {hint}" },
  next: { en: "Next challenge →", ar: "التحدي التالي →" },
  score: { en: "See my score", ar: "اعرض نتيجتي" },
  amazing: { en: "LEVEL UP! AMAZING!", ar: "ارتقيت للمستوى التالي! رائع!" },
  keepGoing: { en: "SO CLOSE, HERO!", ar: "كدت تصل يا بطل!" },
  result: { en: "You got {correct} out of {total} right.", ar: "أجبت عن {correct} من أصل {total} إجابات بشكل صحيح." },
  chooseGameButton: { en: "Choose another game", ar: "اختر لعبة أخرى" },
  logout: { en: "Log out", ar: "تسجيل الخروج" },
  roundComplete: { en: "Round complete", ar: "انتهت الجولة" },
  adventurePass: { en: "✦ YOUR ADVENTURE ✦", ar: "✦ مغامرتك ✦" },
  bestStreak: { en: "BEST STREAK", ar: "أفضل سلسلة" },
  totalStars: { en: "STARS", ar: "النجوم" },
  totalXp: { en: "TOTAL XP", ar: "مجموع النقاط" },
  world: { en: "WORLD {number}", ar: "العالم {number}" },
  yourLoot: { en: "YOUR LOOT", ar: "غنائمك" },
  starsWon: { en: "★ {count} stars collected!", ar: "★ جمعت {count} نجوم!" },
  tryWorldAgain: { en: "Replay this world", ar: "أعد اللعب في هذا العالم" },
  passWorlds: { en: "Choose a new world", ar: "اختر عالماً جديداً" },
  playerRank: { en: "STAR EXPLORER", ar: "مستكشف النجوم" },
};

let language: Language = localStorage.getItem("study-language") === "ar" ? "ar" : "en";
let currentView: "auth" | "home" | "game" | "result" = "auth";

function tr(key: string, values: Record<string, string | number> = {}): string {
  let value = translations[key]?.[language] ?? key;
  for (const [name, replacement] of Object.entries(values)) {
    value = value.replace(`{${name}}`, String(replacement));
  }
  return value;
}

function applyLanguage(): void {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  localStorage.setItem("study-language", language);
}

function toggleLanguage(): void {
  language = language === "en" ? "ar" : "en";
  applyLanguage();
  if (!player) renderAuth();
  else if (currentView === "game") renderQuestion();
  else if (currentView === "result") renderRoundResult();
  else renderHome();
}

function getAppRoot(): HTMLElement {
  const root = document.querySelector<HTMLElement>("#app");
  if (!root) throw new Error("The app container is missing.");
  return root;
}

const app = getAppRoot();

let player: Player | null = null;
let activeTopic: Topic = "math";
let questions: Question[] = [];
let questionIndex = 0;
let correctAnswers = 0;
let selectedAnswer: string | null = null;
let roundFinished = false;
let saveQueue = Promise.resolve();

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text: string, className: string, action: () => void): HTMLButtonElement {
  const result = element("button", className, text);
  result.type = "button";
  result.addEventListener("click", action);
  return result;
}

interface StaticAccount {
  passwordHash: string;
  progress: Progress;
}

const staticAccountsKey = "study-static-accounts";
const staticSessionKey = "study-static-session";

function readStaticAccounts(): Record<string, StaticAccount> {
  try {
    return JSON.parse(localStorage.getItem(staticAccountsKey) ?? "{}") as Record<string, StaticAccount>;
  } catch {
    return {};
  }
}

function saveStaticAccounts(accounts: Record<string, StaticAccount>): void {
  localStorage.setItem(staticAccountsKey, JSON.stringify(accounts));
}

async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function staticRequest<T>(path: string, data?: unknown): Promise<T> {
  const body = data as { username?: unknown; password?: unknown; progress?: Progress } | undefined;

  if (path === "/api/logout") {
    localStorage.removeItem(staticSessionKey);
    return { ok: true } as T;
  }

  if (path === "/api/me") {
    const username = localStorage.getItem(staticSessionKey);
    const account = username ? readStaticAccounts()[username] : undefined;
    if (!username || !account) throw new Error("Please log in to continue.");
    return { player: { username, progress: account.progress } } as T;
  }

  if (path === "/api/progress") {
    const username = localStorage.getItem(staticSessionKey);
    const accounts = readStaticAccounts();
    if (!username || !accounts[username]) throw new Error("Please log in to continue.");
    if (!body?.progress) throw new Error("Progress data is invalid.");
    accounts[username].progress = body.progress;
    saveStaticAccounts(accounts);
    return { player: { username, progress: body.progress } } as T;
  }

  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(username)) {
    throw new Error("Player name must be 3–20 letters, numbers, dots, dashes, or underscores.");
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error("Password must be between 8 and 128 characters.");
  }

  const accounts = readStaticAccounts();
  const existing = accounts[username];
  const passwordHash = await hashPassword(password);

  if (path === "/api/signup") {
    if (existing) throw new Error("That player name is already taken.");
    accounts[username] = { passwordHash, progress: createProgress() };
    saveStaticAccounts(accounts);
  } else if (path === "/api/login") {
    if (!existing || existing.passwordHash !== passwordHash) {
      throw new Error("Player name or password is incorrect.");
    }
  } else {
    throw new Error("Not found.");
  }

  localStorage.setItem(staticSessionKey, username);
  const account = accounts[username];
  return { player: { username, progress: account.progress } } as T;
}

async function request<T>(path: string, data?: unknown): Promise<T> {
  if (path.startsWith("/api/")) {
    return staticRequest<T>(path, data);
  }
  const response = await fetch(path, {
    method: data === undefined ? "GET" : "POST",
    headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
    credentials: "same-origin",
  });
  const payload = await response.json() as { error?: string } & T;
  if (!response.ok) throw new Error(payload.error || "Something went wrong. Please try again.");
  return payload;
}

function renderAuth(): void {
  currentView = "auth";
  applyLanguage();
  app.replaceChildren();
  const card = element("section", "card auth-card");
  card.setAttribute("aria-labelledby", "welcome-title");
  const title = element("h1", "logo", tr("dashboard"));
  title.id = "welcome-title";
  const languageToggle = button(language === "en" ? "العربية" : "English", "button button-secondary language-toggle", toggleLanguage);
  card.append(languageToggle, title, element("p", "muted", tr("welcome")));

  const tabs = element("div", "auth-tabs");
  const loginTab = button(tr("login"), "button button-secondary selected", () => showForm("login"));
  const signupTab = button(tr("createAccount"), "button button-secondary", () => showForm("signup"));
  tabs.append(loginTab, signupTab);

  const form = element("form", "auth-form");
  form.innerHTML = `
    <label for="username">${tr("playerName")}</label>
    <input id="username" name="username" autocomplete="username" minlength="3" maxlength="20" required>
    <label for="password">${tr("password")}</label>
    <input id="password" name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required>
    <p class="form-error" role="alert"></p>
    <button class="button button-primary" type="submit">${tr("login")}</button>
  `;
  const error = form.querySelector<HTMLElement>(".form-error");
  const submit = form.querySelector<HTMLButtonElement>("button[type=submit]");
  let mode: "login" | "signup" = "login";

  function showForm(nextMode: "login" | "signup"): void {
    mode = nextMode;
    loginTab.classList.toggle("selected", mode === "login");
    signupTab.classList.toggle("selected", mode === "signup");
    const signup = mode === "signup";
    form.querySelector<HTMLLabelElement>('label[for="password"]')!.textContent =
      signup ? tr("createPassword") : tr("password");
    form.querySelector<HTMLInputElement>("#password")!.autocomplete =
      signup ? "new-password" : "current-password";
    submit!.textContent = signup ? tr("createAccount") : tr("login");
    if (error) error.textContent = "";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (error && submit) {
      error.textContent = "";
      submit.disabled = true;
      try {
        const values = new FormData(form);
        const result = await request<{ player: Player }>(`/api/${mode}`, {
          username: values.get("username"),
          password: values.get("password"),
        });
        player = result.player;
        renderHome();
      } catch (reason) {
        error.textContent = reason instanceof Error ? reason.message : "Unable to sign in.";
      } finally {
        submit.disabled = false;
      }
    }
  });
  card.append(tabs, form);
  app.append(card);
}

function renderHeader(title: string): HTMLElement {
  const header = element("header", "topbar");
  const heading = element("h1", "logo", title);
  const name = element("span", "player-name", player?.username ?? "");
  const languageToggle = button(language === "en" ? "العربية" : "English", "button button-secondary", toggleLanguage);
  const logout = button(tr("logout"), "button button-secondary", async () => {
    try {
      await request("/api/logout", {});
      player = null;
      renderAuth();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Could not log out.");
    }
  });
  header.append(heading, name);
  if (currentView !== "game") header.append(languageToggle);
  header.append(logout);
  return header;
}

function renderHome(): void {
  if (!player) return renderAuth();
  const currentPlayer = player;
  currentView = "home";
  applyLanguage();
  app.replaceChildren(renderHeader(tr("dashboard")));
  const welcome = element("section", "home-hero");
  const heroCopy = element("div", "hero-copy");
  heroCopy.append(
    element("span", "hero-kicker", tr("adventurePass")),
    element("h2", "", tr("welcomePlayer", { name: currentPlayer.username })),
    element("p", "", tr("chooseGame")),
  );
  const mascot = element("div", "hero-mascot", "🦊");
  mascot.setAttribute("aria-hidden", "true");
  const mascotStar = element("span", "mascot-star", "⭐");
  mascot.append(mascotStar);
  welcome.append(heroCopy, mascot);

  const summary = element("section", "stat-grid");
  const statValues: { icon: string; label: string; value: number; color: string }[] = [
    { icon: "⭐", label: tr("totalStars"), value: currentPlayer.progress.stars, color: "gold" },
    { icon: "⚡", label: tr("totalXp"), value: currentPlayer.progress.xp, color: "blue" },
    { icon: "🔥", label: tr("bestStreak"), value: currentPlayer.progress.streak, color: "pink" },
  ];
  for (const item of statValues) {
    const stat = element("article", `stat-card ${item.color}`);
    stat.append(element("span", "stat-icon", item.icon), element("span", "stat-value", String(item.value)),
      element("span", "stat-label", item.label));
    summary.append(stat);
  }
  const sectionHeading = element("div", "section-heading");
  sectionHeading.append(element("h2", "", language === "ar" ? "اختر مغامرتك" : "Choose your adventure"),
    element("span", "rank-chip", `🏅 ${tr("playerRank")}`));
  const grid = element("section", "topic-grid");
  topics.forEach((topic, index) => {
    const level = currentPlayer.progress.levels[topic.id];
    const card = element("article", `topic-card world-${topic.id}`);
    const art = element("div", "topic-art");
    const icon = element("span", "topic-emoji", topic.emoji);
    icon.setAttribute("aria-hidden", "true");
    const sidekick = element("span", "topic-sidekick", worldIcons[topic.id][0]);
    sidekick.setAttribute("aria-hidden", "true");
    const sparkle = element("span", "topic-sparkle", worldIcons[topic.id][1]);
    sparkle.setAttribute("aria-hidden", "true");
    art.append(icon, sidekick, sparkle);
    const levelTrack = element("div", "level-track");
    const levelFill = element("span", "level-fill");
    levelFill.style.width = `${Math.max(8, level * 10)}%`;
    levelTrack.append(levelFill);
    const levelLine = element("div", "level-line");
    levelLine.append(element("span", "level", tr("level", { level })), levelTrack);
    card.append(
      art,
      element("span", "world-number", tr("world", { number: `0${index + 1}` })),
      element("h3", "", tr(topic.id)),
      element("p", "world-description", tr(`${topic.id}Description`)),
      levelLine,
      button(tr("play"), "button button-primary", () => startRound(topic.id)),
    );
    grid.append(card);
  });
  app.append(welcome, summary, sectionHeading, grid);
}

function startRound(topic: Topic): void {
  if (!player) return;
  activeTopic = topic;
  const level = player.progress.levels[topic];
  questions = Array.from({ length: 5 }, () => makeQuestion(topic, level, Math.random, language));
  questionIndex = 0;
  correctAnswers = 0;
  selectedAnswer = null;
  roundFinished = false;
  renderQuestion();
}

function updateProgress(change: (progress: Progress) => Progress): void {
  if (!player) return;
  player = { ...player, progress: change(player.progress) };
  saveQueue = saveQueue.then(async () => {
    await request("/api/progress", { progress: player?.progress });
  }).catch((error: unknown) => {
    window.alert(error instanceof Error ? error.message : "Your progress could not be saved.");
  });
}

function renderQuestion(): void {
  if (!player) return renderAuth();
  if (roundFinished) return renderRoundResult();
  currentView = "game";
  const topic = topics.find((item) => item.id === activeTopic)!;
  const question = questions[questionIndex];
  applyLanguage();
  app.replaceChildren(renderHeader(`${topic.emoji} ${tr(topic.id)}`));
  const panel = element("section", "question-card game-card");
  const top = element("div", "question-top");
  top.append(
    button(tr("chooseAnother"), "button button-secondary", renderHome),
    element("span", "challenge-chip", `⚔️ ${tr("question", { current: questionIndex + 1, total: questions.length })}`),
    element("span", "score-chip", `⭐ ${player.progress.stars}`),
  );
  const floaty = element("div", "game-floaties");
  floaty.setAttribute("aria-hidden", "true");
  floaty.append(element("span", "", topic.emoji), element("span", "", "✨"), element("span", "", "🪙"));
  const progress = element("progress", "progress");
  progress.max = questions.length;
  progress.value = questionIndex + 1;
  const prompt = element("h2", "question-prompt", question.prompt);
  prompt.append(element("span", "prompt-sparkle", "✦"));
  const choices = element("div", "answer-grid");
  for (const choice of question.choices) {
    const answer = button(choice, "answer-button", () => chooseAnswer(choice));
    answer.disabled = selectedAnswer !== null;
    if (selectedAnswer !== null && choice === question.answer) answer.classList.add("correct");
    if (selectedAnswer === choice && choice !== question.answer) answer.classList.add("incorrect");
    choices.append(answer);
  }
  panel.append(floaty, top, progress, prompt, choices);
  if (selectedAnswer !== null) {
    panel.append(element("p", selectedAnswer === question.answer ? "feedback good" : "feedback",
      selectedAnswer === question.answer ? tr("great") : tr("tryAgain", { hint: question.hint })));
    panel.append(button(
      questionIndex === questions.length - 1 ? tr("score") : tr("next"),
      "button button-primary next-button",
      nextQuestion,
    ));
  }
  app.append(panel);
}

function chooseAnswer(choice: string): void {
  if (selectedAnswer !== null) return;
  selectedAnswer = choice;
  const question = questions[questionIndex];
  const correct = choice === question.answer;
  if (correct) correctAnswers += 1;
  updateProgress((progress) => ({
    ...progress,
    xp: progress.xp + (correct ? 10 : 0),
    stars: progress.stars + (correct ? 1 : 0),
    streak: correct ? progress.streak + 1 : 0,
  }));
  renderQuestion();
  if (correct) celebrate();
}

function celebrate(): void {
  const celebration = element("div", "celebration");
  celebration.setAttribute("aria-hidden", "true");
  const pieces = ["⭐", "✨", "💎", "🪙", "🎉", "💫"];
  for (let index = 0; index < 18; index += 1) {
    const piece = element("span", "celebration-piece", pieces[index % pieces.length]);
    piece.style.setProperty("--piece-index", String(index));
    piece.style.setProperty("--piece-x", `${Math.random() * 100}%`);
    celebration.append(piece);
  }
  document.body.append(celebration);
  window.setTimeout(() => celebration.remove(), 1500);
}

function nextQuestion(): void {
  if (questionIndex < questions.length - 1) {
    questionIndex += 1;
    selectedAnswer = null;
    renderQuestion();
  } else {
    roundFinished = true;
    if (isSuccessfulRound(correctAnswers) && player) {
      updateProgress((progress) => ({
        ...progress,
        levels: {
          ...progress.levels,
          [activeTopic]: Math.min(10, progress.levels[activeTopic] + 1),
        },
      }));
    }
    renderQuestion();
  }
}

function renderRoundResult(): void {
  if (!player) return renderAuth();
  currentView = "result";
  const passed = isSuccessfulRound(correctAnswers);
  const panel = element("section", "result-card");
  const loot = element("div", "loot-strip");
  loot.append(element("span", "loot-star", "⭐"), element("span", "loot-star", "✨"),
    element("span", "loot-star", "💎"));
  panel.append(
    element("div", "result-emoji", passed ? "🏆" : "🦊"),
    element("span", "hero-kicker", tr("yourLoot")),
    element("h1", "", passed ? tr("amazing") : tr("keepGoing")),
    element("p", "muted", tr("result", { correct: correctAnswers, total: questions.length })),
    loot,
    element("p", "loot-reward", tr("starsWon", { count: correctAnswers })),
    element("p", "result-total", `⚡ ${player.progress.xp} XP  ·  ⭐ ${player.progress.stars}`),
    button(passed ? tr("passWorlds") : tr("tryWorldAgain"), "button button-primary", passed ? renderHome : () => startRound(activeTopic)),
  );
  app.replaceChildren(renderHeader(tr("roundComplete")), panel);
}

async function start(): Promise<void> {
  try {
    const result = await request<{ player: Player }>("/api/me");
    player = result.player;
    renderHome();
  } catch {
    player = null;
    renderAuth();
  }
}

void start();
