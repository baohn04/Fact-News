"""
Transformer LIME Explainability
==================================
Dùng BERT (tiếng Anh) hoặc PhoBERT (tiếng Việt) — cùng model với inference chính —
để chạy LIME giải thích dự đoán.

Cách hoạt động:
  - LIME tạo ra nhiều biến thể (perturbation) của văn bản gốc bằng cách bỏ ngẫu nhiên
    một số từ, sau đó gọi model predict trên các biến thể đó.
  - Từ kết quả, LIME xây dựng mô hình tuyến tính cục bộ để xác định từ nào ảnh hưởng
    nhiều nhất đến dự đoán FAKE.

Thiết kế:
  - predict_fn giữ cấu trúc (title, text) 2 segments giống lúc train.
    Title được giữ cố định, LIME chỉ perturb phần text → kết quả nhất quán
    với dự đoán chính của model.
  - Xử lý batch (batch_size=16) để tận dụng GPU nếu có.
"""

from __future__ import annotations

import numpy as np
import torch
from lime.lime_text import LimeTextExplainer
from stopwordsiso import stopwords as _iso_stopwords

from app.services import bert_model, phobert_model

# Stopwords để lọc các từ không có nghĩa
_STOPWORDS: set[str] = _iso_stopwords(["vi", "en"])


def _is_stopword(word: str) -> bool:
    return word.lower().strip() in _STOPWORDS or len(word.strip()) <= 1


# Factory tạo predict_fn cho LIME
# predict_fn nhận title cố định qua closure, LIME chỉ perturb text.
# Tokenizer nhận (title, text_variant) như 2 segments


def _make_bert_predict_fn(fixed_title: str):
    """Tạo predict_fn cho BERT với title cố định."""
    model, tokenizer, device = bert_model.get_model_components()
    if model is None or tokenizer is None:
        raise RuntimeError("[BERT-LIME] Model chưa được tải.")

    def predict_fn(text_variants: list[str]) -> np.ndarray:
        BATCH_SIZE = 16
        all_probs = []

        for i in range(0, len(text_variants), BATCH_SIZE):
            batch = text_variants[i : i + BATCH_SIZE]

            if fixed_title.strip():
                encoding = tokenizer(
                    [fixed_title] * len(batch),
                    batch,
                    max_length=bert_model.MAX_LENGTH,
                    truncation=True,
                    padding=True,
                    return_tensors="pt",
                )
            else:
                encoding = tokenizer(
                    batch,
                    max_length=bert_model.MAX_LENGTH,
                    truncation=True,
                    padding=True,
                    return_tensors="pt",
                )

            input_ids = encoding["input_ids"].to(device)
            attention_mask = encoding["attention_mask"].to(device)

            with torch.inference_mode():
                outputs = model(input_ids=input_ids, attention_mask=attention_mask)

            probs = torch.softmax(outputs.logits, dim=-1).cpu().numpy()
            all_probs.append(probs)

        return np.concatenate(all_probs, axis=0)  # (n, 2)

    return predict_fn


def _make_phobert_predict_fn(fixed_title: str):
    """Tạo predict_fn cho PhoBERT với title cố định."""
    model, tokenizer, device = phobert_model.get_model_components()
    if model is None or tokenizer is None:
        raise RuntimeError("[PhoBERT-LIME] Model chưa được tải.")

    def predict_fn(text_variants: list[str]) -> np.ndarray:
        BATCH_SIZE = 16
        all_probs = []

        for i in range(0, len(text_variants), BATCH_SIZE):
            batch = text_variants[i : i + BATCH_SIZE]

            if fixed_title.strip():
                encoding = tokenizer(
                    [fixed_title] * len(batch),
                    batch,
                    max_length=phobert_model.MAX_LENGTH,
                    truncation=True,
                    padding=True,
                    return_tensors="pt",
                )
            else:
                encoding = tokenizer(
                    batch,
                    max_length=phobert_model.MAX_LENGTH,
                    truncation=True,
                    padding=True,
                    return_tensors="pt",
                )

            input_ids = encoding["input_ids"].to(device)
            attention_mask = encoding["attention_mask"].to(device)

            with torch.inference_mode():
                outputs = model(input_ids=input_ids, attention_mask=attention_mask)

            probs = torch.softmax(outputs.logits, dim=-1).cpu().numpy()
            all_probs.append(probs)

        return np.concatenate(all_probs, axis=0)  # (n, 2)

    return predict_fn


# Hàm chính: LIME explanation
def get_transformer_lime_explanation(
    title: str,
    text: str,
    language: str = "vi",
    top_k: int = 25,
    num_samples: int = 300,
    target_class: int = 0,
) -> list[dict]:
    """
    LIME explanation dùng BERT (en) hoặc PhoBERT (vi).

    Title được giữ cố định, LIME chỉ perturb phần text.
    predict_fn tokenize (title, text_variant) như 2 segments — giống lúc train.

    Args:
        title:        Tiêu đề bài viết (giữ cố định, không bị LIME perturb).
        text:         Nội dung bài viết (LIME perturb phần này).
        language:     "vi" hoặc "en".
        top_k:        Số từ quan trọng trả về.
        num_samples:  Số biến thể LIME tạo ra.
        target_class: 0 = giải thích cho class FAKE.

    Returns:
        List[{"word": str, "score": float [0-1]}] giảm dần theo score.
    """
    if not text.strip():
        return []

    # Tạo predict_fn với title cố định
    if language == "vi":
        predict_fn = _make_phobert_predict_fn(fixed_title=title)
        model_name = "PhoBERT"
    else:
        predict_fn = _make_bert_predict_fn(fixed_title=title)
        model_name = "BERT"

    # Chạy LIME chỉ trên phần text
    print(f"[{model_name}-LIME] num_samples={num_samples}, text_len={len(text)}")
    explainer = LimeTextExplainer(class_names=["FAKE", "REAL"], random_state=42)
    explanation = explainer.explain_instance(
        text,
        predict_fn,
        num_features=top_k * 3,  # Lấy nhiều hơn để lọc stopwords
        num_samples=num_samples,
        labels=(target_class,),
    )

    # Xử lý kết quả
    raw_scores: list[tuple[str, float]] = explanation.as_list(label=target_class)

    result: list[dict] = []
    seen: set[str] = set()

    for word_raw, score in raw_scores:
        if score <= 0:
            continue
        # VN: "học_sinh" → "học sinh" để match và highlight trong crawled_text
        word = word_raw.replace("_", " ").strip()
        if _is_stopword(word) or len(word) < 2:
            continue
        key = word.lower()
        if key in seen:
            continue
        seen.add(key)
        result.append({"word": word, "score": score})

    # Fallback: nếu không có điểm dương, lấy tuyệt đối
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

    # Normalize [0, 1]
    if result:
        max_score = max(w["score"] for w in result)
        if max_score > 0:
            for w in result:
                w["score"] = round(w["score"] / max_score, 4)

    result.sort(key=lambda x: x["score"], reverse=True)
    print(f"[{model_name}-LIME] Xong. Top: {[w['word'] for w in result[:5]]}")
    return result[:top_k]
