from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ExplainabilityData,
    WordScore,
)
from app.services.scraper import fetch_article_content
from app.services.predictor import predict_fake_news
from app.services import bert_model, phobert_model
from app.services.explainer import get_lime_explanation

router = APIRouter(prefix="/api/v1", tags=["Phân tích tin tức"])


@router.post("/predict", response_model=AnalyzeResponse)
async def predict_news(request: AnalyzeRequest):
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
        # Crawl từ URL
        try:
            url_str = str(request.url)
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

    # Gọi các mô hình để dự đoán
    try:
        prediction = predict_fake_news(text=text_raw, title=title_raw, url=url_str)
    except Exception as e:
        import traceback

        raise HTTPException(
            status_code=500, detail=f"Lỗi dự đoán: {str(e)}\n\n{traceback.format_exc()}"
        )

    # TODO: Đánh giá độ tin cậy nguồn tin

    # Chạy LIME trong background thread để không chặn event loop
    # Dùng text_raw (văn bản gốc) thay vì processed_text để:
    #   1. Từ LIME trả về match trực tiếp với crawled_text (không cần convert underscore)
    #   2. Kết quả highlight dễ đọc, tự nhiên hơn
    LIME_TIMEOUT_SECONDS = 60
    LIME_MAX_CHARS = 1500    # Ký tự đầu của văn bản gốc gửi vào LIME
    LIME_NUM_SAMPLES = 300   # Nhiều hơn = hồi quy tuyến tính chính xác hơn

    explainability = None
    try:
        import asyncio

        language = prediction["language"]

        if language == "vi":
            # Tiếng Việt: dùng processed_text (VnCoreNLP word-segmented)
            # để LIME tách đúng từ ghép ("lão_hóa" thay vì "lão" + "hóa")
            lime_title = prediction.get("processed_title", title_raw)[:LIME_MAX_CHARS]
            lime_text = prediction.get("processed_text", text_raw)[:LIME_MAX_CHARS]
            model, tokenizer, device = phobert_model.get_model_components()
        else:
            # Tiếng Anh: dùng text_raw, mỗi từ đã là đơn vị riêng
            lime_title = title_raw[:LIME_MAX_CHARS]
            lime_text = text_raw[:LIME_MAX_CHARS]
            model, tokenizer, device = bert_model.get_model_components()

        if model is not None and tokenizer is not None:
            print(
                f"[LIME] Bắt đầu (num_samples={LIME_NUM_SAMPLES}, text_len={len(lime_text)})..."
            )

            raw_words = await asyncio.wait_for(
                asyncio.to_thread(
                    get_lime_explanation,
                    lime_title,
                    lime_text,
                    model,
                    tokenizer,
                    0,    # target_class: FAKE
                    256,  # max_length nhất quán với lúc train
                    device,
                    15,   # top_k
                    LIME_NUM_SAMPLES,
                ),
                timeout=LIME_TIMEOUT_SECONDS,
            )
            explainability = ExplainabilityData(
                top_words=[WordScore(**w) for w in raw_words],
                method="lime_text",
            )
    except TimeoutError:
        print(f"[LIME] Timeout sau {LIME_TIMEOUT_SECONDS}s — bỏ qua explainability.")
    except Exception as ex:
        import traceback

        print(f"[LIME] Lỗi (bỏ qua): {ex}\n{traceback.format_exc()}")

    # Tạo object response
    response = AnalyzeResponse(
        language=prediction["language"],
        fake_probability=prediction["fake_probability"],
        real_probability=prediction["real_probability"],
        label="FAKE" if prediction["fake_probability"] >= 0.5 else "REAL",
        metadata_extracted=prediction["metadata_extracted"],
        model_scores=prediction["model_scores"],
        crawled_title=title_raw,
        crawled_text=text_raw,
        explainability=explainability,
    )

    # In kết quả ra terminal
    print("\n" + "=" * 50)
    print("KẾT QUẢ TRẢ VỀ (JSON):")
    import json

    print(json.dumps(response.model_dump(), indent=2, ensure_ascii=False))
    print("=" * 50 + "\n")

    return response
