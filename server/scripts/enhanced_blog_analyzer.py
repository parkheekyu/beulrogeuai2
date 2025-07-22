#!/usr/bin/env python3
"""
Enhanced Blog Analyzer - lablog.co.kr API 방식을 참고한 개선된 블로그 분석기
"""

import sys
import json
import requests
import re
from collections import Counter, defaultdict
from bs4 import BeautifulSoup
from urllib.parse import quote, urlparse, parse_qs
import urllib.parse
import time

def convert_to_postview_url(url):
    """다양한 네이버 블로그 URL을 PostView 형태로 변환"""
    try:
        if not url or 'blog.naver' not in url:
            return None
            
        # 이미 PostView 형태인 경우
        if 'PostView.naver' in url and 'blogId=' in url and 'logNo=' in url:
            return url
        
        # 일반적인 블로그 URL 패턴들 처리
        if 'blog.naver.com/' in url:
            # https://blog.naver.com/blogid/postid 형태
            path = url.split('blog.naver.com/')[-1]
            parts = path.split('/')
            
            if len(parts) >= 2:
                blog_id = parts[0]
                log_no = parts[1].split('?')[0]  # 쿼리 파라미터 제거
                
                # 숫자로 된 logNo인지 확인
                if log_no.isdigit() and len(log_no) > 5:
                    return f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
        
        # 기타 패턴들도 처리 가능
        return None
        
    except Exception as e:
        print(f"URL 변환 오류: {url}, {e}", file=sys.stderr)
        return None

def extract_naver_blog_id_and_logno(url):
    """네이버 블로그 URL에서 blogId와 logNo 추출"""
    try:
        if 'PostView.naver' in url:
            parsed = urlparse(url)
            params = parse_qs(parsed.query)
            blog_id = params.get('blogId', [''])[0]
            log_no = params.get('logNo', [''])[0]
            return blog_id, log_no
        elif 'blog.naver.com' in url:
            # https://blog.naver.com/blogid/postid 형태
            path_parts = url.replace('https://blog.naver.com/', '').split('/')
            if len(path_parts) >= 2:
                return path_parts[0], path_parts[1].split('?')[0]
    except Exception as e:
        print(f"URL 파싱 오류: {url}, {e}", file=sys.stderr)
    
    return None, None

def search_naver_blogs_multi_strategy(keyword, max_results=3):
    """다중 검색 전략으로 네이버 블로그 검색"""
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ko-KR,ko;q=0.8,en-US;q=0.5,en;q=0.3',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
    }
    
    # lablog 방식 참고: 다단계 검색 전략
    search_strategies = [
        # 1단계: 정확한 키워드 매칭
        {
            'query': f'"{keyword}"',
            'description': '정확한 매칭',
            'priority': 1
        },
        # 2단계: 일반 검색
        {
            'query': keyword,
            'description': '일반 검색',
            'priority': 2
        },
        # 3단계: 키워드 분해 검색 (형태소 분석 대신 단어 분해)
        {
            'query': ' '.join(keyword.split()),
            'description': '단어별 검색',
            'priority': 3
        }
    ]
    
    blog_results = []
    
    for strategy in search_strategies:
        if len(blog_results) >= max_results:
            break
            
        try:
            print(f"검색 전략: {strategy['description']} - '{strategy['query']}'", file=sys.stderr)
            
            encoded_query = quote(strategy['query'])
            search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={encoded_query}"
            
            response = requests.get(search_url, headers=headers, timeout=15)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # 블로그 링크 추출 - 모든 네이버 블로그 링크
            blog_links = soup.find_all('a', href=lambda x: x and 'blog.naver' in x)
            
            print(f"발견된 블로그 링크: {len(blog_links)}개", file=sys.stderr)
            
            for link in blog_links:
                if len(blog_results) >= max_results:
                    break
                    
                href = link.get('href')
                if not href:
                    continue
                
                # 블로그 URL을 PostView 형태로 변환
                converted_url = convert_to_postview_url(href)
                if not converted_url:
                    continue
                
                href = converted_url
                
                # 제목 추출 - 다양한 방법 시도
                title = ""
                
                # 링크 텍스트에서 제목 추출
                link_text = link.get_text(strip=True)
                if link_text and len(link_text) > 5:
                    title = link_text
                
                # 부모 요소에서 제목 찾기
                if not title or len(title) < 10:
                    parent = link.parent
                    while parent and not title:
                        # 제목 관련 클래스나 태그 찾기
                        title_elem = parent.find(['h1', 'h2', 'h3', 'h4'], class_=re.compile(r'title|tit'))
                        if not title_elem:
                            title_elem = parent.find(class_=re.compile(r'title|tit'))
                        
                        if title_elem:
                            title = title_elem.get_text(strip=True)
                        
                        parent = parent.parent
                        if not parent or parent.name == 'body':
                            break
                
                # 기본 제목 설정
                if not title or len(title) < 5:
                    title = f"블로그 포스트 {len(blog_results) + 1}"
                
                # 제목 정리
                title = re.sub(r'<[^>]*>', '', title)  # HTML 태그 제거
                title = re.sub(r'\s+', ' ', title).strip()  # 공백 정리
                
                # 키워드 연관성 체크 (lablog 방식 참고)
                title_lower = title.lower()
                keyword_lower = keyword.lower()
                
                # 키워드나 주요 단어가 포함되어야 함
                keyword_words = [w for w in keyword_lower.split() if len(w) > 1]
                has_relevance = (
                    keyword_lower in title_lower or
                    any(word in title_lower for word in keyword_words)
                )
                
                if has_relevance:
                    blog_results.append({
                        'url': href,
                        'title': title,
                        'strategy': strategy['description'],
                        'priority': strategy['priority']
                    })
                    
                    print(f"발견: {len(blog_results)}위 - {title} ({strategy['description']})", file=sys.stderr)
            
            # 충분한 결과를 찾았으면 다음 전략은 건너뛰기
            if len(blog_results) >= max_results:
                break
                
        except Exception as e:
            print(f"검색 전략 '{strategy['description']}' 실패: {str(e)}", file=sys.stderr)
            continue
    
    # 우선순위와 품질로 정렬
    blog_results.sort(key=lambda x: (x['priority'], -len(x['title'])))
    
    return blog_results[:max_results]

