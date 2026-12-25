import { useEffect, useRef, useState } from "react";

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [chats, setChats] = useState(() => load("chats", []));
  const [activeId, setActiveId] = useState(null);
  const [theme, setTheme] = useState(() => load("theme", "light"));
  const [input, setInput] = useState("");
  const [loadingId, setLoadingId] = useState(null);
  const [error, setError] = useState("");
  const end = useRef(null);

  const messages = chats.find((c) => c.id === activeId)?.messages ?? [];

  useEffect(() => {
    localStorage.setItem("chats", JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    localStorage.setItem("theme", JSON.stringify(theme));
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    end.current?.scrollIntoView();
  }, [activeId, messages.length, loadingId]);

  function open(id) {
    setActiveId(id);
    setError("");
  }

  function remove(id) {
    setChats((all) => all.filter((c) => c.id !== id));
    if (id === activeId) open(null);
  }

  async function send(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loadingId) return;

    const id = activeId ?? Date.now();
    const history = [...messages, { role: "user", text }];
    const save = (msgs) =>
      setChats((all) => all.map((c) => (c.id === id ? { ...c, messages: msgs } : c)));

    if (activeId === null) {
      setChats((all) => [{ id, title: text.slice(0, 40), messages: history }, ...all]);
      setActiveId(id);
    } else {
      save(history);
    }
    setInput("");
    setError("");
    setLoadingId(id);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      save([...history, { role: "model", text: data.reply }]);
    } catch (err) {
      save(history.slice(0, -1)); // drop the failed message and give the text back
      setInput(text);
      setError(err.message || "Could not reach the server.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="layout">
      <aside>
        <button className="primary" onClick={() => open(null)}>New chat</button>
        <nav aria-label="Chat history">
          {chats.map((c) => (
            <div key={c.id} className={c.id === activeId ? "item active" : "item"}>
              <button className="title" onClick={() => open(c.id)}>{c.title}</button>
              <button aria-label={`Delete ${c.title}`} disabled={c.id === loadingId} onClick={() => remove(c.id)}>×</button>
            </div>
          ))}
        </nav>
        <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
          {theme === "light" ? "Dark mode" : "Light mode"}
        </button>
      </aside>

      <main>
        <h1>Gemini Chatbot</h1>
        <section aria-live="polite">
          {messages.length === 0 && <p className="hint">Ask a question to start.</p>}
          {messages.map((m, i) => (
            <p key={i} className={m.role}>{m.text}</p>
          ))}
          {loadingId !== null && loadingId === activeId && <p className="model">Thinking…</p>}
          <div ref={end} />
        </section>
        {error && <p className="error" role="alert">{error}</p>}
        <form onSubmit={send}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a message" aria-label="Message" />
          <button className="primary" disabled={loadingId !== null || !input.trim()}>Send</button>
        </form>
      </main>
    </div>
  );
}