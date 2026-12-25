import os

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from google import genai
from google.genai import types

load_dotenv()
app = Flask(__name__, static_folder="../frontend/dist", static_url_path="")


@app.get("/")
def index():
    return app.send_static_file("index.html")

client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
MODEL = "gemini-3.5-flash-lite"
SYSTEM_PROMPT = "You are a helpful, concise assistant."


@app.post("/api/chat")
def chat():
    messages = (request.get_json(silent=True) or {}).get("messages", [])
    if not messages or messages[-1].get("role") != "user" or not messages[-1].get("text", "").strip():
        return jsonify(error="Send a non-empty user message."), 400

    # The API is stateless, so send recent history each time (starting on a user turn)
    contents = [
        types.Content(role=m["role"], parts=[types.Part(text=m["text"])])
        for m in messages[-21:]
    ]
    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=contents,
            config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT),
        )
    except Exception:
        app.logger.exception("Gemini request failed")
        return jsonify(error="Gemini request failed. Check the Flask terminal."), 502
    return jsonify(reply=response.text or "No reply was returned.")


if __name__ == "__main__":
    app.run(port=5000, debug=True)
