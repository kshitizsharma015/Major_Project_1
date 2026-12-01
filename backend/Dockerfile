FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for Pillow / image processing
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Hugging Face Spaces runs as non-root user 1000; ensure data & uploads are writable
RUN mkdir -p /app/data /app/uploads && chmod -R 777 /app/data /app/uploads

EXPOSE 7860

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