def extract_blog_content_enhanced(url):
    """향상된 블로그 내용 추출 - lablog 방식 참고"""
    try:
        print(f"스크래핑 시도: {url}", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.8,en-US;q=0.5,en;q=0.3',
            'Referer': 'https://search.naver.com/'
        }
        
        response = requests.get(url, headers=headers, timeout=15)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 불필요한 요소 제거
        for element in soup(['script', 'style', 'nav', 'header', 'footer', 'noscript', 'iframe']):
            element.decompose()
        
        # 제목 추출
        title = ""
        title_selectors = [
            "div.se-title-text",
            "h3.se-title-text", 
            "div.pcol1 h3",
            "div.post_title",
            "h2.post_title",
            "title"
        ]
        
        for selector in title_selectors:
            title_elem = soup.select_one(selector)
            if title_elem:
                title = title_elem.get_text(strip=True)
                if title and len(title) > 5 and "네이버 블로그" not in title:
                    break
        
        # 본문 내용 추출 - 더 완전한 방식
        content = ""
        
        # 네이버 블로그 구조에 따른 본문 추출
        content_selectors = [
            'div.se-main-container',
            'div.__se_component_area', 
            'div.se-component-content',
            'div.se-text',
            'div.se-component',
            '#postViewArea',
            '.post_ct',
            '.se-component-content',
            'div[class*="se-"]'
        ]
        
        extracted_content = ""
        max_length = 0
        
        for selector in content_selectors:
            elements = soup.select(selector)
            if elements:
                combined_text = ""
                for element in elements:
                    text = element.get_text(strip=True)
                    if text:
                        combined_text += text + " "
                
                if len(combined_text) > max_length:
                    max_length = len(combined_text)
                    extracted_content = combined_text
        
        # 만약 위 방법으로 추출이 안 되면 body 전체에서 추출
        if len(extracted_content) < 100:
            body = soup.find('body')
            if body:
                extracted_content = body.get_text(strip=True)
        
        # 텍스트 정리
        content = re.sub(r'\s+', ' ', extracted_content).strip()
        content = re.sub(r'[^\w\s가-힣.,!?]', '', content)  # 특수문자 제거
        
        print(f"스마트에디터 3.0 추출: {len(content)}자", file=sys.stderr)
        
        return {
            'title': title,
            'content': content,
            'url': url,
            'length': len(content)
        }
        
    except Exception as e:
        print(f"블로그 내용 추출 실패: {url}, {str(e)}", file=sys.stderr)
        return {
            'title': '',
            'content': '',
            'url': url,
            'length': 0
        }

