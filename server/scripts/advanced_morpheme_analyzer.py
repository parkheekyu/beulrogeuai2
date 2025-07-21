#!/usr/bin/env python3
"""
고도화된 형태소 기반 키워드 분석기
lablog.co.kr morphemeDiagnose API 방식을 참고한 의미 중심 분석
"""

import re
import json
from collections import Counter, defaultdict
from itertools import combinations

class AdvancedMorphemeAnalyzer:
    def __init__(self):
        # 한국어 불용어 사전 (의미가 낮은 단어들)
        self.stopwords = {
            '것', '수', '등', '자신', '경우', '때문', '정도', '부분', '생각', '마음', 
            '이런', '저런', '그런', '이것', '그것', '저것', '여기', '거기', '저기',
            '이제', '지금', '그래서', '하지만', '그리고', '또한', '따라서', '즉',
            '통해', '대한', '위해', '관련', '필요', '중요', '가능', '어려운'
        }
        
        # 품사별 가중치 (중요도 기반)
        self.pos_weights = {
            'NNG': 1.0,  # 일반명사
            'NNP': 1.2,  # 고유명사 (더 중요)
            'NNB': 0.8,  # 의존명사
            'VV': 0.7,   # 동사
            'VA': 0.6,   # 형용사
            'MAG': 0.5,  # 일반부사
            'XR': 0.9    # 어근
        }
        
        # 연관어 추출을 위한 윈도우 크기
        self.window_size = 3
    
    def extract_morphemes(self, text):
        """
        텍스트에서 형태소 추출 (간단한 규칙 기반)
        실제로는 MeCab이나 Khaiii 사용하지만, 여기서는 한글 패턴으로 근사
        """
        # 한글 단어 패턴으로 토큰화
        words = re.findall(r'[가-힣]+', text)
        
        morphemes = []
        for word in words:
            # 간단한 품사 추정 (실제로는 형태소 분석기 사용)
            if len(word) >= 2:
                pos = self._estimate_pos(word)
                if pos:
                    morphemes.append((word, pos))
        
        return morphemes
    
    def _estimate_pos(self, word):
        """품사 추정 (간단한 규칙 기반)"""
        # 실제로는 형태소 분석기가 정확히 판단하지만, 여기서는 패턴으로 근사
        if word.endswith(('하다', '되다', '시키다')):
            return 'VV'  # 동사
        elif word.endswith(('스럽다', '롭다')):
            return 'VA'  # 형용사
        elif word in ['학원', '교육', '스피치', '발표', '면접', '강의', '수업', '훈련']:
            return 'NNG'  # 일반명사
        elif len(word) >= 2:
            return 'NNG'  # 기본적으로 명사로 분류
        return None
    
    def filter_meaningful_words(self, morphemes):
        """의미있는 단어만 필터링"""
        filtered = []
        
        for word, pos in morphemes:
            # 불용어 제거
            if word in self.stopwords:
                continue
            
            # 너무 짧은 단어 제거 (1글자)
            if len(word) < 2:
                continue
            
            # 특정 품사만 유지
            if pos in self.pos_weights:
                filtered.append((word, pos))
        
        return filtered
    
    def calculate_weighted_frequency(self, filtered_morphemes):
        """품사별 가중치를 적용한 빈도 계산"""
        weighted_counts = defaultdict(float)
        
        for word, pos in filtered_morphemes:
            weight = self.pos_weights.get(pos, 1.0)
            weighted_counts[word] += weight
        
        return dict(weighted_counts)
    
    def extract_keyword_pairs(self, filtered_morphemes):
        """연관 키워드 쌍 추출 (문장 내 공기빈도 기반)"""
        words = [word for word, pos in filtered_morphemes]
        pairs = defaultdict(int)
        
        # 윈도우 내에서 같이 등장하는 단어쌍 찾기
        for i in range(len(words)):
            window_end = min(i + self.window_size + 1, len(words))
            window_words = words[i:window_end]
            
            # 윈도우 내 모든 조합 생성
            for pair in combinations(window_words, 2):
                # 알파벳순으로 정렬하여 일관성 유지
                sorted_pair = tuple(sorted(pair))
                pairs[sorted_pair] += 1
        
        return pairs
    
    def generate_morpheme_list(self, text):
        """
        lablog.co.kr morphemeDiagnose API 형식의 결과 생성
        [{keyword1, cnt1, keyword2, cnt2}, ...]
        """
        # 1단계: 형태소 추출
        morphemes = self.extract_morphemes(text)
        
        # 2단계: 의미있는 단어 필터링
        filtered = self.filter_meaningful_words(morphemes)
        
        # 3단계: 가중 빈도 계산
        word_freq = self.calculate_weighted_frequency(filtered)
        
        # 4단계: 키워드 쌍 추출
        pairs = self.extract_keyword_pairs(filtered)
        
        # 5단계: morphemeList 형식으로 변환
        morpheme_list = []
        used_words = set()
        
        # 빈도순으로 정렬
        sorted_words = sorted(word_freq.items(), key=lambda x: x[1], reverse=True)
        
        for keyword1, cnt1 in sorted_words[:20]:  # 상위 20개
            if keyword1 in used_words:
                continue
            
            # keyword1과 가장 연관성 높은 keyword2 찾기
            best_pair = None
            best_count = 0
            
            for (word1, word2), pair_count in pairs.items():
                if keyword1 in (word1, word2):
                    other_word = word2 if word1 == keyword1 else word1
                    if other_word not in used_words and pair_count > best_count:
                        best_pair = other_word
                        best_count = pair_count
            
            if best_pair:
                cnt2 = word_freq.get(best_pair, 0)
                morpheme_list.append({
                    'keyword1': keyword1,
                    'cnt1': int(cnt1),
                    'keyword2': best_pair,
                    'cnt2': int(cnt2)
                })
                used_words.add(keyword1)
                used_words.add(best_pair)
            else:
                # 연관어가 없으면 단일 키워드로 처리
                morpheme_list.append({
                    'keyword1': keyword1,
                    'cnt1': int(cnt1),
                    'keyword2': '',
                    'cnt2': 0
                })
                used_words.add(keyword1)
        
        return morpheme_list
    
    def analyze_semantic_clusters(self, morpheme_list):
        """의미적 클러스터 분석"""
        clusters = {
            '교육관련': ['학원', '교육', '강의', '수업', '훈련', '코칭', '교육과정'],
            '발표관련': ['발표', '스피치', '말하기', '프레젠테이션', '연설'],
            '면접관련': ['면접', '취업', '입시', '채용', '합격'],
            '감정관련': ['불안', '긴장', '자신감', '떨림', '두려움', '스트레스'],
            '효과관련': ['효과', '변화', '향상', '개선', '성과', '결과']
        }
        
        cluster_analysis = {}
        for cluster_name, keywords in clusters.items():
            cluster_words = []
            total_count = 0
            
            for item in morpheme_list:
                if item['keyword1'] in keywords or item['keyword2'] in keywords:
                    cluster_words.append(item)
                    total_count += item['cnt1'] + item['cnt2']
            
            if cluster_words:
                cluster_analysis[cluster_name] = {
                    'words': cluster_words,
                    'total_count': total_count,
                    'dominance': round(total_count / sum(item['cnt1'] + item['cnt2'] for item in morpheme_list) * 100, 1)
                }
        
        return cluster_analysis

