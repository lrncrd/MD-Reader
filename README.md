# MD Reader

![MD Reader Logo](logo.png)

MD Reader is a lightweight, modern web-based application for reading and annotating HTML and Markdown files. It provides a distraction-free environment with customizable aesthetics and powerful annotation tools.

> [!IMPORTANT]
> **This application is currently under active development.** Features, UI, and functionality are subject to change.


## Features

-   **File Support**: Seamlessly render and read `.md` (Markdown) and `.html` files.
-   **Annotation System**:
    -   **Highlighting**: color-code important text (Yellow, Green, Blue, Red).
    -   **Formatting**: Underline and Strikethrough.
    -   **Notes**: Add comments to specific text selections.
    -   **Export**: Save your annotations to a JSON file.
-   **Customizable Appearance**:
    -   **Themes**: Toggle between Light and Dark modes.
    -   **Typography**: Choose from Sans-serif, Serif, or Monospace fonts and adjust font size.
    -   **Backgrounds**: Select from Solid, Notebook, Dots, or Grid formatting backgrounds.
-   **Navigation**:
    -   **Minimap**: Visual indicators for annotations along the scrollbar.
    -   **Search**: Built-in search functionality to find text within documents.
    -   **Recent Files**: Quickly access previously opened documents.

## Installation

1.  **Clone the repository** (or download the source code).
2.  **Create a virtual environment** (optional but recommended):
    ```bash
    python -m venv venv
    # Windows
    .\venv\Scripts\activate
    # macOS/Linux
    source venv/bin/activate
    ```
3.  **Install dependencies**:
    ```bash
    pip install fastapi uvicorn markdown
    ```

## Usage

1.  **Start the server**:
    ```bash
    python app.py
    ```
    Or using uvicorn directly:
    ```bash
    uvicorn main:app --reload
    ```
2.  **Open the application**:
    Navigate to `http://localhost:8000` in your web browser.

3.  **Start Reading**:
    -   Upload a file using the "Upload File" button.
    -   Select a file from the "Recent Files" list in the sidebar.

## Project Structure

-   `app.py` / `main.py`: FastAPI backend entry points.
-   `static/`: Contains frontend assets (HTML, CSS, JS).
-   `annotations.json`: Stores annotations locally (if configured).
-   `recents.json`: Tracks recently opened files.
