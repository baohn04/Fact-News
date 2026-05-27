import os
import re
import unicodedata
import py_vncorenlp as vncorenlp
from urllib.parse import urlparse
from dateutil import parser as dateparser


class NLPPreprocessor:
    def __init__(self):
        self.vncore_path = os.path.join(os.getcwd(), "models", "vncorenlp")

        if not os.path.exists(self.vncore_path):
            os.makedirs(self.vncore_path, exist_ok=True)
            print("[VnCoreNLP] Đang tải model tách từ tiếng Việt...")
            vncorenlp.download_model(save_dir=self.vncore_path)

        print("[VnCoreNLP] Đang nạp segmenter vào bộ nhớ...")
        self.rdrsegmenter = vncorenlp.VnCoreNLP(
            annotators=["wseg"], save_dir=self.vncore_path
        )
        print("[VnCoreNLP] Sẵn sàng!")

    def extract_metadata(self, raw_text: str, url: str, raw_date: str) -> dict:
        metadata = {"source": "unknown", "author": "unknown", "date": "unknown"}

        # Rút tên miền từ URL
        if url and url.strip() not in ["", "nan", "no_url"]:
            try:
                metadata["source"] = urlparse(url).netloc.replace("www.", "").lower()
            except Exception:
                pass

        # Rút tên tác giả theo định dạng ISOT
        if raw_text:
            text_str = raw_text.strip()
            isot_match = re.search(r"^([A-Z\s]{3,})\s*\((.*?)\)\s*-\s*", text_str)
            if isot_match:
                metadata["author"] = isot_match.group(1).strip()
                if metadata["source"] == "unknown":
                    metadata["source"] = isot_match.group(2).strip().lower()

        # Parse ngày tháng
        if raw_date and raw_date.strip() not in ["", "nan"]:
            try:
                parsed_date = dateparser.parse(raw_date, fuzzy=True)
                metadata["date"] = parsed_date.strftime("%Y-%m-%d")
            except Exception:
                metadata["date"] = raw_date.strip()

        return metadata

    def clean_for_bert(self, text: str) -> str:
        """Tiền xử lý Tiếng Anh cho BERT"""
        if not text or text.strip() == "":
            return ""
        text = text
        dateline_pattern = r"^(?:[A-Z][A-Za-z/\s,.-]+(?:,\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2})?\s*\([^)]+\)\s*-\s*|\([^)]+\)\s*-\s*)"
        text = re.sub(dateline_pattern, "", text)
        text = re.sub(
            r"(Image by \w+.*|Featured image via \w+.*|Getty Images)",
            " ",
            text,
            flags=re.IGNORECASE,
        )
        # Xóa URL
        text = re.sub(r"(https?://\S+|www\.\S+)", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text.lower()

    def clean_for_phobert(self, text: str) -> str:
        """Tiền xử lý và tách từ (Word Segmentation) cho Tiếng Việt — PhoBERT"""
        if not text or text.strip() == "":
            return ""
        text = text
        text = unicodedata.normalize("NFC", text)
        text = re.sub(r"https?://\S+|www\.\S+", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        try:
            segmented_list = self.rdrsegmenter.word_segment(text)
            return " ".join(segmented_list)
        except Exception as e:
            print(f"[VnCoreNLP Lỗi tách từ]: {e}")
            return text

    def process(self, title: str, text: str, url: str = "") -> dict:
        """
        Tiền xử lý text thô, trả về các dạng đã xử lý cho từng model.

        Lưu ý thiết kế:
        - Pipeline tiếng Anh (BERT): dùng raw_text → clean_for_bert() tự xử lý
          dateline ISOT, URL, image credits, lowercase.
        - Pipeline tiếng Việt (PhoBERT): dùng raw_text gốc → clean_for_phobert()
          xử lý Unicode NFC, URL, word segmentation. Không áp dụng quy tắc
          tiếng Anh (dateline, lowercase) vì PhoBERT cần giữ nguyên chữ hoa/thường.
        """
        raw_text = text if text else ""
        raw_title = title if title else ""
        metadata = self.extract_metadata(raw_text, url, "")

        return {
            "metadata": metadata,
            # Tiếng Anh — BERT
            "transformer_text": self.clean_for_bert(raw_text),
            "transformer_title": self.clean_for_bert(raw_title),
            # Tiếng Việt — PhoBERT
            "vi_text": self.clean_for_phobert(raw_text),
            "vi_title": self.clean_for_phobert(raw_title),
        }


preprocessor = NLPPreprocessor()
