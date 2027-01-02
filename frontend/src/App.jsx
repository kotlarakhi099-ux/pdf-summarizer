import { useState } from "react";
const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
export default function App() {
  const [file, setFile] = useState(null);
  const [documentText, setDocumentText] = useState("");
  const [filename, setFilename] = useState("");
  const [summary, setSummary] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [truncated, setTruncated] = useState(false);

  async function handleUpload(event) {
    event.preventDefault();
    if (!file) return;
    setBusy(true); setError(""); setSummary(""); setMessages([]);
    const body = new FormData();
    body.append("file", file);
    try {
      const response = await fetch(`${API}/api/extract`, { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Upload failed");
      setDocumentText(data.text);
      setFilename(data.filename);
      setTruncated(data.truncated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function createSummary() {
    setBusy(true); setError("");
    try {
      const response = await fetch(`${API}/api/summarize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: documentText })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Summary failed");
      setSummary(data.summary);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function sendQuestion(event) {
    event.preventDefault();
    if (!question.trim() || !documentText) return;
    const current = question.trim();
    setMessages(prev => [...prev, { role: "user", content: current }]);
    setQuestion(""); setBusy(true); setError("");
    try {
      const response = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: documentText, question: current })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Question failed");
      setMessages(prev => [...prev, { role: "assistant", content: data.answer }]);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-icon">✦</span> DocuMind</a>
        <span className="top-label">AI DOCUMENT WORKSPACE</span>
      </header>

      <section className="hero">
        <div className="eyebrow">READ LESS. UNDERSTAND MORE.</div>
        <h1>Your documents,<br /><span>made understandable.</span></h1>
        <p>Turn PDFs, presentations, and notes into clear summaries. Then ask questions and explore the material.</p>
      </section>

      <section className="workspace">
        <div className="panel upload-panel">
          <div className="panel-heading"><div><span className="step">01</span><h2>Upload a document</h2></div><span className="muted">PDF · PPTX · TXT · MD</span></div>
          <form onSubmit={handleUpload}>
            <label className="dropzone">
              <input type="file" accept=".pdf,.pptx,.txt,.md" onChange={e => setFile(e.target.files?.[0] || null)} />
              <span className="upload-icon">↑</span>
              <strong>{file ? file.name : "Choose a file to get started"}</strong>
              <small>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · Ready to upload` : "Click to browse · Maximum file size 20 MB"}</small>
            </label>
            <button className="primary full" disabled={!file || busy}>{busy ? "Working…" : "Upload and extract text"} <span>→</span></button>
          </form>
          {filename && <p className="success">✓ Loaded: {filename}</p>}
          {truncated && <p className="notice">The extracted text was shortened to fit the configured processing limit.</p>}
        </div>

        <div className="panel summary-panel">
          <div className="panel-heading"><div><span className="step">02</span><h2>Document summary</h2></div><span className="sparkle">✧ AI POWERED</span></div>
          <div className={`summary-content ${summary ? "" : "empty"}`}>
            {summary ? <pre>{summary}</pre> : <><span className="empty-icon">▤</span><strong>Your summary will appear here</strong><small>Upload a document, then generate a structured summary.</small></>}
          </div>
          <button className="primary full" onClick={createSummary} disabled={!documentText || busy}>Generate summary <span>✦</span></button>
        </div>

        <div className="panel chat-panel">
          <div className="panel-heading"><div><span className="step">03</span><h2>Ask your document</h2></div><span className="muted">INTERACTIVE Q&A</span></div>
          <div className="chat-history">
            {!messages.length && <div className="chat-empty"><span>✳</span><strong>Curious about something?</strong><small>Ask a question and get an answer based on your uploaded document.</small></div>}
            {messages.map((m, i) => <div key={i} className={`message ${m.role}`}><b>{m.role === "user" ? "You" : "DocuMind"}</b><p>{m.content}</p></div>)}
          </div>
          <form className="chat-form" onSubmit={sendQuestion}>
            <input value={question} onChange={e => setQuestion(e.target.value)} placeholder={documentText ? "Ask a question about your document…" : "Upload a document to start asking questions"} disabled={!documentText || busy} />
            <button className="send" disabled={!documentText || !question.trim() || busy}>↑</button>
          </form>
        </div>
      </section>
      {error && <div className="error" role="alert">{error}</div>}
      <footer>DOCUMIND <span>·</span> YOUR PERSONAL STUDY COMPANION</footer>
    </main>
  );
}
