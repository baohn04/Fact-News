import warnings
import os
import torch
import torch.nn as nn
from transformers import AutoTokenizer, BertModel, BertConfig
from transformers.modeling_outputs import SequenceClassifierOutput
from app.core.config import settings

# Cấu hình
MODEL_DIR = settings.BERT_MODELS_DIR
MAX_LENGTH = 256
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

ID2LABEL = {0: "FAKE", 1: "REAL"}


# Định nghĩa lại kiến trúc Custom Head khớp với lúc train
class BertWithCustomHead(nn.Module):
    """
    Kiến trúc Custom Head
    - Backbone: BertModel('bert-base-uncased')
    - Classifier: Linear(768→512) → ReLU → Dropout(0.3) → Linear(512→2)
    """

    def __init__(self):
        super().__init__()
        # Weights được load từ pytorch_model.bin local qua load_state_dict
        self.bert = BertModel(BertConfig())
        for param in self.bert.parameters():
            param.requires_grad = False

        self.classifier = nn.Sequential(
            nn.Linear(768, 512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, 2),
        )

    def forward(self, input_ids, attention_mask, labels=None, **kwargs):
        outputs = self.bert(
            input_ids=input_ids, attention_mask=attention_mask, **kwargs
        )
        # Lấy [CLS] token embedding
        cls_output = outputs.last_hidden_state[:, 0, :]
        logits = self.classifier(cls_output)

        loss = None
        if labels is not None:
            loss = nn.CrossEntropyLoss()(logits, labels.to(logits.device))

        return SequenceClassifierOutput(loss=loss, logits=logits)


# Load model lúc khởi động server
print(f"[BERT] Đang tải model từ {MODEL_DIR} (device={DEVICE})...")
try:
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")

        # Load tokenizer
        _tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR, local_files_only=True)

        # Khởi tạo kiến trúc Custom Head
        _model = BertWithCustomHead()

        # Load state_dict (pytorch_model.bin)
        weights_path = os.path.join(MODEL_DIR, "pytorch_model.bin")
        if os.path.exists(weights_path):
            state_dict = torch.load(weights_path, map_location="cpu")
            _model.load_state_dict(state_dict)
            print("[BERT] Load model từ pytorch_model.bin thành công.")
        else:
            from safetensors.torch import load_file

            safetensors_path = os.path.join(MODEL_DIR, "model.safetensors")
            state_dict = load_file(safetensors_path)
            _model.load_state_dict(state_dict)
            print("[BERT] Load model từ model.safetensors thành công.")

        _model.to(DEVICE)
        _model.eval()  # Tắt dropout, chỉ dùng inference

    print("[BERT] Tải model thành công!")
except Exception as e:
    _tokenizer = None
    _model = None
    print(f"[BERT] Lỗi tải model: {e}")


def get_model_components() -> tuple:
    return _model, _tokenizer, DEVICE  # Trả về model, tokenizer để explainer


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

    # Tokenize: nối title + text như 2 segments nếu có title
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

    # Inference — không tính gradient để tiết kiệm bộ nhớ
    with torch.no_grad():
        outputs = _model(
            input_ids=input_ids,
            attention_mask=attention_mask,
        )

    # Chuyển logits → xác suất bằng softmax
    logits = outputs.logits
    probs = torch.softmax(logits, dim=-1)[0]

    # Debug: xem giá trị raw để kiểm tra
    print(f"[BERT] raw logits : {logits[0].tolist()}")
    print(f"[BERT] probs      : {probs.tolist()}")

    # ID2LABEL: 0 = FAKE, 1 = REAL
    fake_prob = float(probs[0].item())
    real_prob = float(probs[1].item())

    return {
        "fake_probability": round(fake_prob, 6),
        "real_probability": round(real_prob, 6),
    }
