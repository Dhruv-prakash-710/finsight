import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PYTHON_PORT: int = int(os.getenv("PYTHON_PORT", "8000"))
    ANALYTICS_INTERNAL_API_KEY: str = os.getenv(
        "ANALYTICS_INTERNAL_API_KEY", "finsight_internal_analytics_key_change_me"
    )
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")

settings = Settings()
