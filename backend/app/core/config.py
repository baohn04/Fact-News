from pydantic_settings import BaseSettings
import os


class Settings(BaseSettings):
    # Thông tin ứng dụng
    APP_NAME: str = "Fake News Detection System"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # Đường dẫn thư mục gốc của project (backend/)
    BASE_DIR: str = os.path.dirname(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    )

    BERT_MODELS_DIR: str = os.path.join(BASE_DIR, "models", "huggingface-bert")

    PHOBERT_MODELS_DIR: str = os.path.join(BASE_DIR, "models", "huggingface-phobert")

    # CORS
    ALLOWED_ORIGINS: list[str] = ["*"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
