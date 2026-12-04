const router = require('express').Router();
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

function analyzeCodeLocally(code = '', language = 'javascript', question = '') {
  const q = question.toLowerCase().trim();
  const lines = code ? code.split('\n') : [];
  const lineCount = lines.length;

  // Basic bracket/quote balance check
  const pairs = { '(': ')', '{': '}', '[': ']' };
  const stack = [];
  let bracketIssue = null;
  for (let i = 0; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (pairs[ch]) stack.push({ ch, line: i + 1 });
      else if (ch === ')' || ch === '}' || ch === ']') {
        const last = stack.pop();
        if (!last || pairs[last.ch] !== ch) {
          bracketIssue = `Line ${i + 1}: unexpected '${ch}'`;
          break;
        }
      }
    }
    if (bracketIssue) break;
  }
  if (!bracketIssue && stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    bracketIssue = `Line ${unclosed.line}: unclosed '${unclosed.ch}'`;
  }

  // Python colon quick check
  let pythonColonIssue = null;
  if (language === 'python') {
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (/^(def|class|if|elif|else|for|while|try|except|finally)\b/.test(trimmed) && !trimmed.endsWith(':') && !trimmed.startsWith('#')) {
        pythonColonIssue = `Line ${i + 1}: missing ':' at end of '${trimmed.split(/\s+/)[0]}' statement`;
        break;
      }
    }
  }

  // Intent matching
  if (q.includes('error') || q.includes('bug') || q.includes('fix') || q.includes('check') || q.includes('wrong')) {
    const issues = [bracketIssue, pythonColonIssue].filter(Boolean);
    if (issues.length > 0) {
      return `I checked your ${language} file (${lineCount} lines) and found:\n- ${issues.join('\n- ')}\nFix that line and click Run again.`;
    }
    if (!code.trim()) {
      return `Your editor is currently empty. Write some ${language} code and click Run to test it!`;
    }
    return `No obvious bracket or syntax issues found in your ${lineCount}-line ${language} file. Click "Run" to check runtime output, or tell me the exact error message from Output.`;
  }

  if (q.includes('explain') || q.includes('what') || q.includes('samjha') || q.includes('kya')) {
    if (!code.trim()) {
      return `The file is empty right now. Add some ${language} code and ask me to explain it!`;
    }
    const funcs = lines.filter((l) => /\b(function|def|class|const\s+\w+\s*=.*=>)\b/.test(l)).length;
    const loops = lines.filter((l) => /\b(for|while)\b/.test(l)).length;
    const prints = lines.filter((l) => /\b(console\.log|print|printf|System\.out)\b/.test(l)).length;
    return [
      `Code Summary (${language}, ${lineCount} lines):`,
      `- Functions/Classes: ${funcs}`,
      `- Loops: ${loops}`,
      `- Output/Print statements: ${prints}`,
      bracketIssue ? `- Warning: ${bracketIssue}` : `- Brackets look balanced.`,
    ].join('\n');
  }

  if (q.includes('loop') || q.includes('for') || q.includes('while')) {
    if (language === 'python') {
      return `Python loop example:\nfor i in range(1, 6):\n    print("Step:", i)`;
    }
    return `JavaScript loop example:\nfor (let i = 1; i <= 5; i++) {\n  console.log("Step:", i);\n}`;
  }

  if (q.includes('function') || q.includes('def')) {
    if (language === 'python') {
      return `Python function example:\ndef add(a, b):\n    return a + b\n\nprint(add(5, 3))`;
    }
    return `JavaScript function example:\nfunction add(a, b) {\n  return a + b;\n}\nconsole.log(add(5, 3));`;
  }

  if (q.includes('hello') || q.includes('hi') || q.includes('start')) {
    if (language === 'python') {
      return `Hi! Try running this in Python:\nprint("Hello from Coda!")`;
    }
    return `Hi! Try running this in ${language}:\nconsole.log("Hello from Coda!");`;
  }

  if (q.includes('save') || q.includes('sync')) {
    return `Click the "Save" button (or press Ctrl+S) in the top bar to send your changes to everyone in the room.`;
  }

  return [
    `AI Assistant (${language} · ${lineCount} lines):`,
    bracketIssue ? `Notice: ${bracketIssue}` : `Your code syntax looks clean so far.`,
    `Tip: Ask me things like "check error", "explain code", "for loop", or "function example".`,
    `(To use live Gemini answers, add GEMINI_API_KEY in .env)`,
  ].join('\n');
}

router.post('/ask', async (req, res) => {
  const { question = '', code = '', language = 'javascript', fileName = 'main' } = req.body || {};
  if (!question.trim()) {
    return res.status(400).json({ error: 'Question is required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== 'your_gemini_api_key_here') {
    try {
      const prompt = [
        `You are Coda AI, a helpful coding assistant inside a collaborative code editor for students.`,
        `Keep answers short, clear, and beginner-friendly.`,
        `Active file: ${fileName} (${language})`,
        `Current code:\n\`\`\`${language}\n${code.slice(0, 3000)}\n\`\`\``,
        `Student question: ${question}`,
      ].join('\n\n');

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      const data = await resp.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return res.json({ answer: text.trim(), source: 'gemini' });
      }
    } catch (err) {
      console.warn('[ai] Gemini API fallback to local assistant:', err.message);
    }
  }

  const answer = analyzeCodeLocally(code, language, question);
  return res.json({ answer, source: 'local-ai' });
});

module.exports = router;
