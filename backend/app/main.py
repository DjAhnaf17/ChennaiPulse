"""Local ASGI entrypoint for the same FastAPI app served on Vercel."""
from frontend.api.pilot import app

__all__ = ["app"]
