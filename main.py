import os
import json
from enum import Enum
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, Body, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import shutil
import markdown

app = FastAPI()

# Enable CORS just in case, though we act as origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

WORKSPACE_DIR = os.path.dirname(os.path.abspath(__file__))
ANNOTATIONS_FILE = os.path.join(WORKSPACE_DIR, "annotations.json")

def load_annotations():
    if not os.path.exists(ANNOTATIONS_FILE):
        return {}
    try:
        with open(ANNOTATIONS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except:
        return {}

def save_annotations(data):
    with open(ANNOTATIONS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

RECENTS_FILE = os.path.join(WORKSPACE_DIR, "recents.json")

def load_recents():
    if not os.path.exists(RECENTS_FILE):
        return None # Return None to indicate initialization needed
    try:
        with open(RECENTS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except:
        return []

def save_recents(data):
    with open(RECENTS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

def ensure_recents_initialized():
    recents = load_recents()
    if recents is None:
        # Initial population: Scan directory
        recents = []
        for f in os.listdir(WORKSPACE_DIR):
            if os.path.isfile(os.path.join(WORKSPACE_DIR, f)):
                if f.lower().endswith(('.html', '.md')):
                    recents.append(f)
        save_recents(recents)
    return recents

@app.get("/api/files")
async def list_files():
    recents = ensure_recents_initialized()
    # verify they still exist? Optional, but good practice.
    # For now, just return the list.
    return {"files": recents}

@app.delete("/api/recent/{filename}")
async def remove_recent(filename: str):
    recents = ensure_recents_initialized()
    if filename in recents:
        recents.remove(filename)
        save_recents(recents)
    return {"status": "ok"}

@app.get("/api/content/{filename}")
async def get_content(filename: str):
    file_path = os.path.join(WORKSPACE_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()
    
    if filename.lower().endswith(".md"):
        # Render markdown
        html_content = markdown.markdown(content, extensions=['fenced_code', 'tables'])
        # Wrap it in a simple container style so it looks okay on its own
        return {"type": "markdown", "content": html_content, "raw": content}
    else:
        return {"type": "html", "content": content}

@app.get("/api/annotations/{filename}")
async def get_annotations(filename: str):
    data = load_annotations()
    return data.get(filename, [])

@app.post("/api/annotations/{filename}")
async def post_annotations(filename: str, annotations: List[Dict[Any, Any]] = Body(...)):
    data = load_annotations()
    data[filename] = annotations
    save_annotations(data)
    return {"status": "ok"}

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(('.html', '.md')):
        raise HTTPException(status_code=400, detail="Only .html and .md files are allowed")
    
    file_path = os.path.join(WORKSPACE_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Add to recents
    recents = ensure_recents_initialized()
    if file.filename not in recents:
        recents.append(file.filename)
        save_recents(recents)
    
    return {"filename": file.filename}

# Handle Local Images and Static Files
from fastapi.responses import FileResponse

@app.get("/{file_path:path}")
async def serve_static_or_media(file_path: str):
    # 1. Root / Index
    if file_path == "" or file_path == "index.html":
        return FileResponse(os.path.join("static", "index.html"))

    # 2. Check 'static' folder (CSS, JS, App assets)
    # The file_path comes in as "css/style.css"
    static_full_path = os.path.join(WORKSPACE_DIR, "static", file_path)
    if os.path.exists(static_full_path) and os.path.isfile(static_full_path):
        return FileResponse(static_full_path)

    # 3. Check Workspace for Media Files (User images in markdown)
    # Only allow specific extensions for security
    allowed_media = ('.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp')
    if file_path.lower().endswith(allowed_media):
        media_full_path = os.path.join(WORKSPACE_DIR, file_path)
        if os.path.exists(media_full_path) and os.path.isfile(media_full_path):
            return FileResponse(media_full_path)

    # 4. Not found
    # Try to return index.html for client-side routing? No, this is simple app.
    raise HTTPException(status_code=404, detail="File not found")

