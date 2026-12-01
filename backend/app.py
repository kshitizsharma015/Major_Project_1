"""
Hugging Face Spaces (Gradio SDK - Free Tier) entrypoint.
Mounts a lightweight Gradio status UI onto the TrustLens AI FastAPI app
so all /api/* and /uploads/* routes run on the Space's assigned port.
"""
import os
import gradio as gr
import uvicorn
from main import app

with gr.Blocks(title="TrustLens AI Backend") as demo:
    gr.Markdown(
        "# TrustLens AI — Backend API\n"
        "FastAPI + Gemini Vision backend is running.\n\n"
        "- Health check: `/health`\n"
        "- API docs: `/docs`"
    )

app = gr.mount_gradio_app(app, demo, path="/")

if __name__ == "__main__":
    port = int(os.getenv("PORT") or os.getenv("GRADIO_SERVER_PORT") or 7860)
    print(f"Starting TrustLens AI on 0.0.0.0:{port} (PORT={os.getenv('PORT')}, GRADIO_SERVER_PORT={os.getenv('GRADIO_SERVER_PORT')})")
    uvicorn.run(app, host="0.0.0.0", port=port)
