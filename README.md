# Study With Me

A small, kid-friendly learning game with Math, Science, Words, and Patterns activities.

## Run locally

1. Install Node.js 20 or 22 or newer.
2. Run `npm install`.
3. Run `npm start`.
4. Open <http://127.0.0.1:3000>.

To open the app on another device on the same network, find this computer's IPv4 address with `ipconfig` and visit `http://<IPv4-address>:3000` on the other device (for example, `http://192.168.1.25:3000`). If Windows Firewall prompts you, allow Node.js on your private network. Devices on guest Wi-Fi may not be able to reach each other.

Create a player name and password, or sign back in to continue. Player names and hashed passwords, along with game progress, are stored in `data/users.json`. Passwords are never stored in plain text. The login session is held in an HTTP-only cookie and is cleared when the server restarts.

## Tests

Run `npm test` to compile the TypeScript and run the Jasmine game-logic tests.

## GitHub Pages

Run `npm run build:pages` to create the static site in `docs/`. Push the repository to GitHub and enable Pages with **GitHub Actions** as the deployment source. The included workflow deploys automatically from the `main` branch.

The GitHub Pages version uses browser local storage for accounts and progress. Accounts are local to the current browser and are not shared between devices.
