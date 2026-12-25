# React + Flask chatbot (gemini-3.5-flash-lite)

Needs Python 3.10+, Node 18+ and a Gemini API key from Google AI Studio.

## Backend (terminal 1)
    cd backend
    python -m venv venv
    venv\Scripts\activate        # macOS/Linux: source venv/bin/activate
    pip install -r requirements.txt
    copy .env.example .env       # macOS/Linux: cp .env.example .env
    # put your key in .env
    python app.py

## Frontend (terminal 2)
    cd frontend
    npm install
    npm run dev

Open http://localhost:5173
