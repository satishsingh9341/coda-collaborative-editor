import { useState, useEffect, useRef } from 'react';
import api from '../api';

export default function ChatPanel({ yChat, userName, userColor, getActiveCode, language, activeFile }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [askingAi, setAskingAi] = useState(false);
  const [aiMode, setAiMode] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!yChat) return;
    const update = () => setMessages(yChat.toArray());
    update();
    yChat.observe(update);
    return () => yChat.unobserve(update);
  }, [yChat]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const askAi = async (questionText) => {
    const q = (questionText ?? input).trim();
    if (!q || !yChat || askingAi) return;
    setAskingAi(true);
    setInput('');
    yChat.push([{ text: `[Ask AI] ${q}`, user: userName, color: userColor, ts: Date.now() }]);
    try {
      const code = getActiveCode ? getActiveCode() : '';
      const { data } = await api.post('/ai/ask', {
        question: q,
        code,
        language,
        fileName: activeFile,
      });
      yChat.push([
        {
          text: data.answer || 'No response from AI.',
          user: 'Coda AI',
          color: '#22d3ee',
          isAi: true,
          ts: Date.now(),
        },
      ]);
    } catch {
      yChat.push([
        {
          text: 'Could not reach AI assistant right now. Try again.',
          user: 'Coda AI',
          color: '#f87171',
          isAi: true,
          ts: Date.now(),
        },
      ]);
    } finally {
      setAskingAi(false);
      inputRef.current?.focus();
    }
  };

  const send = (e) => {
    e.preventDefault();
    if (aiMode) {
      askAi();
      return;
    }
    const text = input.trim();
    if (!text || !yChat) return;
    if (text.toLowerCase().startsWith('@ai ')) {
      askAi(text.slice(4));
      return;
    }
    yChat.push([{ text, user: userName, color: userColor, ts: Date.now() }]);
    setInput('');
    inputRef.current?.focus();
  };

  const fmt = (ts) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="chat-panel">
      <div className="chat-mode-bar">
        <button
          type="button"
          className={`chat-mode-btn ${!aiMode ? 'active' : ''}`}
          onClick={() => setAiMode(false)}
        >
          Team Chat
        </button>
        <button
          type="button"
          className={`chat-mode-btn ai ${aiMode ? 'active' : ''}`}
          onClick={() => setAiMode(true)}
        >
          Ask to AI
        </button>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            No messages yet. Say hello or switch to <strong>Ask to AI</strong> to ask coding questions!
          </div>
        )}
        {messages.map((msg, i) => {
          const showAuthor = i === 0 || messages[i - 1].user !== msg.user;
          return (
            <div key={i} className={`chat-msg ${msg.isAi ? 'is-ai' : ''}`}>
              {showAuthor && (
                <div className="chat-author">
                  <span style={{ color: msg.color }}>
                    {msg.isAi ? '🤖 ' : ''}
                    {msg.user}
                  </span>
                  <span className="chat-time">{fmt(msg.ts)}</span>
                </div>
              )}
              <div className={`chat-bubble ${msg.isAi ? 'ai-bubble' : ''}`}>{msg.text}</div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form className="chat-form" onSubmit={send}>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={aiMode ? 'Ask AI about your code…' : 'Message team (or @ai …)'}
          className="chat-input"
          maxLength={500}
          disabled={askingAi}
        />
        <button
          type="button"
          className="chat-ai-btn"
          disabled={!input.trim() || askingAi}
          onClick={() => askAi()}
          title="Ask AI directly"
        >
          {askingAi ? '…' : 'AI'}
        </button>
        <button type="submit" className="chat-send" disabled={!input.trim() || askingAi} title="Send">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <path d="M2 21l21-9L2 3v7l15 2-15 2z" />
          </svg>
        </button>
      </form>
    </div>
  );
}
