"""Internal Piper service. Vietnamese VAIS1000 voice, dataset CC BY 4.0.
https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD
"""
import io
import wave
from http.server import BaseHTTPRequestHandler, HTTPServer

from piper import PiperVoice

voice = PiperVoice.load("vi_VN-vais1000-medium.onnx")


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        if self.path != "/speech" or not 0 < length <= 6000:
            return self.send_error(400)
        try:
            text = self.rfile.read(length).decode("utf-8").strip()
            if not text:
                return self.send_error(400)
            audio = io.BytesIO()
            with wave.open(audio, "wb") as output:
                voice.synthesize_wav(text, output)
        except Exception as error:
            print(type(error).__name__)
            return self.send_error(500)
        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(audio.tell()))
        self.end_headers()
        self.wfile.write(audio.getvalue())


HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
