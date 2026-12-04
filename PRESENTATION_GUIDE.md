# Coda — Project Presentation & Viva Guide (Diploma CSE 5th Sem)

Yeh guide specially **project submission aur presentation (viva)** ke liye simple language mein banayi gayi hai.

---

## 1. Project Introduction (Stage par kya bolna hai)

> "Good morning sir/ma'am. Our project name is **Coda**, which is a **Real-Time Collaborative Code Editor** built as a web application.
> Multiple students or developers can join one room, write code without overwriting each other using manual **Save & Sync**, see who is working on which line with **busy-line & red conflict alerts**, take shared **Notes** with live online/offline status, chat with teammates or **Ask AI**, and run JavaScript/Python code inside the browser."

---

## 2. Main Features to Highlight

1. **Controlled Save & Sync (`Save` button / `Ctrl+S`):** Keystroke-by-keystroke overwrite nahi hota — jab user **Save** dabata hai tabhi uska code teammates par update hota hai.
2. **Live Line Activity & Busy Lines Bar:** Editor ke niche live dikhta hai ki kaunsa user kis line par kaam kar raha hai aur kaunsi lines busy hain (`These lines are busy, don't use now`).
3. **Same-Line Red Conflict Alert:** Agar 2 users ek hi line par aa jayein to dono ko upar **RED ALERT** milta hai.
4. **Right-Side Notes Section:** Har note ke upar author ka naam aur uska live **Online / Offline** status dikhta hai.
5. **Team Chat + Ask to AI:** Team chat ke saath **Ask to AI** mode hai jo active code aur language samajh kar coding help deta hai (bina API key ke bhi local fallback ke saath chalta hai, aur optional `GEMINI_API_KEY` bhi support karta hai).
6. **Code Execution & Terminal:** JS/Python code run karke Output tab mein result aur niche Terminal mein shell commands run kar sakte hain.

---

## 3. Technologies Used (Simple Language Mein)

| Part | Technology | Simple Explanation |
|---|---|---|
| **Frontend (UI)** | React 18 + Vite | Fast aur interactive web interface banane ke liye |
| **Code Editor** | Monaco Editor | VS Code wala editor (syntax highlighting & line numbers) |
| **Real-Time Sync** | Yjs + WebSocket | Notes, chat, cursor awareness aur saved files ko sabhi users par sync karta hai |
| **Backend Server** | Node.js + Express | Login, rooms, AI assistant aur code run APIs handle karta hai |
| **Authentication** | JWT + bcryptjs | Password encrypt karta hai aur secure login token deta hai |
| **Database** | MongoDB (Optional) / In-Memory | MongoDB na ho to automatic In-Memory mode mein chalta hai |
| **Code Execution** | Node.js & Python (`child_process`) | JS aur Python code server par run karke output dikhata hai |
| **In-Browser Terminal** | xterm.js + node-pty | Editor ke niche real command prompt chalane ke liye |

---

## 4. Live Demo Steps (4-Minute Presentation Flow)

1. **`start-project.bat`** double-click karein aur `http://localhost:5173` kholein.
2. **Demo Host** click karke **`JavaScript Practice Room`** (`/room/js-practice`) open karein.
3. **Save & Sync + Run:** Code likhkar dikhayein ki button **`Save *`** ban jata hai; **Run** dabakar Output dikhayein, phir **Save** dabakar sync karein.
4. **Right-Side Notes:** Note add karein — upar author ka naam aur **`● Online`** badge dikhega.
5. **Ask to AI:** Left sidebar mein **Chat -> Ask to AI** mein `"for loop"` ya `"explain code"` puchhein — **`🤖 Coda AI`** turant reply dega.
6. **2-User Live Demo (Incognito Window):**
   - Incognito tab mein `http://localhost:5173` kholkar **Demo Guest** click karein aur `js-practice` join karein.
   - Host screen par **Approve** click karein.
   - Dono windows mein alag lines par cursor rakhkar niche **Line Activity & Busy Lines** dikhayein, aur phir dono ko **Line 1** par laakar upar **RED ALERT** dikhayein!

---

## 5. Expected Viva Questions & Easy Answers

**Q1: Live typing sync ki jagah Save button kyun rakha?**
> **Answer:** Jab do log ek hi file par saath type karte hain to ek ki adhoori line dusre ka code tod sakti hai. Isliye humne **awareness (cursor/line tracking)** live rakhi aur **code sync** ko manual **Save** button par rakha — taaki sirf complete/saved code hi sync ho.

**Q2: Same-line Red Alert aur Busy Lines kaise kaam karte hain?**
> **Answer:** Har user ke cursor ki current line Yjs **awareness** ke through WebSocket par broadcast hoti hai. Frontend check karta hai ki kis line par kaun hai: agar multiple lines occupied hain to niche Busy Lines bar dikhata hai, aur agar 2+ users ek hi line par hon to top par Red Alert show hota hai.

**Q3: Ask to AI kaise kaam karta hai?**
> **Answer:** Chat panel se question aur editor ka current code `/api/ai/ask` backend route par jata hai. Agar `GEMINI_API_KEY` set hai to Gemini API se answer aata hai, warna built-in local code analyzer syntax/brackets check karke ya examples dekar reply karta hai.

**Q4: Vercel aur Render deployment mein kya farak hai?**
> **Answer:** Vercel serverless platform hai jo persistent WebSocket connections (`ws`, `y-websocket`, `node-pty`) hold nahi kar sakta. Isliye full-stack live deployment ke liye Render/Railway (`render.yaml`) best hai, ya Vercel par frontend aur Render par backend host kar sakte hain.
