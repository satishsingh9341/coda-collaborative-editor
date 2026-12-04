# Coda — Real-Time Collaborative Code Editor

Coda ek web-based collaborative code editor hai jiska interface VS Code jaisa hai. Ismein multiple users ek saath ek hi project room mein code likh sakte hain, save karke sync kar sakte hain, chat aur **Ask to AI** use kar sakte hain, right-side **Notes** dekh sakte hain, aur live line conflict alerts paa sakte hain.

---

## Main Features

- **Save & Sync Control:** Har user apna code bina dusre ko disturb kiye likh sakta hai — jab **Save** button (`Ctrl+S`) dabayenge tabhi dusre users par code update hoga.
- **Live Line Activity & Busy Lines:** Editor ke niche dikhta hai ki kaunsa user kis line par kaam kar raha hai (e.g., `Line 10: Aman is working`), aur kaunsi lines abhi busy hain (`These lines are busy, don't use now`).
- **Same-Line Red Alert:** Agar 2 ya zyada log ek hi line par ek saath kaam karein, to editor ke upar **RED ALERT** banner show hota hai.
- **Right-Side Notes Panel:** Editor ke right side mein team notes likhne ka section hai, jisme har note ke upar **Author ka naam** aur **`● Online` / `○ Offline`** live status dikhta hai.
- **Team Chat + Ask to AI:** Left sidebar ke Chat panel mein team se chat kar sakte hain aur **Ask to AI** mode se apne code ke baare mein AI se questions puchh sakte hain.
- **Code Execution:** Browser ke andar se hi **JavaScript** aur **Python** code run karke output aur execution time dekh sakte hain.
- **Lobby Security System:** Room creator ke approval ke baad hi guest user room mein edit kar sakta hai.
- **In-Browser Terminal:** Integrated terminal jisme shell commands run kiye ja sakte hain.
- **Zero-Database Fallback:** MongoDB installed na hone par server automatically In-Memory mode mein chal jata hai.

---

## Tech Stack (Simple Overview)

- **Frontend:** React 18, Vite, React Router, Monaco Editor
- **Real-Time Sync & Awareness:** Yjs, y-websocket
- **Terminal:** xterm.js + node-pty
- **Backend:** Node.js, Express, WebSocket (`ws`)
- **Security:** JWT (`jsonwebtoken`), `bcryptjs`
- **Database:** MongoDB / Mongoose (optional — automatic in-memory fallback included)

---

## How to Run Locally (Windows)

### Method 1: Double-Click (Sabse Easy)
Project folder ke andar **`start-project.bat`** file par double-click karein.

### Method 2: Command Prompt / Terminal
```cmd
cd coda
npm.cmd install
npm.cmd run dev
```

Phir browser mein open karein:
- **App URL:** `http://localhost:5173`
- **Backend Server:** `http://localhost:3001`

---

## Demo Login Details (For Presentation)

Login page par **"Demo Host"** aur **"Demo Guest"** quick buttons diye gaye hain:

- **Host Account:** `student1@coda.dev` / `password123` (Rooms: `js-practice`, `py-demo`)
- **Guest Account:** `student2@coda.dev` / `password123`

---

## Live Deployment Notes

- **Important:** Is project mein live WebSockets (`/ws`, `/lobby`, `/terminal`) aur code execution (`node`/`python`) use hota hai, jo **Render** ya **Railway** jaise persistent Node.js server par 100% chalta hai (`render.yaml` included hai).
- **Vercel** par sirf static React frontend (`vercel.json` included) host ho sakta hai; agar Vercel par frontend deploy karein to `VITE_API_URL` aur `VITE_WS_URL` environment variables ko apne Render/Railway backend URL par point karein.
