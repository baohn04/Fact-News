import warnings
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from app.core.config import settings

# ─── Cấu hình ────────────────────────────────────────────────────────────────
MODEL_DIR = settings.BERT_MODELS_DIR
MAX_LENGTH = 256
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

ID2LABEL = {0: "FAKE", 1: "REAL"}

# ─── Load model lúc khởi động server ─────────────────────────────────────────
print(f"[BERT] Đang tải model từ {MODEL_DIR} (device={DEVICE})...")
try:
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        _tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR, local_files_only=True)
        _model = AutoModelForSequenceClassification.from_pretrained(
            MODEL_DIR, local_files_only=True
        )
        _model.to(DEVICE)
        _model.eval()  # Tắt dropout, chỉ dùng inference
    print("[BERT] Tải model thành công!")
except Exception as e:
    _tokenizer = None
    _model = None
    print(f"[BERT] Lỗi tải model: {e}")


def get_model_components() -> tuple:
    """Trả về (model, tokenizer, device) để explainer sử dụng."""
    return _model, _tokenizer, DEVICE


def predict(transformer_title: str, transformer_text: str) -> dict:
    """
    Nhận title và text đã được tiền xử lý cho BERT (tiếng Anh).
    Input vào đây phải là output của preprocessor.clean_for_bert().

    Trả về dict gồm:
      - fake_probability (float): xác suất tin giả [0, 1]
      - real_probability (float): xác suất tin thật [0, 1]
    """
    if _model is None or _tokenizer is None:
        raise RuntimeError("[BERT] Model chưa được tải.")

    # Nối title + text; nếu có cả hai thì BERT nhận dạng như 2 segments
    if transformer_title.strip():
        encoding = _tokenizer(
            transformer_title,
            transformer_text,
            max_length=MAX_LENGTH,
            truncation=True,
            padding="max_length",
            return_tensors="pt",
        )
    else:
        encoding = _tokenizer(
            transformer_text,
            max_length=MAX_LENGTH,
            truncation=True,
            padding="max_length",
            return_tensors="pt",
        )

    # Chuyển tensor sang đúng device
    input_ids = encoding["input_ids"].to(DEVICE)
    attention_mask = encoding["attention_mask"].to(DEVICE)
    token_type_ids = encoding.get("token_type_ids")
    if token_type_ids is not None:
        token_type_ids = token_type_ids.to(DEVICE)

    # Inference — không tính gradient để tiết kiệm bộ nhớ
    with torch.no_grad():
        outputs = _model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            token_type_ids=token_type_ids,
        )

    # Chuyển logits → xác suất bằng softmax (Áp dụng Temperature Scaling để làm mềm xác suất)
    TEMPERATURE = 5.0
    logits = outputs.logits
    probs = torch.softmax(logits / TEMPERATURE, dim=-1)[0]

    # Debug: xem giá trị raw để kiểm tra
    print(f"[BERT] raw logits : {logits[0].tolist()}")
    print(f"[BERT] scaled probs: {probs.tolist()}")

    # ID2LABEL: 0 = FAKE, 1 = REAL
    fake_prob = float(probs[0].item())
    real_prob = float(probs[1].item())

    return {
        "fake_probability": round(fake_prob, 6),
        "real_probability": round(real_prob, 6),
    }
