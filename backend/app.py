"""
Hugging Face Spaces (Gradio SDK - Free Tier) entrypoint.
Mounts a lightweight Gradio status UI onto the TrustLens AI FastAPI app
so all /api/* and /uploads/* routes run on port 7860 for free.
"""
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
    uvicorn.run(app, host="0.0.0.0", port=7860)
