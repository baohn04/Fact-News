import { useState } from 'react';
import { message } from 'antd';

export interface AnalyzePayload {
  title?: string;
  content?: string;
  url?: string;
}

export interface WordScore {
  word: string;
  score: number;
}

export interface ExplainabilityData {
  top_words: WordScore[];
  method: string;
}

export interface AnalyzeResponse {
  language: string;
  fake_probability: number;
  real_probability: number;
  label: 'FAKE' | 'REAL';
  credibility_score: number | null;
  metadata_extracted: Record<string, any>;
  model_scores: Record<string, any>;
  crawled_title: string;
  crawled_text: string;
  explainability: ExplainabilityData | null;
}

export function useAnalyzeNews() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyzeResponse | null>(null);

  const analyze = async (payload: AnalyzePayload) => {
    setLoading(true);
    setError(null);
    try {
      const baseUrl = import.meta.env.VITE_API_URL;
      const response = await fetch(`${baseUrl}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Có lỗi xảy ra khi gọi API phân tích');
      }

      const result: AnalyzeResponse = await response.json();
      setData(result);

      // Lưu kết quả vào database ảo qua API backend
      try {
        const baseUrl = import.meta.env.VITE_API_URL;
        await fetch(`${baseUrl}/history`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(result),
        });
      } catch (err) {
        console.error('Lỗi khi lưu kết quả vào lịch sử:', err);
      }

      return result;
    } catch (err: any) {
      setError(err.message);
      message.error(err.message || 'Lỗi kết nối đến máy chủ');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { analyze, loading, error, data };
}
