# 🔏 PrivaNote — Private Decentralized Note Sharing

> Built for the Logos Privacy Builders Bootcamp by Encode Club

---

## 🌐 Overview

PrivaNote is a **privacy-first, decentralized note sharing app** built on the **Logos stack**.

Users can:
- ✍️ Write notes
- 📦 Store them on **Codex (decentralized storage)**
- 📡 Share via **Waku (P2P messaging)**

🚫 No central server  
🔐 No surveillance  
🛡️ No censorship  

---

## 🚀 Live Demo

https://silver-meme-7vx6gqx45vq92xxx5-5173.app.github.dev

---

## 🧠 Tech Stack

| Layer     | Technology              | Purpose |
|----------|------------------------|--------|
| Storage   | Codex                  | Decentralized storage |
| Messaging | Waku                   | Peer-to-peer communication |
| Frontend  | Vite + Vanilla JS      | Lightweight UI |

---

## 🏗️ Architecture
User writes note
│
▼
Codex API → Stores note → Returns CID
│
▼
Waku LightPush → Broadcast CID
│
▼
Peers receive via Waku Filter
│
▼
CID used to fetch note from Codex

---

## ⚙️ How It Works

1. **Write** — User types a note  
2. **Store** — Note stored in Codex → CID generated  
3. **Broadcast** — CID shared via Waku  
4. **Receive** — Other users see CID in real-time  
5. **Retrieve** — Paste CID → Fetch original note  

---

## 🖥️ Running Locally

### Prerequisites

- Node.js 18+
- Codex binary  
https://github.com/codex-storage/nim-codex/releases/tag/v0.1.0

---

### Start Codex Node

```bash
./codex-v0.1.0-linux-amd64 --data-dir=./codex-data --api-cors-origin="*"
👉 Codespaces users:

Open Ports tab
Make port 8080 → Public
Start Frontend
npm install
npm run dev

Open:
http://localhost:5173

Update API URL
const CODEX_API = "https://YOUR-CODESPACE-URL-8080.app.github.dev/api/codex/v1";

📁 Project Structure
privanote-logos/
├── index.html
├── src/
│   ├── main.js
│   └── style.css
├── package.json
├── vite.config.js
└── README.md

🎯 Key Features
🔹 Content-addressed storage (CID based)
🔹 Fully decentralized architecture
🔹 Works even if Waku fails (graceful fallback)
🔹 Lightweight (no frameworks)
💡 Use Cases
🗞️ Censorship-resistant publishing
🔐 Whistleblower sharing
✊ Activist communication
📬 Private P2P notes

📸 Screenshots
![alt text](image.png)

🛠️ Built With
Logos Stack (Waku + Codex)
Waku SDK (@waku/sdk)
Codex
Vite
📚 About

Built during Logos Privacy Builders Bootcamp (April–May 2026) by Encode Club.

✍️ Author

Mustak Aalam
https://github.com/Outlier1217