from __future__ import annotations

import numpy as np
import torch
from lime.lime_text import LimeTextExplainer
from stopwordsiso import stopwords as _iso_stopwords

# Lazy-load stopwords một lần duy nhất khi server khởi động
_STOPWORDS: set[str] = _iso_stopwords(["vi", "en"])


def _is_stopword(word: str) -> bool:
    """Kiểm tra từ có phải stopword không (tiếng Anh hoặc tiếng Việt)."""
    return word.lower().strip() in _STOPWORDS or len(word.strip()) <= 1


def get_lime_explanation(
    title: str,
    text: str,
    model,
    tokenizer,
    target_class: int = 0,  # 0 = FAKE
    max_length: int = 256,
    device: str = "cpu",
    top_k: int = 15,
    num_samples: int = 150,
    temperature: float = 5.0,
) -> list[dict]:
    """
    LIME explanation cho BERT / PhoBERT.

    Args:
        title:        Tiêu đề đã qua preprocessor (vi_title hoặc transformer_title).
        text:         Nội dung đã qua preprocessor (vi_text hoặc transformer_text).
        model:        HuggingFace model.
        tokenizer:    Tokenizer tương ứng.
        target_class: Lớp cần giải thích (0 = FAKE).
        max_length:   Max token length cho model.
        device:       'cpu' hoặc 'cuda'.
        top_k:        Số từ quan trọng nhất trả về.
        num_samples:  Số biến thể LIME (nhiều hơn = chính xác hơn, chậm hơn).
        temperature:  Temperature scaling như khi inference.

    Returns:
        List[{"word": str, "score": float [0-1]}] giảm dần theo score.
        - "word" đã được chuyển từ dạng word-segmented ("lão_hóa") sang
          dạng hiển thị ("lão hóa") để frontend có thể highlight.
    """
    combined = f"{title} {text}".strip() if title.strip() else text
    if not combined.strip():
        return []

    # ── Hàm dự đoán cho LIME (batch inference) ──────────────────────
    BATCH_SIZE = 16

    def predict_fn(texts: list[str]) -> np.ndarray:
        all_probs: list[list[float]] = []
        for i in range(0, len(texts), BATCH_SIZE):
            batch = texts[i : i + BATCH_SIZE]
            encoding = tokenizer(
                batch,
                max_length=max_length,
                truncation=True,
                padding=True,  # Pad tới độ dài dài nhất trong batch
                return_tensors="pt",
            )
            input_ids = encoding["input_ids"].to(device)
            attention_mask = encoding["attention_mask"].to(device)

            with torch.no_grad():
                outputs = model(input_ids=input_ids, attention_mask=attention_mask)

            probs = torch.softmax(outputs.logits / temperature, dim=-1)
            all_probs.extend(probs.tolist())

        return np.array(all_probs)

    # ── Chạy LIME ───────────────────────────────────────────────────
    print(
        f"[LIME] Bắt đầu (num_samples={num_samples}, text_len={len(combined)} ký tự)..."
    )
    explainer = LimeTextExplainer(class_names=["FAKE", "REAL"])
    explanation = explainer.explain_instance(
        combined,
        predict_fn,
        num_features=top_k * 3,  # Lấy nhiều hơn top_k để còn lọc stopwords
        num_samples=num_samples,
        labels=(target_class,),
    )

    # ── Xử lý kết quả ───────────────────────────────────────────────
    raw_scores: list[tuple[str, float]] = explanation.as_list(label=target_class)

    result = []
    seen: set[str] = set()

    for word_raw, score in raw_scores:
        if score <= 0:
            continue
        # Tiếng Việt: "lão_hóa" → "lão hóa" để match văn bản gốc khi highlight
        word = word_raw.replace("_", " ").strip()
        if _is_stopword(word) or len(word) < 2:
            continue
        key = word.lower()
        if key in seen:
            continue
        seen.add(key)
        result.append({"word": word, "score": score})

    # Nếu không có từ dương nào, dùng giá trị tuyệt đối
    if not result:
        for word_raw, score in raw_scores:
            word = word_raw.replace("_", " ").strip()
            if _is_stopword(word) or len(word) < 2:
                continue
            key = word.lower()
            if key in seen:
                continue
            seen.add(key)
            result.append({"word": word, "score": abs(score)})

    # Normalize về [0, 1]
    if result:
        max_score = max(w["score"] for w in result)
        if max_score > 0:
            for w in result:
                w["score"] = round(w["score"] / max_score, 4)

    result.sort(key=lambda x: x["score"], reverse=True)
    print(f"[LIME] Xong. Top từ sau lọc: {[w['word'] for w in result[:5]]}")
    return result[:top_k]
