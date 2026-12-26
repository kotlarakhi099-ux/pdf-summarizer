
import os
from io import BytesIO

import pymupdf
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel
from pptx import Presentation

load_dotenv()

app = FastAPI(title="Document Summarizer API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
   app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://YOUR-FRONTEND-URL.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_TEXT_CHARS = int(os.getenv("MAX_TEXT_CHARS", "50000"))
ALLOWED_EXTENSIONS = {".pdf", ".pptx", ".txt", ".md"}


# Extract text from uploaded documents
def extract_text(filename: str, data: bytes) -> str:
    ext = os.path.splitext(filename.lower())[1]

    if ext == ".pdf":
        with pymupdf.open(stream=data, filetype="pdf") as pdf:
            return "\n\n".join(
                page.get_text("text") for page in pdf
            )

    if ext == ".pptx":
        presentation = Presentation(BytesIO(data))
        chunks = []

        for number, slide in enumerate(presentation.slides, start=1):
            parts = [
                shape.text.strip()
                for shape in slide.shapes
                if getattr(shape, "has_text_frame", False)
                and shape.text.strip()
            ]

            if parts:
                chunks.append(
                    f"Slide {number}\n" + "\n".join(parts)
                )

        return "\n\n".join(chunks)

    if ext in {".txt", ".md"}:
        return data.decode("utf-8-sig", errors="replace")

    raise HTTPException(
        status_code=400,
        detail="Unsupported file type. Upload PDF, PPTX, TXT, or MD."
    )


# Connect to Gemini
def llm_client():
    key = os.getenv("GEMINI_API_KEY", "").strip()

    if not key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API is not configured. Add GEMINI_API_KEY to backend/.env"
        )

    return genai.Client(api_key=key)


# Send prompts to Gemini
def ask_llm(system_prompt: str, user_prompt: str) -> str:
    client = llm_client()

    try:
        response = client.models.generate_content(
            model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.3
            )
        )

        return response.text or "No response was generated."

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini API error: {str(exc)}"
        )


# Request models
class SummaryRequest(BaseModel):
    text: str


class ChatRequest(BaseModel):
    text: str
    question: str


# Health check
@app.get("/api/health")
def health():
    return {"status": "ok"}


# Upload and extract document
@app.post("/api/extract")
async def upload_document(file: UploadFile = File(...)):
    filename = file.filename or "document"
    ext = os.path.splitext(filename.lower())[1]

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Supported formats: PDF, PPTX, TXT, MD."
        )

    data = await file.read()

    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File is too large. Maximum size is 20 MB."
        )

    try:
        text = extract_text(filename, data)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Could not read this file: {exc}"
        )

    if not text.strip():
        raise HTTPException(
            status_code=422,
            detail="No readable text found. The PDF may be scanned; OCR is not included."
        )

    return {
        "filename": filename,
        "text": text[:MAX_TEXT_CHARS],
        "truncated": len(text) > MAX_TEXT_CHARS,
        "characters": len(text),
    }


# Summarize document
@app.post("/api/summarize")
def summarize(request: SummaryRequest):
    if not request.text.strip():
        raise HTTPException(
            status_code=400,
            detail="No document text was provided."
        )

    content = request.text[:MAX_TEXT_CHARS]

    result = ask_llm(
        "You are a careful study assistant. Summarize documents accurately. "
        "Do not invent facts. Use clear headings, concise bullet points, "
        "key takeaways, and important terms.",

        "Create a useful study summary of this document:\n\n" + content,
    )

    return {"summary": result}


# Chat with document
@app.post("/api/chat")
def chat(request: ChatRequest):
    if not request.text.strip() or not request.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Document text and a question are required."
        )

    result = ask_llm(
        "Answer questions using only the supplied document. "
        "If the answer is not in the document, say that clearly. "
        "Explain in student-friendly language and do not fabricate citations.",

        f"DOCUMENT:\n{request.text[:MAX_TEXT_CHARS]}\n\n"
        f"QUESTION:\n{request.question}",
    )

    return {"answer": result}
