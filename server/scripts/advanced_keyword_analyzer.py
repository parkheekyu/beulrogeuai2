#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import json
import re
from collections import Counter, defaultdict
from typing import Dict, List, Tuple, Any
import requests
from bs4 import BeautifulSoup
import urllib.parse

class AdvancedKeywordAnalyzer:
    """네이버 방식 키워드 분석 시스템"""
    
    def __init__(self):
        # 불용어 사전 (조사, 어미, 접속사 등)
        self.stop_words = {
            '이', '가', '을', '를', '의', '에', '는', '은', '과', '와', '도', '만', '부터', '까지',
            '하고', '그리고', '그런데', '하지만', '그래서', '따라서', '또한', '또', '및',
            '있는', '없는', '되는', '하는', '같은', '다른', '새로운', '좋은', '나쁜',
            '이런', '저런', '그런', '어떤', '모든', '각각', '여러', '많은', '적은',
            '입니다', '습니다', '이다', '있다', '없다', '한다', '된다', '같다', '다르다'
        }
        
        # 주요 품사 태그 (명사, 동사, 형용사, 부사 중심)
        self.important_pos = {'명사', '동사', '형용사', '부사', '고유명사'}
        
        # 의도 분류 키워드
        self.intent_keywords = {
            'informational': ['방법', '어떻게', '무엇', '언제', '어디서', '왜', '가이드', '팁', '정보', '설명'],
            'transactional': ['구매', '가격', '비용', '할인', '특가', '주문', '결제', '배송', '상품', '제품'],
            'navigational': ['사이트', '홈페이지', '공식', '브랜드', '회사', '업체', '학원', '센터'],
            'local': ['근처', '주변', '지역', '서울', '부산', '대구', '인천', '광주', '대전', '울산']
        }
    
    def extract_morphemes(self, text: str) -> List[Dict]:
        """형태소 분석 (간단한 규칙 기반)"""
        # 실제로는 Mecab, Nori 등을 사용하지만 여기서는 규칙 기반으로 구현
        morphemes = []
        
        # 텍스트 정규화
        text = re.sub(r'[^\w\s가-힣]', ' ', text)
        text = re.sub(r'\s+', ' ', text).strip()
        
        words = text.split()
        
        for word in words:
            if len(word) < 2 or word in self.stop_words:
                continue
                
            # 간단한 품사 태깅 규칙
            pos = self.simple_pos_tagging(word)
            
            if pos in self.important_pos:
                morphemes.append({
                    'surface': word,
                    'pos': pos,
                    'frequency': 1
                })
        
        return morphemes
    
    def simple_pos_tagging(self, word: str) -> str:
        """간단한 품사 태깅"""
        # 실제로는 머신러닝 모델을 사용하지만 여기서는 규칙 기반
        
        # 고유명사 패턴
        if any(keyword in word for keyword in ['학원', '센터', '병원', '회사', '대학교']):
            return '고유명사'
        
        # 동사 패턴 (-하다, -되다, -시키다 등)
        if word.endswith(('하다', '되다', '시키다', '하는', '되는', '하기', '하고')):
            return '동사'
        
        # 형용사 패턴 (-하다, -롭다, -스럽다 등)
        if word.endswith(('롭다', '스럽다', '하다', '좋은', '나쁜', '큰', '작은')):
            return '형용사'
        
        # 부사 패턴 (-히, -게, -로 등)
        if word.endswith(('히', '게', '로', '적으로', '하게')):
            return '부사'
        
        # 기본은 명사로 분류
        return '명사'
    
    def extract_ngrams(self, words: List[str], n: int = 2) -> List[str]:
        """n-gram 추출"""
        ngrams = []
        for i in range(len(words) - n + 1):
            ngram = ' '.join(words[i:i+n])
            if len(ngram) > 3:  # 너무 짧은 n-gram 제외
                ngrams.append(ngram)
        return ngrams
    
    def calculate_cooccurrence(self, sentences: List[str], window_size: int = 5) -> Dict[Tuple[str, str], int]:
        """공출현 빈도 계산"""
        cooccurrence = defaultdict(int)
        
        for sentence in sentences:
            words = self.extract_words(sentence)
            
            for i, word1 in enumerate(words):
                for j in range(max(0, i-window_size), min(len(words), i+window_size+1)):
                    if i != j:
                        word2 = words[j]
                        if word1 != word2 and len(word1) > 1 and len(word2) > 1:
                            # 알파벳 순으로 정렬하여 (A,B)와 (B,A)를 같게 처리
                            pair = tuple(sorted([word1, word2]))
                            cooccurrence[pair] += 1
        
        return dict(cooccurrence)
    
    def extract_words(self, text: str) -> List[str]:
        """텍스트에서 단어 추출"""
        text = re.sub(r'[^\w\s가-힣]', ' ', text)
        words = [word for word in text.split() if len(word) > 1 and word not in self.stop_words]
        return words
    
    def classify_intent(self, keyword: str) -> List[str]:
        """검색 의도 분류"""
        keyword_lower = keyword.lower()
        intents = []
        
        for intent_type, intent_words in self.intent_keywords.items():
            if any(word in keyword_lower for word in intent_words):
                intents.append(intent_type)
        
        # 기본 의도가 없으면 informational로 분류
        if not intents:
            intents = ['informational']
        
        return intents
    
    def calculate_tfidf_weights(self, documents: List[str], target_words: List[str]) -> Dict[str, float]:
        """TF-IDF 가중치 계산"""
        # 전체 문서 수
        N = len(documents)
        tfidf_weights = {}
        
        for word in target_words:
            # TF 계산 (전체 문서에서의 빈도)
            tf = sum(1 for doc in documents if word in doc)
            
            # IDF 계산
            df = sum(1 for doc in documents if word in doc)
            if df > 0:
                idf = N / df
                tfidf_weights[word] = tf * idf
            else:
                tfidf_weights[word] = 0
        
        return tfidf_weights
    
    def extract_key_phrases(self, texts: List[str]) -> List[Dict]:
        """핵심 구문 추출"""
        key_phrases = []
        
        # 모든 텍스트를 합쳐서 문장 단위로 분할
        all_text = ' '.join(texts)
        sentences = re.split(r'[.!?]\s+', all_text)
        
        phrase_counts = Counter()
        
        for sentence in sentences:
            words = self.extract_words(sentence)
            
            # 2-gram, 3-gram 추출
            for n in [2, 3]:
                ngrams = self.extract_ngrams(words, n)
                for ngram in ngrams:
                    phrase_counts[ngram] += 1
        
        # 빈도 기준 상위 구문 추출
        for phrase, count in phrase_counts.most_common(20):
            key_phrases.append({
                'phrase': phrase,
                'frequency': count,
                'score': count * len(phrase.split())  # 길이 가중치
            })
        
        return sorted(key_phrases, key=lambda x: x['score'], reverse=True)[:10]
    
    def semantic_clustering(self, word_freq: Dict[str, int]) -> Dict[str, List[str]]:
        """의미적 클러스터링 (규칙 기반)"""
        clusters = {
            '교육_학습': [],
            '심리_감정': [],
            '발표_소통': [],
            '면접_취업': [],
            '효과_성과': [],
            '방법_기술': [],
            '기타': []
        }
        
        cluster_keywords = {
            '교육_학습': ['교육', '학습', '공부', '연습', '훈련', '수업', '강의', '커리큘럼', '학원'],
            '심리_감정': ['불안', '긴장', '자신감', '두려움', '스트레스', '마음', '심리', '감정', '멘탈'],
            '발표_소통': ['발표', '스피치', '말하기', '소통', '대화', '표현', '전달', '의사소통'],
            '면접_취업': ['면접', '취업', '입사', '직장', '회사', '채용', '합격', '승진'],
            '효과_성과': ['효과', '성과', '결과', '향상', '개선', '발전', '성공', '변화'],
            '방법_기술': ['방법', '기술', '스킬', '노하우', '팁', '비법', '전략', '테크닉']
        }
        
        for word, freq in word_freq.items():
            clustered = False
            for cluster_name, keywords in cluster_keywords.items():
                if any(keyword in word for keyword in keywords):
                    clusters[cluster_name].append({
                        'word': word,
                        'frequency': freq
                    })
                    clustered = True
                    break
            
            if not clustered:
                clusters['기타'].append({
                    'word': word,
                    'frequency': freq
                })
        
        # 빈 클러스터 제거
        return {k: v for k, v in clusters.items() if v}
    
    def analyze_advanced(self, keyword: str, blog_contents: List[str]) -> Dict[str, Any]:
        """고급 키워드 분석"""
        if not blog_contents:
            return self.create_empty_advanced_result(keyword)
        
        # 1. 전체 텍스트 합치기
        all_text = ' '.join(blog_contents)
        
        # 2. 형태소 분석
        morphemes = self.extract_morphemes(all_text)
        
        # 3. 단어 빈도 계산
        word_freq = Counter()
        for morpheme in morphemes:
            word_freq[morpheme['surface']] += 1
        
        # 4. n-gram 분석
        words = self.extract_words(all_text)
        bigrams = self.extract_ngrams(words, 2)
        trigrams = self.extract_ngrams(words, 3)
        
        # 5. 공출현 분석
        sentences = re.split(r'[.!?]\s+', all_text)
        cooccurrence = self.calculate_cooccurrence(sentences)
        
        # 6. 의도 분류
        intents = self.classify_intent(keyword)
        
        # 7. TF-IDF 가중치
        tfidf_weights = self.calculate_tfidf_weights(blog_contents, list(word_freq.keys()))
        
        # 8. 핵심 구문 추출
        key_phrases = self.extract_key_phrases(blog_contents)
        
        # 9. 의미적 클러스터링
        semantic_clusters = self.semantic_clustering(word_freq)
        
        # 10. 상위 공출현 쌍 추출
        top_cooccurrence = sorted(cooccurrence.items(), key=lambda x: x[1], reverse=True)[:10]
        
        return {
            'keyword': keyword,
            'morpheme_analysis': {
                'total_morphemes': len(morphemes),
                'unique_words': len(word_freq),
                'word_frequency': dict(word_freq.most_common(20))
            },
            'ngram_analysis': {
                'bigrams': Counter(bigrams).most_common(10),
                'trigrams': Counter(trigrams).most_common(10)
            },
            'cooccurrence_analysis': {
                'total_pairs': len(cooccurrence),
                'top_pairs': [{'words': list(pair), 'frequency': freq} for pair, freq in top_cooccurrence]
            },
            'intent_classification': intents,
            'tfidf_weights': dict(sorted(tfidf_weights.items(), key=lambda x: x[1], reverse=True)[:15]),
            'key_phrases': key_phrases,
            'semantic_clusters': semantic_clusters,
            'analysis_summary': {
                'dominant_intent': intents[0] if intents else 'informational',
                'content_richness': len(word_freq) / len(all_text.split()) if all_text else 0,
                'cluster_distribution': {k: len(v) for k, v in semantic_clusters.items()}
            }
        }
    
    def create_empty_advanced_result(self, keyword: str) -> Dict[str, Any]:
        """빈 결과 생성"""
        return {
            'keyword': keyword,
            'morpheme_analysis': {'total_morphemes': 0, 'unique_words': 0, 'word_frequency': {}},
            'ngram_analysis': {'bigrams': [], 'trigrams': []},
            'cooccurrence_analysis': {'total_pairs': 0, 'top_pairs': []},
            'intent_classification': ['informational'],
            'tfidf_weights': {},
            'key_phrases': [],
            'semantic_clusters': {},
            'analysis_summary': {'dominant_intent': 'informational', 'content_richness': 0, 'cluster_distribution': {}}
        }

