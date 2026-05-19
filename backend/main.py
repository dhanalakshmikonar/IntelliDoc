import os
import json
import re
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import anthropic
import PyPDF2
import io
import uvicorn

app = FastAPI(title="DocQA API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))

# In-memory store (single session)
document_store = {}

class QuestionRequest(BaseModel):
    doc_id: str
    question: str
    chat_history: list = []

def extract_text_from_pdf(file_bytes: bytes) -> dict:
    """Extract text from PDF with page tracking."""
    reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
    pages = []
    full_text = ""
    
    for i, page in enumerate(reader.pages):
        text = page.extract_text() or ""
        pages.append({
            "page_number": i + 1,
            "text": text.strip()
        })
        full_text += f"\n\n[PAGE {i+1}]\n{text.strip()}"
    
    return {
        "pages": pages,
        "full_text": full_text.strip(),
        "total_pages": len(reader.pages)
    }

@app.post("/api/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")
    
    contents = await file.read()
    if len(contents) > 20 * 1024 * 1024:  # 20MB limit
        raise HTTPException(status_code=400, detail="File too large. Max 20MB.")
    
    try:
        doc_data = extract_text_from_pdf(contents)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Could not parse PDF: {str(e)}")
    
    if not doc_data["full_text"].strip():
        raise HTTPException(status_code=422, detail="PDF appears to be empty or unreadable.")
    
    doc_id = file.filename.replace(" ", "_") + "_" + str(len(document_store))
    document_store[doc_id] = {
        "filename": file.filename,
        "pages": doc_data["pages"],
        "full_text": doc_data["full_text"],
        "total_pages": doc_data["total_pages"],
        "word_count": len(doc_data["full_text"].split())
    }
    
    return {
        "doc_id": doc_id,
        "filename": file.filename,
        "total_pages": doc_data["total_pages"],
        "word_count": len(doc_data["full_text"].split()),
        "message": "PDF uploaded and processed successfully."
    }

@app.post("/api/ask")
async def ask_question(request: QuestionRequest):
    doc = document_store.get(request.doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    
    # Build chat history for context
    history_text = ""
    if request.chat_history:
        history_text = "\n\nPrevious conversation:\n"
        for msg in request.chat_history[-6:]:  # Last 6 turns for context
            role = "User" if msg["role"] == "user" else "Assistant"
            history_text += f"{role}: {msg['content']}\n"
    
    system_prompt = f"""You are a precise document Q&A assistant. Your ONLY job is to answer questions based strictly on the provided document content.

CRITICAL RULES:
1. Answer ONLY using information explicitly present in the document.
2. If the answer is not found in the document, respond with exactly: "Not available in document"
3. Never hallucinate, infer, or add outside knowledge.
4. When answering, cite the page number(s) where you found the information using format: (Page X) or (Pages X, Y).
5. Be concise but complete.
6. If partially available, share what IS in the document and note what isn't.

Document: "{doc['filename']}" ({doc['total_pages']} pages)

DOCUMENT CONTENT:
{doc['full_text'][:80000]}
{history_text}"""

    try:
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1024,
            system=system_prompt,
            messages=[{"role": "user", "content": request.question}]
        )
        
        answer = response.content[0].text
        
        # Extract page references from answer
        page_refs = list(set(re.findall(r'[Pp]age[s]?\s+(\d+(?:,\s*\d+)*)', answer)))
        
        return {
            "answer": answer,
            "page_references": page_refs,
            "not_available": answer.strip().startswith("Not available in document")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")

@app.get("/api/documents")
async def list_documents():
    return [
        {
            "doc_id": k,
            "filename": v["filename"],
            "total_pages": v["total_pages"],
            "word_count": v["word_count"]
        }
        for k, v in document_store.items()
    ]

@app.delete("/api/documents/{doc_id}")
async def delete_document(doc_id: str):
    if doc_id not in document_store:
        raise HTTPException(status_code=404, detail="Document not found.")
    del document_store[doc_id]
    return {"message": "Document deleted."}

@app.get("/health")
async def health():
    return {"status": "ok"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