def analyze_morpheme_pairs_enhanced(blog_contents, keyword):
    """형태소 쌍 분석 - lablog 방식 참고"""
    print("형태소 쌍 분석 시작...", file=sys.stderr)
    
    # 모든 텍스트 결합
    all_text = ""
    for blog in blog_contents:
        all_text += blog['content'] + " "
    
    if len(all_text.strip()) < 50:
        return [], {}
    
    # 간단한 한국어 단어 추출 (형태소 분석기 없이)
    words = []
    # 한글 단어 추출 (2글자 이상)
    korean_words = re.findall(r'[가-힣]{2,}', all_text)
    words.extend(korean_words)
    
    # 영어 단어 추출
    english_words = re.findall(r'[a-zA-Z]{3,}', all_text)
    words.extend(english_words)
    
    # 단어 빈도 계산
    word_counter = Counter(words)
    
    # 상위 빈도 단어들로 쌍 분석
    top_words = [word for word, count in word_counter.most_common(50) if count >= 2]
    
    # 동시 출현 분석 (문장 윈도우 내)
    sentences = re.split(r'[.!?]\s+', all_text)
    co_occurrence = defaultdict(int)
    
    for sentence in sentences:
        sentence_words = [w for w in top_words if w in sentence]
        for i, word1 in enumerate(sentence_words):
            for word2 in sentence_words[i+1:]:
                if word1 != word2:
                    pair = tuple(sorted([word1, word2]))
                    co_occurrence[pair] += 1
    
    # 상위 쌍들 선별
    morpheme_pairs = []
    for (word1, word2), count in sorted(co_occurrence.items(), key=lambda x: x[1], reverse=True)[:20]:
        morpheme_pairs.append({
            'keyword1': word1,
            'keyword2': word2,
            'cnt1': word_counter[word1],
            'cnt2': word_counter[word2],
            'co_occurrence': count
        })
    
    # 의미적 클러스터링 (간단한 버전)
    clusters = {
        '교육_학습': ['교육', '학습', '수업', '강의', '공부', '학원', '스터디'],
        '심리_감정': ['불안', '스트레스', '공포', '걱정', '마음', '감정', '심리'],
        '발표_소통': ['발표', '말하기', '소통', '대화', '스피치', '의사소통'],
        '면접_취업': ['면접', '취업', '입사', '채용', '이력서', '자기소개'],
        '효과_성과': ['효과', '성과', '결과', '성공', '개선', '향상']
    }
    
    cluster_scores = {}
    for cluster_name, cluster_words in clusters.items():
        score = sum(word_counter.get(word, 0) for word in cluster_words)
        if score > 0:
            cluster_scores[cluster_name] = score
    
    # 클러스터 점수를 백분율로 변환
    total_cluster_score = sum(cluster_scores.values()) or 1
    cluster_percentages = {
        cluster: (score / total_cluster_score) * 100 
        for cluster, score in cluster_scores.items()
    }
    
    return morpheme_pairs, cluster_percentages

def analyze_keyword_with_enhanced_strategy(keyword):
    """향상된 키워드 분석 - lablog 방식 참고"""
    print(f"키워드 '{keyword}' 향상된 분석 시작...", file=sys.stderr)
    
    # 1단계: 스마트블록 방식 블로그 검색
    blog_results = search_naver_blogs_multi_strategy(keyword, max_results=3)
    
    if not blog_results:
        print("웹 스크래핑에서 블로그를 찾지 못했습니다", file=sys.stderr)
        return {
            'keyword': keyword,
            'blogs_found': 0,
            'blogs': [],
            'morpheme_pairs': [],
            'semantic_clusters': {}
        }
    
    print(f"웹 스크래핑으로 {len(blog_results)}개 블로그 확보", file=sys.stderr)
    
    # 2단계: 블로그 상세 내용 추출
    blog_contents = []
    for i, blog in enumerate(blog_results):
        print(f"블로그 {i+1} 전체 본문 추출 중...", file=sys.stderr)
        content = extract_blog_content_enhanced(blog['url'])
        if content['length'] > 0:
            content.update(blog)  # title과 strategy 정보 추가
            blog_contents.append(content)
            print(f"블로그 {i+1} 추출 완료 (길이: {content['length']}자)", file=sys.stderr)
    
    # 3단계: 형태소 쌍 분석
    morpheme_pairs, semantic_clusters = analyze_morpheme_pairs_enhanced(blog_contents, keyword)
    
    # 결과 구성
    result = {
        'keyword': keyword,
        'blogs_found': len(blog_contents),
        'blogs': [
            {
                'title': blog['title'],
                'url': blog['url'],
                'content': blog['content'][:500] + '...' if len(blog['content']) > 500 else blog['content'],
                'strategy': blog.get('strategy', '일반 검색')
            }
            for blog in blog_contents
        ],
        'morpheme_pairs': morpheme_pairs,
        'semantic_clusters': semantic_clusters
    }
    
    print(f"향상된 분석 완료: {len(blog_contents)}개 추출", file=sys.stderr)
    return result

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("사용법: python enhanced_blog_analyzer.py '키워드'")
        sys.exit(1)
    
    keyword = sys.argv[1]
    print(f"키워드 분석 시작: {keyword}", file=sys.stderr)
    
    result = analyze_keyword_with_enhanced_strategy(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))