def main():
    if len(sys.argv) != 2:
        print("사용법: python advanced_keyword_analyzer.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    
    # 기존 order_fixed_analyzer 직접 실행
    try:
        import subprocess
        result = subprocess.run(['python3', 'order_fixed_analyzer.py', keyword], 
                              capture_output=True, text=True)
        
        if result.returncode == 0:
            basic_result = json.loads(result.stdout)
        else:
            basic_result = None
        
        if basic_result and basic_result.get('blog_contents'):
            blog_texts = [blog['content'] for blog in basic_result['blog_contents']]
            
            # 고급 분석 수행
            analyzer = AdvancedKeywordAnalyzer()
            advanced_analysis = analyzer.analyze_advanced(keyword, blog_texts)
            
            # 기본 결과와 고급 분석 결합
            final_result = {**basic_result, 'advanced_analysis': advanced_analysis}
            print(json.dumps(final_result, ensure_ascii=False, indent=2))
        else:
            # 기본 분석 실패시 빈 고급 분석 결과만 반환
            analyzer = AdvancedKeywordAnalyzer()
            empty_advanced = analyzer.create_empty_advanced_result(keyword)
            
            empty_result = {
                'keyword': keyword,
                'blogs_found': 0,
                'blogs_extracted': 0,
                'word_frequency': [],
                'total_words': 0,
                'error': '키워드 분석에 실패했습니다',
                'advanced_analysis': empty_advanced
            }
            print(json.dumps(empty_result, ensure_ascii=False, indent=2))
            
    except Exception as e:
        error_result = {
            'keyword': keyword,
            'error': f'고급 분석 중 오류 발생: {str(e)}',
            'blogs_found': 0,
            'blogs_extracted': 0,
            'word_frequency': [],
            'total_words': 0
        }
        print(json.dumps(error_result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()