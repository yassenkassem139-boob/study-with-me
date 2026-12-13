import { randomBytes, scrypt as scryptCallback, timingSafeEqual, randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import type { Progress, Topic } from "./game.js";

interface SavedUser {
  id: string;
  username: string;
  passwordSalt: string;
  passwordHash: string;
  progress: Progress;
}

const scrypt = promisify(scryptCallback);
const usersFile = resolve("data", "users.json");
const sessions = new Map<string, string>();
const topics: Topic[] = ["math", "science", "words", "patterns"];
const initialProgress = (): Progress => ({
  xp: 0,
  stars: 0,
  streak: 0,
  levels: { math: 1, science: 1, words: 1, patterns: 1 },
});

async function loadUsers(): Promise<SavedUser[]> {
  try {
    const data = await readFile(usersFile, "utf8");
    const users: unknown = JSON.parse(data);
    if (!Array.isArray(users)) throw new Error("The saved user file has an invalid format.");
    return users as SavedUser[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function saveUsers(users: SavedUser[]): Promise<void> {
  await mkdir(resolve("data"), { recursive: true });
  await writeFile(usersFile, JSON.stringify(users, null, 2), { mode: 0o600 });
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += Buffer.byteLength(chunk);
    if (size > 16_384) throw new Error("Request is too large.");
    chunks.push(Buffer.from(chunk));
  }
  const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Invalid request.");
  }
  return value as Record<string, unknown>;
}

function sessionToken(request: IncomingMessage): string | undefined {
  const cookies = request.headers.cookie?.split(";") ?? [];
  const sessionCookie = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith("study_session="));
  return sessionCookie?.slice("study_session=".length);
}

function setSessionCookie(response: ServerResponse, token: string): void {
  response.setHeader("Set-Cookie", `study_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`);
}

function clearSessionCookie(response: ServerResponse): void {
  response.setHeader("Set-Cookie", "study_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
}

function publicPlayer(user: SavedUser): { username: string; progress: Progress } {
  return { username: user.username, progress: user.progress };
}

function validProgress(value: unknown): value is Progress {
  if (typeof value !== "object" || value === null) return false;
  const progress = value as Partial<Progress>;
  if (!Number.isSafeInteger(progress.xp) || progress.xp! < 0 ||
      !Number.isSafeInteger(progress.stars) || progress.stars! < 0 ||
      !Number.isSafeInteger(progress.streak) || progress.streak! < 0 ||
      typeof progress.levels !== "object" || progress.levels === null) return false;
  return topics.every((topic) => Number.isSafeInteger(progress.levels![topic]) &&
    progress.levels![topic] >= 1 && progress.levels![topic] <= 10);
}

async function routeApi(request: IncomingMessage, response: ServerResponse, pathname: string): Promise<void> {
  if (request.method === "GET" && pathname === "/api/me") {
    const userId = sessions.get(sessionToken(request) ?? "");
    const user = userId ? (await loadUsers()).find((item) => item.id === userId) : undefined;
    if (!user) return sendJson(response, 401, { error: "Please log in to continue." });
    return sendJson(response, 200, { player: publicPlayer(user) });
  }

  if (request.method === "POST" && pathname === "/api/logout") {
    const token = sessionToken(request);
    if (token) sessions.delete(token);
    clearSessionCookie(response);
    return sendJson(response, 200, { ok: true });
  }

  if (request.method !== "POST" || !["/api/login", "/api/signup", "/api/progress"].includes(pathname)) {
    return sendJson(response, 404, { error: "Not found." });
  }

  let body: Record<string, unknown>;
  try {
    body = await readJson(request);
  } catch (error) {
    return sendJson(response, 400, { error: error instanceof Error ? error.message : "Invalid request." });
  }

  if (pathname === "/api/progress") {
    const userId = sessions.get(sessionToken(request) ?? "");
    const users = await loadUsers();
    const user = userId ? users.find((item) => item.id === userId) : undefined;
    if (!user) return sendJson(response, 401, { error: "Please log in to continue." });
    if (!validProgress(body.progress)) return sendJson(response, 400, { error: "Progress data is invalid." });
    user.progress = body.progress;
    await saveUsers(users);
    return sendJson(response, 200, { player: publicPlayer(user) });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(username)) {
    return sendJson(response, 400, { error: "Player name must be 3–20 letters, numbers, dots, dashes, or underscores." });
  }
  if (password.length < 8 || password.length > 128) {
    return sendJson(response, 400, { error: "Password must be between 8 and 128 characters." });
  }

  const users = await loadUsers();
  let user = users.find((item) => item.username.toLowerCase() === username.toLowerCase());
  if (pathname === "/api/signup") {
    if (user) return sendJson(response, 409, { error: "That player name is already taken." });
    const salt = randomBytes(16);
    const hash = await scrypt(password, salt, 64) as Buffer;
    user = {
      id: randomUUID(),
      username,
      passwordSalt: salt.toString("hex"),
      passwordHash: hash.toString("hex"),
      progress: initialProgress(),
    };
    users.push(user);
    await saveUsers(users);
  } else {
    if (!user) return sendJson(response, 401, { error: "Player name or password is incorrect." });
    const expected = Buffer.from(user.passwordHash, "hex");
    const actual = await scrypt(password, Buffer.from(user.passwordSalt, "hex"), 64) as Buffer;
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      return sendJson(response, 401, { error: "Player name or password is incorrect." });
    }
  }

  const token = randomBytes(32).toString("hex");
  sessions.set(token, user.id);
  setSessionCookie(response, token);
  return sendJson(response, 200, { player: publicPlayer(user) });
}

const mimeTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

const server = createServer(async (request, response) => {
  try {
    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    if (pathname.startsWith("/api/")) return await routeApi(request, response, pathname);
    const files: Record<string, string> = {
      "/": resolve("index.html"),
      "/index.html": resolve("index.html"),
      "/styles.css": resolve("src", "styles.css"),
      "/src/app.js": resolve("dist", "src", "app.js"),
      "/src/game.js": resolve("dist", "src", "game.js"),
    };
    const file = files[pathname];
    if (!file || !mimeTypes[extname(file)]) return sendJson(response, 404, { error: "Not found." });
    const contents = await readFile(file);
    response.writeHead(200, {
      "Content-Type": mimeTypes[extname(file)],
      "X-Content-Type-Options": "nosniff",
    });
    response.end(contents);
  } catch (error) {
    console.error("Request failed:", error);
    if (!response.headersSent) sendJson(response, 500, { error: "The server could not complete the request." });
    else response.end();
  }
});

const port = Number(process.env.PORT ?? 3000);
server.listen(port, "0.0.0.0", () => {
  console.log(`Study With Me is running on port ${port}`);
});
