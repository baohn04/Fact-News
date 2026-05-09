from fastapi import APIRouter, HTTPException

from app.models.schemas import AnalyzeRequest, AnalyzeResponse
from app.services.scraper import fetch_article_content
from app.services.predictor import predict_fake_news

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
    # TODO: Chạy SHAP/LIME để lấy dữ liệu explainability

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
    )
    return response
