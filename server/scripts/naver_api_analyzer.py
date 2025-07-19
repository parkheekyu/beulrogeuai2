#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import json
import urllib.request
import urllib.parse
import re
import time
import os
from collections import Counter
from bs4 import BeautifulSoup
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager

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
                        # URL 패턴 변환 (예: blog.naver.com/userid/id -> PostView.naver)
                        if '/PostList.naver' in original_url:
                            continue  # PostList는 건너뛰기
                        
                        parts = original_url.split('/')
                        if len(parts) >= 5:
                            blog_id = parts[3]
                            log_no = parts[4].split('?')[0]
                            postview_url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
                            naver_urls.append(postview_url)
                        else:
                            naver_urls.append(original_url)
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

def setup_chrome_driver():
    """Chrome 드라이버 설정"""
    options = Options()
    options.add_argument('--headless')
    options.add_argument('--no-sandbox')
    options.add_argument('--disable-dev-shm-usage')
    options.add_argument('--disable-gpu')
    options.add_argument('--disable-web-security')
    options.add_argument('--allow-running-insecure-content')
    options.add_experimental_option("excludeSwitches", ["enable-automation"])
    options.add_experimental_option("useAutomationExtension", False)
    
    try:
        # ChromeDriverManager를 사용해서 드라이버 경로 가져오기
        driver_path = ChromeDriverManager().install()
        service = webdriver.chrome.service.Service(driver_path)
        driver = webdriver.Chrome(service=service, options=options)
        driver.implicitly_wait(3)
        return driver
    except Exception as e:
        print(f"Chrome 드라이버 설정 오류: {str(e)}", file=sys.stderr)
        return None

def extract_blog_content_selenium(url, driver):
    """Selenium을 사용해서 블로그 내용 추출"""
    try:
        print(f"블로그 URL 처리 중: {url}", file=sys.stderr)
        driver.get(url)
        time.sleep(3)  # 페이지 로딩 대기
        
        try:
            # iframe 찾기 및 전환
            iframe = driver.find_element(By.ID, "mainFrame")
            driver.switch_to.frame(iframe)
        except:
            # iframe이 없는 경우는 그대로 진행
            pass
        
        # 페이지 소스 가져오기
        source = driver.page_source
        soup = BeautifulSoup(source, 'html.parser')
        
        # 다양한 셀렉터로 내용 추출 시도
        content_selectors = [
            "div.se-main-container",
            "div.se-component-content",
            "div.__se_component_area",
            "div.blog-content",
            "div.post-content",
            "div#postViewArea",
            "div.post_ct"
        ]
        
        content = ""
        for selector in content_selectors:
            elements = soup.select(selector)
            if elements:
                content = ' '.join([elem.get_text(strip=True) for elem in elements])
                break
        
        if not content:
            # 전체 body에서 텍스트 추출
            body = soup.find('body')
            if body:
                content = body.get_text(strip=True)
        
        # 텍스트 정리
        content = re.sub(r'\s+', ' ', content)
        content = content.replace('\u200b', '')  # 제로 폭 공백 제거
        
        # 기본 프레임으로 돌아가기
        driver.switch_to.default_content()
        
        return content
        
    except Exception as e:
        print(f"블로그 내용 추출 오류 ({url}): {str(e)}", file=sys.stderr)
        driver.switch_to.default_content()
        return ""

def analyze_keyword_with_api(keyword):
    """네이버 API를 사용한 키워드 분석"""
    client_id = os.getenv('NAVER_CLIENT_ID')
    client_secret = os.getenv('NAVER_CLIENT_SECRET')
    
    if not client_id or not client_secret:
        return {
            "keyword": keyword,
            "blogs_found": 0,
            "blogs_extracted": 0,
            "word_frequency": [],
            "blog_contents": [],
            "total_words": 0,
            "error": "네이버 API 키가 설정되지 않았습니다"
        }
    
    print(f"키워드 '{keyword}' 분석 시작 (네이버 API 사용)...", file=sys.stderr)
    
    # 1. 네이버 API로 블로그 URL 가져오기
    urls, titles, postdates = get_naver_blogs_with_api(keyword, client_id, client_secret)
    
    if not urls:
        return {
            "keyword": keyword,
            "blogs_found": 0,
            "blogs_extracted": 0,
            "word_frequency": [],
            "blog_contents": [],
            "total_words": 0,
            "error": "검색 결과를 찾을 수 없습니다"
        }
    
    print(f"찾은 블로그 URL: {len(urls)}개", file=sys.stderr)
    
    # 2. Selenium 드라이버 설정
    driver = setup_chrome_driver()
    if not driver:
        return {
            "keyword": keyword,
            "blogs_found": len(urls),
            "blogs_extracted": 0,
            "word_frequency": [],
            "blog_contents": [],
            "total_words": 0,
            "error": "Chrome 드라이버를 설정할 수 없습니다"
        }
    
    # 3. 각 블로그에서 내용 추출
    all_text = ""
    blog_contents = []
    extracted_count = 0
    
    try:
        for i, url in enumerate(urls):
            print(f"블로그 {i+1} 내용 추출 중...", file=sys.stderr)
            
            content = extract_blog_content_selenium(url, driver)
            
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
    
    finally:
        driver.quit()
    
    if not all_text.strip():
        return {
            "keyword": keyword,
            "blogs_found": len(urls),
            "blogs_extracted": 0,
            "word_frequency": [],
            "blog_contents": [],
            "total_words": 0,
            "error": "블로그 내용을 추출할 수 없습니다"
        }
    
    # 4. 단어 빈도 분석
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

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("사용법: python naver_api_analyzer.py <키워드>")
        sys.exit(1)
    
    keyword = sys.argv[1]
    result = analyze_keyword_with_api(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))