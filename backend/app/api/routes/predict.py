import time
from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ExplainabilityData,
    WordScore,
)
from app.services.scraper import fetch_article_content
from app.services.predictor import predict_fake_news
from app.services.transformer_explainer import get_transformer_lime_explanation
from app.services.source_evaluator import evaluate_source
from app.api.routes.history import read_db

router = APIRouter(prefix="/api/v1", tags=["Phân tích tin tức"])


def _truncate_by_words(text: str, max_chars: int) -> str:
    """Cắt text theo ranh giới từ, tránh cắt giữa từ gây nhiễu LIME."""
    if len(text) <= max_chars:
        return text
    truncated = text[:max_chars]
    last_space = truncated.rfind(" ")
    return truncated[:last_space] if last_space > 0 else truncated


def _find_cached_by_url(url: str) -> dict | None:
    """Tìm bản ghi đã phân tích trùng URL trong lịch sử DB."""
    records = read_db()
    url_norm = url.strip().rstrip("/")
    for record in records:
        stored_url = (record.get("source_url") or "").strip().rstrip("/")
        if stored_url and stored_url == url_norm:
            return record
    return None


def _find_cached_by_content(title: str, text: str) -> dict | None:
    """Tìm bản ghi đã phân tích trùng cả title và text trong lịch sử DB."""
    records = read_db()
    title_norm = title.strip()
    text_norm = text.strip()
    for record in records:
        if (
            record.get("crawled_title", "").strip() == title_norm
            and record.get("crawled_text", "").strip() == text_norm
        ):
            return record
    return None


def _build_cached_response(cached: dict, start_time: float) -> AnalyzeResponse:
    """Tạo AnalyzeResponse từ bản ghi cache trong DB."""
    explainability = None
    if cached.get("explainability"):
        explainability = ExplainabilityData(
            top_words=[WordScore(**w) for w in cached["explainability"]["top_words"]],
            method=cached["explainability"]["method"],
        )
    elapsed_time = round(time.time() - start_time, 2)
    return AnalyzeResponse(
        language=cached.get("language"),
        fake_probability=cached["fake_probability"],
        real_probability=cached["real_probability"],
        label=cached["label"],
        credibility_score=cached.get("credibility_score"),
        metadata_extracted=cached.get("metadata_extracted"),
        model_scores=cached.get("model_scores"),
        crawled_title=cached.get("crawled_title", ""),
        crawled_text=cached.get("crawled_text", ""),
        source_url=cached.get("source_url", ""),
        explainability=explainability,
        elapsed_time=elapsed_time,
    )


@router.post("/predict", response_model=AnalyzeResponse)
def predict_news(request: AnalyzeRequest):
    start_time = time.time()
    """
    Endpoint phân tích bài viết tin tức.
    Nhận URL hoặc nội dung thô, trả về xác suất tin giả/thật
    cùng metadata và điểm từng mô hình trong ensemble.
    """

    if not request.url and not request.content:
        raise HTTPException(
            status_code=400, detail="Vui lòng nhập URL hoặc nội dung bài viết."
        )

    title_raw = ""
    text_raw = ""
    url_str = ""

    if request.url:
        url_str = str(request.url)

        # Cache theo URL: kiểm tra trước khi crawl để tiết kiệm thời gian
        cached = _find_cached_by_url(url_str)
        if cached:
            print(
                f"[Cache URL] Tìm thấy bản ghi trùng URL (id={cached.get('id')}), bỏ qua crawl + inference."
            )
            return _build_cached_response(cached, start_time)

        # Crawl từ URL
        try:
            title_raw, text_raw = fetch_article_content(url_str)
            if not text_raw.strip():
                raise HTTPException(
                    status_code=400,
                    detail="Hệ thống không tìm thấy văn bản nào tại URL này.",
                )
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=str(e))
    else:
        # Nhập thủ công
        title_raw = request.title or ""
        text_raw = request.content or ""

    # Giới hạn nội dung tối đa 200 từ cho model prediction và LIME
    full_text = text_raw
    if text_raw:
        words = text_raw.split()
        if len(words) > 500:
            text_raw = " ".join(words[:500])

    # Cache theo nội dung: kiểm tra title + text trùng khớp
    cached = _find_cached_by_content(title_raw, text_raw)
    if cached:
        print(
            f"[Cache Content] Tìm thấy bản ghi trùng nội dung (id={cached.get('id')}), bỏ qua inference."
        )
        return _build_cached_response(cached, start_time)

    # Gọi các mô hình để dự đoán
    try:
        prediction = predict_fake_news(text=text_raw, title=title_raw, url=url_str)
    except Exception as e:
        import traceback

        raise HTTPException(
            status_code=500, detail=f"Lỗi dự đoán: {str(e)}\n\n{traceback.format_exc()}"
        )

    # Đánh giá nguồn tin từ text GỐC (chưa cắt) để không mất phần "Theo: ..." ở cuối bài
    source_info = evaluate_source(url_str, full_text)
    credibility_score = source_info["score"]

    # Đưa thêm thông tin chi tiết nguồn tin vào metadata để frontend hiển thị
    meta_extracted = prediction.get("metadata_extracted", {})
    if meta_extracted is None:
        meta_extracted = {}
    meta_extracted.update(
        {
            "domain": source_info["domain"],
            "source_name": source_info["name"],
            "source_type": source_info["type"],
            "source_description": source_info["description"],
        }
    )

    # Chạy Transformer-LIME để lấy dữ liệu explainability (BERT/PhoBERT)
    LIME_MAX_CHARS = 1200
    LIME_NUM_SAMPLES = 300

    explainability = None
    try:
        language = prediction["language"]

        # Cả tiếng Việt lẫn tiếng Anh đều dùng processed text (đã tiền xử lý)
        # để nhất quán với text mà model nhận khi dự đoán chính.
        lime_title = _truncate_by_words(
            prediction.get("processed_title", title_raw), LIME_MAX_CHARS
        )
        lime_text = _truncate_by_words(
            prediction.get("processed_text", text_raw), LIME_MAX_CHARS
        )

        raw_words = get_transformer_lime_explanation(
            title=lime_title,
            text=lime_text,
            language=language,
            top_k=15,
            num_samples=LIME_NUM_SAMPLES,
            target_class=0,
        )

        if raw_words:
            lime_method = "lime_phobert" if language == "vi" else "lime_bert"
            explainability = ExplainabilityData(
                top_words=[WordScore(**w) for w in raw_words],
                method=lime_method,
            )
    except Exception as ex:
        import traceback

        print(f"[Transformer-LIME] Lỗi: {ex}\n{traceback.format_exc()}")

    elapsed_time = round(time.time() - start_time, 2)

    # Tạo object response
    response = AnalyzeResponse(
        language=prediction["language"],
        fake_probability=prediction["fake_probability"],
        real_probability=prediction["real_probability"],
        label="FAKE" if prediction["fake_probability"] >= 0.5 else "REAL",
        credibility_score=credibility_score,
        metadata_extracted=meta_extracted,
        model_scores=prediction["model_scores"],
        crawled_title=title_raw,
        crawled_text=text_raw,
        source_url=url_str or None,
        explainability=explainability,
        elapsed_time=elapsed_time,
    )

    # In kết quả ra terminal
    print("\n" + "=" * 50)
    print("KẾT QUẢ TRẢ VỀ:")
    import json

    print(json.dumps(response.model_dump(), indent=2, ensure_ascii=False))
    print("=" * 50 + "\n")

    return response
