FROM python:3.11-slim
WORKDIR /voice
RUN pip install --no-cache-dir piper-tts==1.3.0
COPY models/ ./
RUN if [ ! -s vi_VN-vais1000-medium.onnx ] || [ ! -s vi_VN-vais1000-medium.onnx.json ]; then python -m piper.download_voices vi_VN-vais1000-medium; fi
COPY server.py .
USER nobody
CMD ["python", "-u", "server.py"]
