#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import json
import re
from collections import Counter, defaultdict
from itertools import combinations
import requests
import urllib.parse
from bs4 import BeautifulSoup

# 네이버 키워드 분석 방법론 적용
class AdvancedKeywordAnalyzer:
    def __init__(self):
        # 1. 품사별 가중치 (네이버 방식 적용)
        self.pos_weights = {
            'NNG': 1.5,  # 일반명사 - 높은 가중치
            'NNP': 2.0,  # 고유명사 - 가장 높은 가중치  
            'VV': 1.2,   # 동사 - 행동 의도
            'VA': 1.1,   # 형용사 - 속성
            'MAG': 0.8,  # 부사
            'SL': 1.0,   # 외국어
            'SH': 0.5,   # 한자
            'default': 0.7
        }
        
        # 2. 의도 분류 패턴 (Intent Classification)
        self.intent_patterns = {
            'informational': ['방법', '가이드', '팁', '노하우', '정보', '알아보기', '이해하기'],
            'transactional': ['구매', '신청', '등록', '예약', '결제', '주문', '가격', '비용'],
            'navigational': ['홈페이지', '사이트', '공식', '연락처', '위치', '주소'],
            'local': ['근처', '지역', '서울', '부산', '대구', '인천', '광주', '대전', '울산']
        }
        
        # 3. 불용어 사전 (한국어 특화)
        self.stopwords = {
            '이', '그', '저', '것', '수', '등', '및', '또는', '그리고', '하지만', 
            '그러나', '따라서', '즉', '예를 들어', '또한', '더욱', '특히', '주로',
            '때문에', '통해', '위해', '위한', '대한', '같은', '다른', '새로운',
            '좋은', '나쁜', '큰', '작은', '많은', '적은', '높은', '낮은'
        }
        
        # 4. 복합어 패턴 (한국어 학원/교육 도메인)
        self.compound_patterns = [
            r'(\w+)(학원|아카데미|센터|스쿨)',
            r'(\w+)(교육|수업|강의|과정)',
            r'(\w+)(마케팅|광고|홍보)',
            r'(\w+)(상담|컨설팅|코칭)',
            r'(\w+)(창업|사업|운영)'
        ]

    def extract_morphemes(self, text):
        """간단한 형태소 분석 (실제로는 Mecab-ko나 KoNLPy 사용)"""
        # 1. 전처리: URL, 특수문자, 이모티콘 제거
        text = re.sub(r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\\(\\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+', '', text)
        text = re.sub(r'[^\w\s가-힣]', ' ', text)
        text = re.sub(r'\s+', ' ', text).strip()
        
        # 2. 복합어 추출
        compounds = []
        for pattern in self.compound_patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                if isinstance(match, tuple):
                    compound = ''.join(match)
                    compounds.append(compound)
        
        # 3. 어절 분리 및 토큰화
        words = text.split()
        morphemes = []
        
        for word in words:
            # 길이 필터링 (1글자 제외, 20글자 초과 제외)
            if len(word) < 2 or len(word) > 20:
                continue
                
            # 불용어 제거
            if word in self.stopwords:
                continue
                
            # 숫자만 있는 경우 제외
            if word.isdigit():
                continue
                
            # 형태소 추가 (실제로는 품사 태깅 필요)
            morphemes.append({
                'surface': word,
                'pos': self._guess_pos(word),  # 간단한 품사 추정
                'weight': self._calculate_weight(word)
            })
        
        # 복합어도 추가
        for compound in compounds:
            morphemes.append({
                'surface': compound,
                'pos': 'NNG',
                'weight': 2.0  # 복합어는 높은 가중치
            })
            
        return morphemes

    def _guess_pos(self, word):
        """간단한 품사 추정 (실제로는 형태소 분석기 사용)"""
        if any(suffix in word for suffix in ['학원', '센터', '스쿨']):
            return 'NNG'  # 일반명사
        elif any(suffix in word for suffix in ['교육', '수업', '강의']):
            return 'NNG'
        elif word.endswith(('하기', '되기', '시키기')):
            return 'VV'   # 동사
        elif word.endswith(('적인', '스러운', '다운')):
            return 'VA'   # 형용사
        else:
            return 'NNG'  # 기본값

    def _calculate_weight(self, word):
        """키워드 가중치 계산"""
        pos = self._guess_pos(word)
        base_weight = self.pos_weights.get(pos, self.pos_weights['default'])
        
        # 길이 가중치 (적당한 길이의 키워드 선호)
        length_weight = 1.0
        if 3 <= len(word) <= 8:
            length_weight = 1.2
        elif len(word) > 15:
            length_weight = 0.7
            
        return base_weight * length_weight

    def build_cooccurrence_network(self, blog_contents):
        """Co-occurrence 네트워크 구축"""
        cooccurrence = defaultdict(lambda: defaultdict(int))
        
        for blog in blog_contents:
            content = blog.get('content', '')
            morphemes = self.extract_morphemes(content)
            
            # 문장 단위로 분리
            sentences = re.split(r'[.!?]\s+', content)
            
            for sentence in sentences:
                sentence_morphemes = self.extract_morphemes(sentence)
                words = [m['surface'] for m in sentence_morphemes if m['weight'] > 0.8]
                
                # 윈도우 크기 내에서 co-occurrence 계산
                window_size = 5
                for i, word1 in enumerate(words):
                    for j in range(max(0, i-window_size), min(len(words), i+window_size+1)):
                        if i != j:
                            word2 = words[j]
                            if word1 != word2:
                                cooccurrence[word1][word2] += 1
        
        return dict(cooccurrence)

    def classify_intent(self, keyword):
        """쿼리 의도 분류"""
        intent_scores = {}
        keyword_lower = keyword.lower()
        
        for intent, patterns in self.intent_patterns.items():
            score = 0
            for pattern in patterns:
                if pattern in keyword_lower:
                    score += 1
            intent_scores[intent] = score
        
        # 가장 높은 점수의 의도 반환
        if not intent_scores or max(intent_scores.values()) == 0:
            return 'informational'  # 기본값
        
        return max(intent_scores.items(), key=lambda x: x[1])[0]

    def extract_ngrams(self, text, n=2):
        """N-gram 추출"""
        words = text.split()
        ngrams = []
        
        for i in range(len(words) - n + 1):
            ngram = ' '.join(words[i:i+n])
            if len(ngram) > 3:  # 최소 길이 필터링
                ngrams.append(ngram)
        
        return ngrams

    def calculate_tfidf_keywords(self, blog_contents, top_k=20):
        """TF-IDF 기반 중요 키워드 추출"""
        from math import log
        
        # 문서별 단어 빈도 계산
        doc_word_counts = []
        all_words = set()
        
        for blog in blog_contents:
            content = blog.get('content', '')
            morphemes = self.extract_morphemes(content)
            
            word_count = Counter()
            for morpheme in morphemes:
                word = morpheme['surface']
                word_count[word] += morpheme['weight']  # 가중치 적용
                all_words.add(word)
            
            doc_word_counts.append(word_count)
        
        # TF-IDF 계산
        tfidf_scores = defaultdict(float)
        num_docs = len(doc_word_counts)
        
        for word in all_words:
            # IDF 계산
            df = sum(1 for doc_count in doc_word_counts if word in doc_count)
            if df == 0:
                continue
            idf = log(num_docs / df)
            
            # 각 문서에서 TF 계산하여 평균
            tf_sum = 0
            for doc_count in doc_word_counts:
                if word in doc_count:
                    tf = doc_count[word] / sum(doc_count.values()) if doc_count else 0
                    tf_sum += tf
            
            avg_tf = tf_sum / num_docs
            tfidf_scores[word] = avg_tf * idf
        
        # 상위 키워드 반환
        return dict(Counter(tfidf_scores).most_common(top_k))

    def analyze_enhanced(self, keyword, blog_contents):
        """고도화된 키워드 분석"""
        results = {
            'keyword': keyword,
            'intent_classification': self.classify_intent(keyword),
            'morpheme_analysis': {},
            'cooccurrence_network': {},
            'tfidf_keywords': {},
            'ngram_analysis': {},
            'semantic_clusters': {},
            'trend_indicators': {}
        }
        
        if not blog_contents:
            return results
        
        # 1. 형태소 분석
        all_morphemes = []
        for blog in blog_contents:
            content = blog.get('content', '')
            morphemes = self.extract_morphemes(content)
            all_morphemes.extend(morphemes)
        
        morpheme_freq = Counter()
        for morpheme in all_morphemes:
            morpheme_freq[morpheme['surface']] += morpheme['weight']
        
        results['morpheme_analysis'] = dict(morpheme_freq.most_common(20))
        
        # 2. Co-occurrence 네트워크
        cooccurrence = self.build_cooccurrence_network(blog_contents)
        results['cooccurrence_network'] = {
            k: dict(Counter(v).most_common(5)) 
            for k, v in cooccurrence.items() 
            if sum(v.values()) >= 2
        }
        
        # 3. TF-IDF 키워드
        results['tfidf_keywords'] = self.calculate_tfidf_keywords(blog_contents)
        
        # 4. N-gram 분석
        all_content = ' '.join([blog.get('content', '') for blog in blog_contents])
        bigrams = self.extract_ngrams(all_content, 2)
        trigrams = self.extract_ngrams(all_content, 3)
        
        results['ngram_analysis'] = {
            'bigrams': dict(Counter(bigrams).most_common(10)),
            'trigrams': dict(Counter(trigrams).most_common(10))
        }
        
        # 5. 의미적 클러스터링 (간단한 버전)
        clusters = self._simple_semantic_clustering(results['morpheme_analysis'])
        results['semantic_clusters'] = clusters
        
        # 6. 트렌드 지표
        results['trend_indicators'] = self._calculate_trend_indicators(blog_contents)
        
        return results

    def _simple_semantic_clustering(self, morpheme_freq):
        """간단한 의미적 클러스터링"""
        clusters = {
            '교육_학습': ['교육', '학습', '수업', '강의', '과정', '커리큘럼', '학원', '센터'],
            '마케팅_홍보': ['마케팅', '홍보', '광고', '브랜딩', '프로모션', '캠페인'],
            '상담_컨설팅': ['상담', '컨설팅', '코칭', '멘토링', '조언'],
            '창업_사업': ['창업', '사업', '운영', '경영', '수익', '매출'],
            '기술_도구': ['기술', '도구', '시스템', '플랫폼', '솔루션', 'AI', '자동화']
        }
        
        cluster_scores = {}
        for cluster_name, keywords in clusters.items():
            score = sum(morpheme_freq.get(keyword, 0) for keyword in keywords)
            if score > 0:
                cluster_scores[cluster_name] = score
        
        # 비율로 변환
        total_score = sum(cluster_scores.values())
        if total_score > 0:
            cluster_scores = {k: v/total_score for k, v in cluster_scores.items()}
        
        return cluster_scores

    def _calculate_trend_indicators(self, blog_contents):
        """트렌드 지표 계산"""
        indicators = {
            'content_freshness': 0,
            'engagement_signals': 0,
            'topic_diversity': 0,
            'authority_indicators': 0
        }
        
        if not blog_contents:
            return indicators
        
        # 콘텐츠 신선도 (길이 기반 간이 측정)
        avg_length = sum(len(blog.get('content', '')) for blog in blog_contents) / len(blog_contents)
        indicators['content_freshness'] = min(avg_length / 1000, 1.0)  # 정규화
        
        # 주제 다양성 (고유 키워드 비율)
        all_words = []
        for blog in blog_contents:
            morphemes = self.extract_morphemes(blog.get('content', ''))
            all_words.extend([m['surface'] for m in morphemes])
        
        if all_words:
            unique_ratio = len(set(all_words)) / len(all_words)
            indicators['topic_diversity'] = unique_ratio
        
        return indicators

def main():
    if len(sys.argv) != 3:
        print("사용법: python advanced_keyword_analyzer.py <키워드> <블로그_데이터_JSON>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    blog_data_json = sys.argv[2]
    
    try:
        blog_contents = json.loads(blog_data_json)
        
        analyzer = AdvancedKeywordAnalyzer()
        results = analyzer.analyze_enhanced(keyword, blog_contents)
        
        print(json.dumps(results, ensure_ascii=False, indent=2))
        
    except Exception as e:
        print(f"분석 오류: {str(e)}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()