# IntelliDoc — AI Document Intelligence

> *Ask. Discover. Know.*

A full-stack AI-powered PDF Q&A system. Upload any PDF and ask questions — every answer is strictly grounded in the document. No hallucinations. No guesswork.

---

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Groq API key (free at [console.groq.com](https://console.groq.com))

### 1. Backend

```bash
cd backend
pip install fastapi uvicorn python-multipart PyPDF2 pydantic groq
python main.py
# Starts on http://localhost:8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
# Opens on http://localhost:3000
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, CSS Variables |
| Backend | Python, FastAPI, Uvicorn |
| AI Model | Groq — Llama 3.1 8B Instant |
| PDF Parsing | PyPDF2 |
| Fonts | Georgia (display) + DM Sans (body) |

---

## AI Approach Used

### Model
IntelliDoc uses **Llama 3.1 8B Instant** served via the **Groq API** — a fast, free-tier large language model capable of high-quality document comprehension and natural language question answering.

Groq's inference hardware (LPU) delivers near-instant responses, making the chat feel real-time even for large documents.

### PDF Processing Strategy
PDFs are parsed using **PyPDF2** with explicit page-level extraction. Each page's text is prefixed with a page marker before being concatenated:

```
[PAGE 1]
...text from page 1...

[PAGE 2]
...text from page 2...
```

This structured format serves two purposes:
- The model knows exactly which page each piece of content comes from
- It can cite precise page references in its answers (e.g. "Page 3")

The full document text (up to ~12,000 characters) is injected directly into the system prompt on every API call — a "full context stuffing" approach. This is simple, reliable, and eliminates the need for complex vector databases or chunking pipelines for standard-sized documents.

---

## Prompt Design

The system prompt is the single most important layer in IntelliDoc. It acts as both the knowledge base and the behavioral contract for the AI.

```
You are a precise document Q&A assistant. Answer ONLY using information
explicitly present in the document below.

CRITICAL RULES:
1. Answer ONLY using information explicitly present in the document.
2. If the answer is not found, respond with exactly: "Not available in document"
3. Never hallucinate or add outside knowledge.
4. Cite page numbers using format: (Page X) or (Pages X, Y).
5. Be concise but complete.

Document: "{filename}" ({N} pages)

DOCUMENT CONTENT:
{full document text}

Previous conversation:
{last 6 turns of chat history}

Question: {user's question}
```

### Key Design Decisions

**Explicit prohibition of outside knowledge**
The prompt uses the word "ONLY" twice and "Never" once in the rules. Repetition is intentional — LLMs respond strongly to emphatic, unambiguous instructions. Vague instructions like "try to use the document" leave room for the model to fill gaps; explicit prohibitions do not.

**Exact fallback phrase required**
Rule 2 mandates the model respond with the exact string `"Not available in document"` when the answer is absent. This is not a suggestion — it is a required output format. The backend then detects this exact phrase and sets a `not_available: true` flag in the API response, which the frontend uses to render a distinct visual indicator.

**Page citation requirement**
Rule 4 forces the model to locate content at the page level before answering. This has a secondary benefit: if the model cannot find the content on any specific page, it is less likely to fabricate an answer.

**Chat history inclusion**
The last 6 conversation turns are appended to the prompt, enabling natural follow-up questions ("What about the next section?") while keeping the total token count manageable and the grounding strong.

**Low temperature**
The Groq API call uses `temperature=0.1` — close to deterministic. Lower temperature reduces creative/generative tendencies, keeping the model in retrieval mode rather than generation mode.

---

## How Hallucinated Answers Were Handled

Hallucination — where an AI generates plausible-sounding but factually incorrect or invented information — is the core problem this system is designed to prevent. IntelliDoc uses a four-layer strategy:

### Layer 1 — Prompt-Level Grounding
The system prompt explicitly forbids the model from using any knowledge outside the provided document. The full document text is always present in context, so the model never needs to "fill in" information from its training data. When everything the model needs is right there, the temptation to hallucinate disappears.

### Layer 2 — Mandatory "Not Found" Response
If the answer to a question does not exist in the document, the model is instructed to return the exact phrase `"Not available in document"` — nothing else. This prevents the model from hedging, guessing, or offering tangentially related information that could mislead the user. There is no grey area: either the answer is in the document, or the model says so clearly.

### Layer 3 — Backend Detection & Flagging
The backend scans every AI response for the `"Not available in document"` phrase. If detected, the API response includes `"not_available": true`. This flag is separate from the answer text, allowing the frontend to handle it independently regardless of how the model phrases its response.

### Layer 4 — Frontend Visual Indicator
When `not_available` is true, the chat bubble renders with a distinct red-tinted style and a warning icon. This gives the user an immediate, unambiguous visual signal that the answer was not found — rather than reading a paragraph only to discover the model was unsure. Transparency builds trust.

### What Was Not Used (and Why)
- **RAG / Vector Search** — not used because full-context stuffing is simpler and more reliable for typical PDF sizes. Chunking introduces the risk of the relevant passage being in a different chunk than the one retrieved.
- **Output validation / fact-checking layer** — not implemented to keep the system simple and fast. The prompt-level grounding is sufficient for the use case.
- **Fine-tuning** — not required. Llama 3.1's instruction-following capability is strong enough to adhere to the grounding rules without any additional training.

---

## Features

### Mandatory (all implemented)
- PDF upload with file type and size validation (max 20MB)
- Text extraction with page-level tracking
- AI Q&A strictly grounded in document content
- "Not available in document" fallback with visual indicator
- Interactive chat interface with conversation history

### Nice-to-Have (implemented)
- Page number references cited in every answer
- Per-document chat history with clear option
- Multiple PDF support — upload and switch between documents

---

## Project Structure

```
intellidoc/
├── backend/
│   ├── main.py            # FastAPI: /upload, /ask, /documents endpoints
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Root layout and state management
│   │   ├── components/
│   │   │   ├── Header.jsx       # Brand header with IntelliDoc logo
│   │   │   ├── UploadPanel.jsx  # PDF upload and document switcher
│   │   │   └── ChatPanel.jsx    # Chat interface and message rendering
│   │   └── index.css            # Global design system and animations
│   ├── index.html
│   ├── package.json
│   └── vite.config.js           # Dev proxy: /api → localhost:8000
└── README.md
```

---

## AI Tools Used in Development

This project was built with **Claude (Anthropic)** as a coding assistant for component architecture, CSS design system, FastAPI endpoint design, and prompt engineering. All generated code was reviewed and understood before use.