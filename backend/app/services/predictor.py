from langdetect import detect, LangDetectException

from app.services.preprocessor import preprocessor
from app.services import bert_model
from app.services import phobert_model


def detect_language(text: str) -> str:
    """
    Phát hiện ngôn ngữ của văn bản.
    Trả về: 'vi' hoặc 'en'
    """
    try:
        lang = detect(text[:500])
        return lang if lang in ("vi", "en") else "en"
    except LangDetectException:
        return "en"


def predict_fake_news(text: str, title: str = "", url: str = "") -> dict:
    """
    - Tiếng Việt → PhoBERT
    - Tiếng Anh  → BERT
    """
    # Tiền xử lý
    processed = preprocessor.process(title=title, text=text, url=url)

    # Nhận dạng ngôn ngữ
    sample = (title + " " + text).strip()
    language = detect_language(sample)

    if language == "vi":
        # ── Luồng Tiếng Việt ─────────────────────────────────────────────
        result = phobert_model.predict(
            vi_title=processed["vi_title"],
            vi_text=processed["vi_text"],
        )
        return {
            "language": "vi",
            "fake_probability": result["fake_probability"],
            "real_probability": result["real_probability"],
            "metadata_extracted": processed["metadata"],
            "model_scores": {"phobert": result},
            # Text đã được phân tầch từ (VnCoreNLP) — LIME dùng lại để tránh gọi VnCoreNLP 150 lần
            "processed_title": processed["vi_title"],
            "processed_text": processed["vi_text"],
        }

    # ── Luồng Tiếng Anh ──────────────────────────────────────────────────
    result = bert_model.predict(
        transformer_title=processed["transformer_title"],
        transformer_text=processed["transformer_text"],
    )
    return {
        "language": "en",
        "fake_probability": result["fake_probability"],
        "real_probability": result["real_probability"],
        "metadata_extracted": processed["metadata"],
        "model_scores": {"bert": result},
        # Text đã clean (contractions, mask…) — LIME dùng lại
        "processed_title": processed["transformer_title"],
        "processed_text": processed["transformer_text"],
    }
