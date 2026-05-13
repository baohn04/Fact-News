import warnings
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from app.core.config import settings

# ─── Cấu hình ────────────────────────────────────────────────────────────────
MODEL_DIR = settings.PHOBERT_MODELS_DIR
MAX_LENGTH = 256       # max_position_embeddings = 258, trừ 2 token đặc biệt [CLS][SEP]
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# Ánh xạ nhãn từ config.json: 0 = FAKE, 1 = TRUE
ID2LABEL = {0: "FAKE", 1: "TRUE"}

# ─── Load model lúc khởi động server ─────────────────────────────────────────
print(f"[PhoBERT] Đang tải model từ {MODEL_DIR} (device={DEVICE})...")
try:
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        _tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR, local_files_only=True)
        _model = AutoModelForSequenceClassification.from_pretrained(
            MODEL_DIR, local_files_only=True
        )
        _model.to(DEVICE)
        _model.eval()  # Tắt dropout, chỉ dùng inference
    print("[PhoBERT] Tải model thành công!")
except Exception as e:
    _tokenizer = None
    _model = None
    print(f"[PhoBERT] Lỗi tải model: {e}")


def get_model_components() -> tuple:
    """Trả về (model, tokenizer, device) để explainer sử dụng."""
    return _model, _tokenizer, DEVICE


def predict(vi_title: str, vi_text: str) -> dict:
    """
    Nhận title và text đã được tách từ tiếng Việt (bởi VnCoreNLP).
    Input vào đây phải là output của preprocessor.clean_for_phobert().

    Trả về dict gồm:
      - fake_probability (float): xác suất tin giả [0, 1]
      - real_probability (float): xác suất tin thật [0, 1]
    """
    if _model is None or _tokenizer is None:
        raise RuntimeError("[PhoBERT] Model chưa được tải.")

    # Nối title + text; nếu có cả hai thì PhoBERT nhận dạng như 2 segments
    if vi_title.strip():
        # Dùng cặp (title, text) — tokenizer sẽ tự chèn [SEP] phân tách
        encoding = _tokenizer(
            vi_title,
            vi_text,
            max_length=MAX_LENGTH,
            truncation=True,
            padding="max_length",
            return_tensors="pt",
        )
    else:
        encoding = _tokenizer(
            vi_text,
            max_length=MAX_LENGTH,
            truncation=True,
            padding="max_length",
            return_tensors="pt",
        )

    # Chuyển tensor sang đúng device
    input_ids = encoding["input_ids"].to(DEVICE)
    attention_mask = encoding["attention_mask"].to(DEVICE)

    # Inference — không tính gradient để tiết kiệm bộ nhớ
    with torch.no_grad():
        outputs = _model(input_ids=input_ids, attention_mask=attention_mask)

    # Chuyển logits → xác suất bằng softmax (Áp dụng Temperature Scaling để làm mềm xác suất)
    TEMPERATURE = 5.0
    logits = outputs.logits
    probs = torch.softmax(logits / TEMPERATURE, dim=-1)[0]

    # Debug: xem giá trị raw để kiểm tra
    print(f"[PhoBERT] raw logits : {logits[0].tolist()}")
    print(f"[PhoBERT] scaled probs: {probs.tolist()}")

    # ID2LABEL: 0 = FAKE, 1 = TRUE
    fake_prob = float(probs[0].item())
    real_prob = float(probs[1].item())

    return {
        "fake_probability": round(fake_prob, 6),
        "real_probability": round(real_prob, 6),
    }
