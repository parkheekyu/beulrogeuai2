#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import json
import requests
import re
import time
import urllib.parse
from collections import Counter
from bs4 import BeautifulSoup

def analyze_keyword_accurate(keyword):
    """정확한 키워드 매칭 기반 분석"""
    print(f"키워드 '{keyword}' 정확한 분석 시작...", file=sys.stderr)
    
    try:
        # 1. 네이버 API로 블로그 검색 (정확한 매칭)
        blogs = get_naver_blogs_api(keyword, max_results=10)
        
        if not blogs:
            print("API 검색 결과가 없습니다", file=sys.stderr)
            return {
                "keyword": keyword,
                "blogs_found": 0,
                "blogs_extracted": 0,
                "word_frequency": [],
                "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
                "blog_contents": [],
                "total_words": 0
            }
        
        # 2. 키워드 관련성 필터링 (제목에 키워드가 포함된 것만)
        relevant_blogs = []
        for blog in blogs:
            title = blog.get('title', '').lower()
            keyword_lower = keyword.lower()
            
            # 키워드가 제목에 직접 포함되어 있는지 확인
            if keyword_lower in title:
                relevant_blogs.append(blog)
                print(f"관련 블로그 발견: {blog['title']}", file=sys.stderr)
            else:
                print(f"관련성 없음 제외: {blog['title']}", file=sys.stderr)
        
        if not relevant_blogs:
            print("키워드와 관련된 블로그가 없습니다", file=sys.stderr)
            return {
                "keyword": keyword,
                "blogs_found": len(blogs),
                "blogs_extracted": 0,
                "word_frequency": [],
                "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
                "blog_contents": [],
                "total_words": 0
            }
        
        # 3. 상위 3개만 선택
        selected_blogs = relevant_blogs[:3]
        print(f"분석할 블로그: {len(selected_blogs)}개", file=sys.stderr)
        
        # 4. 블로그 내용 추출
        extracted_blogs = []
        all_content = ""
        
        for i, blog in enumerate(selected_blogs):
            print(f"블로그 {i+1} 내용 추출 중...", file=sys.stderr)
            
            # API에서 제공하는 description 사용
            content = blog.get('description', '')
            
            if content:
                # 텍스트 정리
                content = re.sub(r'<[^>]*>', '', content)  # HTML 태그 제거
                content = re.sub(r'\s+', ' ', content)      # 공백 정리
                content = content.strip()
                
                extracted_blogs.append({
                    'title': blog['title'],
                    'url': blog['link'],
                    'content': content,
                    'length': len(content)
                })
                
                all_content += " " + content
                print(f"블로그 {i+1} 추출 완료 (길이: {len(content)}자)", file=sys.stderr)
            else:
                print(f"블로그 {i+1} 내용 없음", file=sys.stderr)
        
        # 5. 단어 빈도 분석
        word_frequency = analyze_word_frequency(all_content, keyword)
        
        # 6. 검색 의도 분석
        search_intent = analyze_search_intent(keyword, word_frequency)
        
        result = {
            "keyword": keyword,
            "blogs_found": len(blogs),
            "blogs_extracted": len(extracted_blogs),
            "word_frequency": word_frequency,
            "search_intent": search_intent,
            "blog_contents": extracted_blogs,
            "total_words": len(all_content.split())
        }
        
        print(f"정확한 분석 완료: {len(selected_blogs)}개 발견, {len(extracted_blogs)}개 추출", file=sys.stderr)
        return result
        
    except Exception as e:
        print(f"분석 오류: {str(e)}", file=sys.stderr)
        return {
            "keyword": keyword,
            "blogs_found": 0,
            "blogs_extracted": 0,
            "word_frequency": [],
            "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
            "blog_contents": [],
            "total_words": 0
        }

def get_naver_blogs_api(keyword, max_results=10):
    """네이버 API로 블로그 검색"""
    try:
        import os
        client_id = os.environ.get('NAVER_CLIENT_ID')
        client_secret = os.environ.get('NAVER_CLIENT_SECRET')
        
        if not client_id or not client_secret:
            print("네이버 API 키가 설정되지 않았습니다", file=sys.stderr)
            return []
        
        # 정확한 키워드 매칭을 위해 따옴표로 감싸기
        quoted_keyword = f'"{keyword}"'
        encoded_keyword = urllib.parse.quote(quoted_keyword)
        
        url = f"https://openapi.naver.com/v1/search/blog.json?query={encoded_keyword}&display={max_results}&sort=sim"
        
        headers = {
            'X-Naver-Client-Id': client_id,
            'X-Naver-Client-Secret': client_secret
        }
        
        print(f"네이버 API 호출: {url}", file=sys.stderr)
        
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        data = response.json()
        blogs = data.get('items', [])
        
        print(f"API로 {len(blogs)}개 블로그 발견", file=sys.stderr)
        return blogs
        
    except Exception as e:
        print(f"네이버 API 오류: {str(e)}", file=sys.stderr)
        return []

def analyze_word_frequency(content, keyword):
    """단어 빈도 분석"""
    if not content:
        return []
    
    # 한글 단어만 추출 (2글자 이상)
    words = re.findall(r'[가-힣]{2,}', content)
    
    # 불용어 제거
    stop_words = {
        '그리고', '하지만', '그래서', '그런데', '또한', '따라서', '그러나', '그것', '이것', '저것',
        '여기서', '그곳에서', '이곳에서', '때문에', '이후에', '이전에', '동안에', '사이에', '위해서',
        '에서', '에게', '에는', '에도', '에만', '으로', '로서', '에서부터', '까지', '부터',
        '입니다', '습니다', '있습니다', '없습니다', '됩니다', '합니다', '이다', '아니다', '한다',
        '네이버', '블로그', '포스팅', '포스트', '게시글', '글쓴이', '작성자', '이번에', '오늘'
    }
    
    # 키워드 자체도 제외
    stop_words.add(keyword)
    
    # 빈도 계산
    word_counts = Counter(word for word in words if word not in stop_words)
    
    # 상위 20개 반환
    top_words = word_counts.most_common(20)
    
    return [{"word": word, "count": count} for word, count in top_words]

def analyze_search_intent(keyword, word_frequency):
    """검색 의도 분석"""
    if not word_frequency:
        return f"'{keyword}' 관련 정보 탐색 의도"
    
    top_words = [item['word'] for item in word_frequency[:5]]
    top_words_str = ', '.join(top_words)
    
    return f"'{keyword}' 관련 정보를 찾고 있으며, 특히 {top_words_str} 등에 관심이 있어 보입니다."

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("사용법: python accurate_analyzer.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    print(f"키워드 분석 시작: {keyword}", file=sys.stderr)
    
    result = analyze_keyword_accurate(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))