import uvicorn
import os

if __name__ == "__main__":
    print("Starting MD Reader...")
    print("Open http://localhost:8000 in your browser.")
    # Run the application
    # We use "main:app" string to enable reload support
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