def main():
    if len(sys.argv) != 2:
        print("사용법: python advanced_morpheme_analyzer.py '키워드'")
        sys.exit(1)
    
    keyword = sys.argv[1]
    analyzer = AdvancedMorphemeAnalyzer()
    
    # 테스트용 샘플 텍스트 (실제로는 웹 스크래핑 결과 사용)
    sample_text = """
    스피치 학원에서 발표 불안증을 극복하는 방법을 배우고 있습니다. 
    면접 준비를 위해 체계적인 교육 과정을 수강하고 있어요.
    말하기 실력 향상을 위한 다양한 훈련 방법이 도움이 되었습니다.
    자신감을 기르고 긴장을 완화하는 기법들을 연습하고 있습니다.
    전문 강사의 개별 피드백을 통해 확실한 변화를 경험했습니다.
    """
    
    # 형태소 분석 실행
    morpheme_list = analyzer.generate_morpheme_list(sample_text)
    cluster_analysis = analyzer.analyze_semantic_clusters(morpheme_list)
    
    # 결과 출력
    result = {
        'keyword': keyword,
        'morpheme_list': morpheme_list,
        'semantic_clusters': cluster_analysis,
        'analysis_method': 'advanced_morpheme_analysis'
    }
    
    print(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    import sys
    main()