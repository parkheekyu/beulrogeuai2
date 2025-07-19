#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import json
import urllib.request
import urllib.parse
import re
import time
import os
import requests
from collections import Counter
from bs4 import BeautifulSoup

def get_naver_blogs_with_api(keyword, client_id, client_secret, max_results=3):
    """네이버 검색 API를 사용해서 블로그 URL들을 가져오기"""
    try:
        enc_text = urllib.parse.quote(keyword)
        url = f"https://openapi.naver.com/v1/search/blog?query={enc_text}&display={max_results * 3}&sort=sim"
        
        request = urllib.request.Request(url)
        request.add_header("X-Naver-Client-Id", client_id)
        request.add_header("X-Naver-Client-Secret", client_secret)
        
        response = urllib.request.urlopen(request)
        rescode = response.getcode()
        
        if rescode == 200:
            response_body = response.read()
            data = json.loads(response_body.decode('utf-8'))
            
            naver_urls = []
            titles = []
            postdates = []
            
            for item in data['items']:
                if 'blog.naver' in item['link']:
                    # PostView URL로 변환
                    original_url = item['link']
                    if 'PostView.naver' not in original_url:
                        # URL 패턴 변환
                        if '/PostList.naver' in original_url:
                            continue
                        
                        parts = original_url.split('/')
                        if len(parts) >= 5:
                            blog_id = parts[3]
                            log_no = parts[4].split('?')[0]
                            postview_url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
                            naver_urls.append(postview_url)
                    else:
                        naver_urls.append(original_url)
                    
                    # HTML 태그 제거
                    title = re.sub(r'<[^>]*>', '', item['title'])
                    titles.append(title)
                    postdates.append(item['postdate'])
                    
                    if len(naver_urls) >= max_results:
                        break
            
            return naver_urls[:max_results], titles[:max_results], postdates[:max_results]
        else:
            print(f"네이버 API 오류: {rescode}", file=sys.stderr)
            return [], [], []
            
    except Exception as e:
        print(f"네이버 API 호출 오류: {str(e)}", file=sys.stderr)
        return [], [], []

def extract_blog_content_requests(url):
    """requests를 사용해서 블로그 내용 추출 (기존 방식 개선)"""
    try:
        print(f"블로그 URL 처리 중: {url}", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        
        # URL에서 blogId와 logNo 추출
        if 'PostView.naver' in url:
            import urllib.parse
            parsed_url = urllib.parse.urlparse(url)
            query_params = urllib.parse.parse_qs(parsed_url.query)
            
            if 'blogId' in query_params and 'logNo' in query_params:
                blog_id = query_params['blogId'][0]
                log_no = query_params['logNo'][0]
                
                # iframe 내부 URL 직접 접근
                iframe_url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}&redirect=Dlog&widgetTypeCall=true"
                
                response = requests.get(iframe_url, headers=headers, timeout=10)
                response.raise_for_status()
                
                soup = BeautifulSoup(response.text, 'html.parser')
                
                # 다양한 셀렉터로 내용 추출 시도
                content_selectors = [
                    "div.se-main-container",
                    "div.se-component-content", 
                    "div.__se_component_area",
                    "div.blog-content",
                    "div.post-content",
                    "div#postViewArea",
                    "div.post_ct",
                    "div.se-text"
                ]
                
                content = ""
                for selector in content_selectors:
                    elements = soup.select(selector)
                    if elements:
                        content = ' '.join([elem.get_text(strip=True) for elem in elements])
                        break
                
                if not content:
                    # body 전체에서 텍스트 추출
                    body = soup.find('body')
                    if body:
                        # 스크립트와 스타일 태그 제거
                        for script in body(["script", "style"]):
                            script.decompose()
                        content = body.get_text(strip=True)
                
                # 텍스트 정리
                content = re.sub(r'\s+', ' ', content)
                content = content.replace('\u200b', '')  # 제로 폭 공백 제거
                
                return content
        
        return ""
        
    except Exception as e:
        print(f"블로그 내용 추출 오류 ({url}): {str(e)}", file=sys.stderr)
        return ""

