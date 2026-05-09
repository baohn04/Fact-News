from pydantic import BaseModel, HttpUrl, field_validator
from typing import List, Optional, Any


class AnalyzeRequest(BaseModel):
    url: Optional[HttpUrl] = None
    title: Optional[str] = None
    content: Optional[str] = None

    @field_validator("url", mode="before")
    @classmethod
    def empty_url_to_none(cls, v):
        if isinstance(v, str) and v.strip() == "":
            return None
        return v

    @field_validator("title", "content", mode="before")
    @classmethod
    def empty_str_to_none(cls, v):
        if isinstance(v, str) and v.strip() == "":
            return None
        return v


class ExplainabilityData(BaseModel):
    feature_names: List[str]
    feature_weights: List[float]
    # Dữ liệu này sau này SHAP/LIME sẽ sinh ra để frontend vẽ biểu đồ


class AnalyzeResponse(BaseModel):
    language: Optional[str] = None   # "vi" (Tiếng Việt) hoặc "en" (Tiếng Anh)
    fake_probability: float           # Xác suất tin giả
    real_probability: float           # Xác suất tin thật
    label: str                        # "FAKE" hoặc "REAL"
    credibility_score: Optional[float] = None  # Độ tin cậy nguồn tin (TODO)
    suspicious_keywords: Optional[List[str]] = None  # Các từ khóa đáng ngờ
    explainability: Optional[ExplainabilityData] = (
        None  # Dữ liệu giải thích lý do (TODO)
    )
    metadata_extracted: Optional[Any] = (
        None  # Metadata rút trích (source, author, date)
    )
    model_scores: Optional[Any] = None  # Xác suất từng mô hình (SVM, NB, RF...)
    crawled_title: Optional[str] = None
    crawled_text: Optional[str] = None