def analyze_keyword_with_improved_api(keyword):
    """개선된 네이버 API 기반 키워드 분석"""
    client_id = os.getenv('NAVER_CLIENT_ID')
    client_secret = os.getenv('NAVER_CLIENT_SECRET')
    
    # API 키가 없으면 기존 방식으로 폴백
    if not client_id or not client_secret:
        print("네이버 API 키가 없어 기존 방식으로 진행합니다", file=sys.stderr)
        return fallback_to_existing_method(keyword)
    
    print(f"키워드 '{keyword}' 분석 시작 (네이버 API 사용)...", file=sys.stderr)
    
    # 1. 네이버 API로 블로그 URL 가져오기
    urls, titles, postdates = get_naver_blogs_with_api(keyword, client_id, client_secret)
    
    if not urls:
        print("API 검색 결과가 없어 기존 방식으로 폴백합니다", file=sys.stderr)
        return fallback_to_existing_method(keyword)
    
    print(f"찾은 블로그 URL: {len(urls)}개", file=sys.stderr)
    
    # 2. 각 블로그에서 내용 추출
    all_text = ""
    blog_contents = []
    extracted_count = 0
    
    for i, url in enumerate(urls):
        print(f"블로그 {i+1} 내용 추출 중...", file=sys.stderr)
        
        content = extract_blog_content_requests(url)
        
        if content and len(content) > 100:  # 최소 길이 체크
            all_text += " " + content
            
            blog_contents.append({
                "url": url,
                "title": titles[i] if i < len(titles) else f"블로그 {i+1}",
                "content": content[:500] + ("..." if len(content) > 500 else ""),
                "length": len(content)
            })
            
            extracted_count += 1
            print(f"블로그 {i+1} 추출 완료 (길이: {len(content)}자)", file=sys.stderr)
        else:
            print(f"블로그 {i+1} 내용 추출 실패", file=sys.stderr)
    
    if not all_text.strip():
        print("내용 추출 실패로 기존 방식으로 폴백합니다", file=sys.stderr)
        return fallback_to_existing_method(keyword)
    
    # 3. 단어 빈도 분석
    words = re.findall(r'[가-힣]{2,}', all_text)
    word_counts = Counter(words)
    
    # 상위 50개 단어
    top_words = word_counts.most_common(50)
    
    return {
        "keyword": keyword,
        "blogs_found": len(urls),
        "blogs_extracted": extracted_count,
        "word_frequency": top_words,
        "blog_contents": blog_contents,
        "total_words": len(set(words))
    }

def fallback_to_existing_method(keyword):
    """기존 방식으로 폴백"""
    try:
        # 기존 naver_analyzer.py 임포트 및 실행
        import subprocess
        result = subprocess.run(['python3', 'server/scripts/naver_analyzer.py', keyword], 
                              capture_output=True, text=True, cwd='.')
        
        if result.returncode == 0:
            return json.loads(result.stdout)
        else:
            print(f"기존 방식도 실패: {result.stderr}", file=sys.stderr)
            return {
                "keyword": keyword,
                "blogs_found": 0,
                "blogs_extracted": 0,
                "word_frequency": [],
                "blog_contents": [],
                "total_words": 0,
                "error": "키워드 분석에 실패했습니다"
            }
    except Exception as e:
        print(f"폴백 방식 오류: {str(e)}", file=sys.stderr)
        return {
            "keyword": keyword,
            "blogs_found": 0,
            "blogs_extracted": 0,
            "word_frequency": [],
            "blog_contents": [],
            "total_words": 0,
            "error": "키워드 분석에 실패했습니다"
        }

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("사용법: python improved_naver_analyzer.py <키워드>")
        sys.exit(1)
    
    keyword = sys.argv[1]
    result = analyze_keyword_with_improved_api(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))