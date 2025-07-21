#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import json
import requests
import re
import time
from collections import Counter
from bs4 import BeautifulSoup
from urllib.parse import quote, urljoin
import urllib.parse

def get_naver_blogs_from_web_search(keyword, max_results=3):
    """네이버 웹 검색에서 직접 블로그 URL들을 스크래핑하여 가져오기"""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        
        # 네이버 검색 URL 구성 (정확한 키워드 매칭을 위해 따옴표 추가)
        encoded_keyword = quote(f'"{keyword}"')  # 따옴표로 감싸서 정확한 매칭
        search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={encoded_keyword}"
        
        print(f"네이버 웹 검색 URL: {search_url}", file=sys.stderr)
        
        response = requests.get(search_url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 블로그 검색 결과 찾기
        blog_items = []
        
        # 네이버 블로그 검색 결과를 순서대로 찾기
        # 실제 검색 결과 순서를 유지하기 위해 더 정확한 셀렉터 사용
        selectors = [
            'li.bx',  # 검색 결과 항목
            'div.total_wrap',  # 통합검색 결과
            'div.detail_box'   # 상세 결과
        ]
        
        for selector in selectors:
            result_items = soup.select(selector)
            if result_items:
                print(f"발견된 검색 결과: {len(result_items)}개 (셀렉터: {selector})", file=sys.stderr)
                
                for item in result_items:
                    # 각 검색 결과에서 블로그 링크 찾기
                    blog_links = item.select('a[href*="blog.naver"]')
                    
                    for link in blog_links:
                        href = link.get('href')
                        if not href or 'blog.naver' not in href:
                            continue
                        
                        # 제목 추출 - 검색 결과에서 제목 찾기
                        title = ""
                        
                        # 다양한 방법으로 제목 추출
                        title_selectors = [
                            '.total_tit',
                            '.api_txt_lines.total_tit',
                            '.sh_blog_title',
                            '.title',
                            '.bx_tit'
                        ]
                        
                        for title_sel in title_selectors:
                            title_elem = item.select_one(title_sel)
                            if title_elem:
                                title = title_elem.get_text(strip=True)
                                break
                        
                        # 제목이 없으면 링크 텍스트 사용
                        if not title:
                            title = link.get_text(strip=True)
                        
                        # 제목에서 HTML 태그 제거
                        title = re.sub(r'<[^>]*>', '', title)
                        
                        # 검색 키워드와 관련성 체크
                        if (title and len(title) > 3 and '더보기' not in title and
                            '...' not in title and title != '네이버 블로그'):
                            
                            title_lower = title.lower()
                            keyword_lower = keyword.lower()
                            
                            # 키워드가 제목에 포함되는지 확인
                            if (keyword_lower in title_lower or 
                                any(word in title_lower for word in keyword_lower.split() if len(word) > 1)):
                                blog_items.append({
                                    'url': href,
                                    'title': title
                                })
                                
                                # 3개 이상 찾으면 충분
                                if len(blog_items) >= max_results * 2:
                                    break
                    
                    # 3개 이상 찾으면 충분
                    if len(blog_items) >= max_results * 2:
                        break
                
                # 블로그 결과를 찾았으면 다른 셀렉터는 시도하지 않음
                if blog_items:
                    break
        
        # 중복 제거 및 상위 결과 선택
        unique_blogs = []
        seen_urls = set()
        
        for item in blog_items:
            url = item['url']
            
            # PostView 링크인지 확인
            if 'PostView.naver' not in url:
                if 'blog.naver.com' in url:
                    try:
                        # URL 파싱하여 PostView로 변환 시도
                        if '/PostList.naver' in url or url.endswith('.com') or url.count('/') < 4:
                            continue  # 목록 페이지나 홈페이지는 제외
                        
                        # 경로 형태에서 추출
                        parts = url.replace('https://blog.naver.com/', '').split('/')
                        if len(parts) >= 2:
                            blog_id = parts[0]
                            log_no = parts[1].split('?')[0]
                            url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
                        else:
                            continue  # 변환 불가능한 URL은 제외
                    except Exception as e:
                        print(f"URL 변환 오류: {url}, {e}", file=sys.stderr)
                        continue
                else:
                    continue  # 네이버 블로그가 아닌 URL은 제외
            
            if url not in seen_urls:
                unique_blogs.append({
                    'url': url,
                    'title': item['title']
                })
                seen_urls.add(url)
        
        # 상위 3개만 선택
        selected_blogs = unique_blogs[:max_results]
        print(f"최종 선택된 블로그: {len(selected_blogs)}개", file=sys.stderr)
        for i, blog in enumerate(selected_blogs):
            print(f"  {i+1}위: {blog['title']}", file=sys.stderr)
        
        return selected_blogs
        
    except Exception as e:
        print(f"웹 스크래핑 오류: {str(e)}", file=sys.stderr)
        return []

def extract_blog_content_web(url):
    """블로그 내용과 제목 추출"""
    try:
        print(f"블로그 처리 중: {url}", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 제목 추출
        title_selectors = [
            "div.se-title-text",
            "h3.se-title-text", 
            "div.pcol1 h3",
            "div.post_title",
            "h2.post_title",
            "title"
        ]
        
        extracted_title = ""
        for selector in title_selectors:
            title_elem = soup.select_one(selector)
            if title_elem:
                extracted_title = title_elem.get_text(strip=True)
                if extracted_title and len(extracted_title) > 5:
                    # "네이버 블로그" 같은 불필요한 텍스트 제거
                    if "네이버 블로그" not in extracted_title:
                        break
        
        # 블로그 본문 내용 전체 추출 - 더 완전한 방식
        content = ""
        
        # 1. iframe 방식으로 완전한 내용 추출
        try:
            import urllib.parse
            parsed_url = urllib.parse.urlparse(url)
            query_params = urllib.parse.parse_qs(parsed_url.query)
            
            if 'blogId' in query_params and 'logNo' in query_params:
                blog_id = query_params['blogId'][0]
                log_no = query_params['logNo'][0]
                
                # 여러 방식으로 iframe URL 시도
                iframe_urls = [
                    f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}&redirect=Dlog&widgetTypeCall=true&fromCurrentPage=true",
                    f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}&parentCategoryNo=&categoryNo=&viewDate=&isShowPopularPosts=false&from=postView",
                    f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}",
                    f"https://blog.naver.com/{blog_id}/{log_no}",
                    url  # 원본 URL도 시도
                ]
                
                iframe_content_found = False
                for iframe_url in iframe_urls:
                    try:
                        iframe_response = requests.get(iframe_url, headers=headers, timeout=15)
                        iframe_response.raise_for_status()
                        
                        iframe_soup = BeautifulSoup(iframe_response.text, 'html.parser')
                        
                        # 스크립트, 스타일 등 불필요한 요소 제거
                        for unwanted in iframe_soup(["script", "style", "nav", "header", "footer", "noscript"]):
                            unwanted.decompose()
                        
                        # 블로그 본문 전체 추출 - 모든 텍스트 요소 결합 방식
                        text_containers = [
                            'div.se-main-container',
                            'div.__se_component_area', 
                            'div.se-component-content',
                            'div.se-text',
                            'div.se-component',
                            '#postViewArea',
                            '.post_ct'
                        ]
                        
                        best_content = ""
                        best_length = 0
                        
                        # 1. 개별 컨테이너에서 가장 긴 텍스트 찾기
                        for container_selector in text_containers:
                            container = iframe_soup.select_one(container_selector)
                            if container:
                                # 전체 텍스트 추출 (HTML 태그 제거)
                                container_text = container.get_text(separator=' ', strip=True)
                                
                                # 텍스트 정리
                                container_text = re.sub(r'\s+', ' ', container_text)
                                container_text = container_text.replace('\u200b', '')
                                container_text = container_text.replace('\n', '')
                                
                                # 가장 긴 내용 선택
                                if len(container_text) > best_length:
                                    best_content = container_text
                                    best_length = len(container_text)
                                    print(f"iframe {container_selector}에서 {best_length}자 발견", file=sys.stderr)
                        
                        # 2. 더 포괄적인 텍스트 추출 - 모든 텍스트 노드 수집
                        main_container = iframe_soup.select_one('div.se-main-container')
                        if main_container:
                            # 스크롤 트리거 요소들 제거 (동적 로딩 방지)
                            for lazy_elem in main_container.select('[data-lazy], .lazy-load, .scroll-trigger'):
                                lazy_elem.decompose()
                            
                            # 모든 텍스트가 들어있을 수 있는 요소들을 광범위하게 수집
                            all_text_selectors = [
                                'div.se-component',
                                'div.se-text', 
                                'div.se-text-paragraph',
                                'div[data-module]',
                                'p', 'span', 'div',
                                '.se-text-paragraph',
                                '.se-component-content',
                                '.post-content',
                                '.post-body'
                            ]
                            
                            all_text_parts = []
                            processed_texts = set()  # 중복 방지
                            
                            for selector in all_text_selectors:
                                elements = main_container.select(selector)
                                for elem in elements:
                                    # 하위 요소 없이 직접 텍스트만 가진 요소 우선
                                    elem_text = elem.get_text(separator=' ', strip=True)
                                    
                                    # 의미있는 길이의 텍스트만 수집
                                    if elem_text and len(elem_text) > 20:
                                        # 이미 포함된 텍스트인지 확인 (부분 문자열 체크)
                                        is_duplicate = False
                                        for existing_text in processed_texts:
                                            if elem_text in existing_text or existing_text in elem_text:
                                                if len(elem_text) > len(existing_text):
                                                    # 더 긴 텍스트로 교체
                                                    processed_texts.discard(existing_text)
                                                    break
                                                else:
                                                    is_duplicate = True
                                                    break
                                        
                                        if not is_duplicate:
                                            processed_texts.add(elem_text)
                                            all_text_parts.append(elem_text)
                            
                            if all_text_parts:
                                # 텍스트 길이 순으로 정렬하여 긴 텍스트 우선
                                all_text_parts.sort(key=len, reverse=True)
                                
                                combined_text = ' '.join(all_text_parts)
                                
                                # 문장 단위 중복 제거
                                sentences = combined_text.split('. ')
                                unique_sentences = []
                                seen_sentences = set()
                                
                                for sentence in sentences:
                                    sentence_clean = sentence.strip()
                                    if len(sentence_clean) > 15 and sentence_clean not in seen_sentences:
                                        unique_sentences.append(sentence_clean)
                                        seen_sentences.add(sentence_clean)
                                
                                combined_text = '. '.join(unique_sentences)
                                combined_text = re.sub(r'\s+', ' ', combined_text)
                                combined_text = combined_text.replace('\u200b', '')
                                combined_text = combined_text.replace('\n', '')
                                
                                if len(combined_text) > best_length:
                                    best_content = combined_text
                                    best_length = len(combined_text)
                                    print(f"iframe 포괄적 텍스트 수집에서 {best_length}자 발견", file=sys.stderr)
                        
                        # 충분히 긴 내용이 있으면 사용
                        if best_length > 1000:
                            content = best_content
                            iframe_content_found = True
                            print(f"iframe 최고 품질 {best_length}자 추출 성공", file=sys.stderr)
                            break
                        
                        # 대안: 전체 body에서 블로그 포스트 영역만 추출
                        post_areas = iframe_soup.select('div[id*="post"], article, .post-content, .blog-post')
                        if post_areas and not iframe_content_found:
                            for area in post_areas:
                                area_content = area.get_text(separator=' ', strip=True)
                                if len(area_content) > len(content):
                                    content = area_content
                                    iframe_content_found = True
                                    print(f"iframe 포스트 영역에서 {len(content)}자 추출 성공", file=sys.stderr)
                                    break
                        
                        # 최종 대안: 전체 body에서 추출하되 더 정교하게
                        if not iframe_content_found:
                            body = iframe_soup.find('body')
                            if body:
                                # 더 많은 불필요한 요소들 제거
                                for unwanted in body(['script', 'style', 'nav', 'header', 'footer', 'noscript', 'aside', 
                                                    '.gnb', '.lnb', '.navbar', '.menu', '.sidebar', '.comment', 
                                                    '.ad', '.advertisement', '.banner']):
                                    unwanted.decompose()
                                
                                body_content = body.get_text(separator=' ', strip=True)
                                if len(body_content) > len(content):
                                    content = body_content
                                    iframe_content_found = True
                                    print(f"iframe 전체 body에서 {len(content)}자 추출", file=sys.stderr)
                                    break
                        
                        # 위 방식이 실패하면 전체 body에서 추출
                        if not iframe_content_found:
                            body = iframe_soup.find('body')
                            if body:
                                # 불필요한 요소들 제거
                                for unwanted in body(["script", "style", "nav", "header", "footer", "noscript", "aside"]):
                                    unwanted.decompose()
                                body_content = body.get_text(separator=' ', strip=True)
                                if len(body_content) > len(content):
                                    content = body_content
                                    iframe_content_found = True
                                    break
                                    
                    except Exception as iframe_error:
                        print(f"iframe URL {iframe_url} 시도 실패: {iframe_error}", file=sys.stderr)
                        continue
        except Exception as e:
            print(f"iframe 방식 실패, 기본 방식으로 전환: {e}", file=sys.stderr)
        
        # 2. 기본 방식으로 블로그 본문 전체 추출
        if not content or len(content) < 5000:
            text_containers = [
                'div.se-main-container',
                'div.__se_component_area', 
                'div.se-component-content',
                'div.se-text',
                'div.se-component',
                '#postViewArea',
                '.post_ct'
            ]
            
            best_content = content or ""
            best_length = len(content) if content else 0
            
            # 1. 개별 컨테이너에서 가장 긴 텍스트 찾기
            for container_selector in text_containers:
                container = soup.select_one(container_selector)
                if container:
                    # 전체 텍스트 추출 (HTML 태그 제거)
                    container_text = container.get_text(separator=' ', strip=True)
                    
                    # 텍스트 정리
                    container_text = re.sub(r'\s+', ' ', container_text)
                    container_text = container_text.replace('\u200b', '')
                    container_text = container_text.replace('\n', '')
                    
                    # 가장 긴 내용 선택
                    if len(container_text) > best_length:
                        best_content = container_text
                        best_length = len(container_text)
                        print(f"기본 방식 {container_selector}에서 {best_length}자 발견", file=sys.stderr)
            
            # 2. 기본 방식에서도 포괄적 텍스트 추출
            main_container = soup.select_one('div.se-main-container')
            if main_container:
                # 모든 텍스트가 들어있을 수 있는 요소들을 광범위하게 수집
                all_text_selectors = [
                    'div.se-component',
                    'div.se-text', 
                    'div.se-text-paragraph',
                    'div[data-module]',
                    'p', 'span', 'div',
                    '.se-text-paragraph',
                    '.se-component-content',
                    '.post-content',
                    '.post-body'
                ]
                
                all_text_parts = []
                processed_texts = set()
                
                for selector in all_text_selectors:
                    elements = main_container.select(selector)
                    for elem in elements:
                        elem_text = elem.get_text(separator=' ', strip=True)
                        
                        if elem_text and len(elem_text) > 20:
                            # 중복 체크
                            is_duplicate = False
                            for existing_text in processed_texts:
                                if elem_text in existing_text or existing_text in elem_text:
                                    if len(elem_text) > len(existing_text):
                                        processed_texts.discard(existing_text)
                                        break
                                    else:
                                        is_duplicate = True
                                        break
                            
                            if not is_duplicate:
                                processed_texts.add(elem_text)
                                all_text_parts.append(elem_text)
                
                if all_text_parts:
                    all_text_parts.sort(key=len, reverse=True)
                    combined_text = ' '.join(all_text_parts)
                    
                    # 문장 단위 중복 제거
                    sentences = combined_text.split('. ')
                    unique_sentences = []
                    seen_sentences = set()
                    
                    for sentence in sentences:
                        sentence_clean = sentence.strip()
                        if len(sentence_clean) > 15 and sentence_clean not in seen_sentences:
                            unique_sentences.append(sentence_clean)
                            seen_sentences.add(sentence_clean)
                    
                    combined_text = '. '.join(unique_sentences)
                    combined_text = re.sub(r'\s+', ' ', combined_text)
                    combined_text = combined_text.replace('\u200b', '')
                    combined_text = combined_text.replace('\n', '')
                    
                    if len(combined_text) > best_length:
                        best_content = combined_text
                        best_length = len(combined_text)
                        print(f"기본 방식 포괄적 텍스트 수집에서 {best_length}자 발견", file=sys.stderr)
            
            # 최고 품질 내용 사용
            if best_length > len(content or ""):
                content = best_content
                print(f"기본 방식 최고 품질 {best_length}자 추출 완료", file=sys.stderr)
        
        # 3. Selenium으로 동적 콘텐츠 완전 로딩 후 추출
        if not content or len(content) < 8000:
            try:
                from selenium import webdriver
                from selenium.webdriver.chrome.options import Options
                from selenium.webdriver.common.by import By
                from selenium.webdriver.support.ui import WebDriverWait
                from selenium.webdriver.support import expected_conditions as EC
                
                chrome_options = Options()
                chrome_options.add_argument('--headless')
                chrome_options.add_argument('--no-sandbox')
                chrome_options.add_argument('--disable-dev-shm-usage')
                chrome_options.add_argument('--disable-gpu')
                chrome_options.add_argument('--window-size=1920,1080')
                
                driver = webdriver.Chrome(options=chrome_options)
                driver.get(url)
                
                # 페이지 완전 로딩 대기
                time.sleep(4)
                
                # 스크롤을 통한 지연 로딩 콘텐츠 활성화
                driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
                time.sleep(2)
                driver.execute_script("window.scrollTo(0, 0);")
                time.sleep(2)
                
                # iframe 처리
                try:
                    iframe = driver.find_element(By.ID, "mainFrame")
                    driver.switch_to.frame(iframe)
                    time.sleep(2)
                    
                    # 다시 스크롤로 모든 콘텐츠 로딩
                    driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
                    time.sleep(2)
                    driver.execute_script("window.scrollTo(0, 0);")
                    time.sleep(1)
                    
                except:
                    pass
                
                # 완전히 로딩된 페이지에서 HTML 추출
                selenium_html = driver.page_source
                driver.quit()
                
                selenium_soup = BeautifulSoup(selenium_html, 'html.parser')
                
                # 포괄적 텍스트 추출
                main_container = selenium_soup.select_one('div.se-main-container')
                if main_container:
                    all_text_selectors = [
                        'div.se-component',
                        'div.se-text', 
                        'div.se-text-paragraph',
                        'div[data-module]',
                        'p', 'span', 'div',
                        '.se-text-paragraph',
                        '.se-component-content'
                    ]
                    
                    all_text_parts = []
                    processed_texts = set()
                    
                    for selector in all_text_selectors:
                        elements = main_container.select(selector)
                        for elem in elements:
                            elem_text = elem.get_text(separator=' ', strip=True)
                            
                            if elem_text and len(elem_text) > 25:
                                is_duplicate = False
                                for existing_text in processed_texts:
                                    if elem_text in existing_text or existing_text in elem_text:
                                        if len(elem_text) > len(existing_text):
                                            processed_texts.discard(existing_text)
                                            break
                                        else:
                                            is_duplicate = True
                                            break
                                
                                if not is_duplicate:
                                    processed_texts.add(elem_text)
                                    all_text_parts.append(elem_text)
                    
                    if all_text_parts:
                        all_text_parts.sort(key=len, reverse=True)
                        selenium_content = ' '.join(all_text_parts)
                        
                        # 문장 단위 중복 제거
                        sentences = selenium_content.split('. ')
                        unique_sentences = []
                        seen_sentences = set()
                        
                        for sentence in sentences:
                            sentence_clean = sentence.strip()
                            if len(sentence_clean) > 20 and sentence_clean not in seen_sentences:
                                unique_sentences.append(sentence_clean)
                                seen_sentences.add(sentence_clean)
                        
                        selenium_content = '. '.join(unique_sentences)
                        selenium_content = re.sub(r'\s+', ' ', selenium_content)
                        selenium_content = selenium_content.replace('\u200b', '')
                        selenium_content = selenium_content.replace('\n', '')
                        
                        if len(selenium_content) > len(content):
                            content = selenium_content
                            print(f"Selenium 동적 로딩으로 {len(content)}자 추출 성공", file=sys.stderr)
                
            except Exception as e:
                print(f"Selenium 추출 실패: {e}", file=sys.stderr)
        
        # 4. 구형 블로그 에디터 내용 추출
        if not content:
            old_selectors = [
                "div#postViewArea",
                "div.post_ct", 
                "div.blog-content",
                "div.post-content"
            ]
            
            for selector in old_selectors:
                elem = soup.select_one(selector)
                if elem:
                    content = elem.get_text(separator=' ', strip=True)
                    if content and len(content) > 100:
                        break
        
        # 4. 최후 수단: body 전체에서 추출
        if not content:
            body = soup.find('body')
            if body:
                # 불필요한 요소들 제거
                for unwanted in body(["script", "style", "nav", "footer", "header", "aside", "noscript"]):
                    unwanted.decompose()
                content = body.get_text(separator=' ', strip=True)
        
        # 텍스트 정리
        content = re.sub(r'\s+', ' ', content)
        content = content.replace('\u200b', '')
        
        return {
            'title': extracted_title,
            'content': content
        }
        
    except Exception as e:
        print(f"블로그 내용 추출 오류: {str(e)}", file=sys.stderr)
        return {
            'title': '',
            'content': ''
        }

def analyze_keyword_with_web_scraping(keyword):
    """웹 스크래핑 기반 키워드 분석"""
    print(f"키워드 '{keyword}' 웹 스크래핑 분석 시작...", file=sys.stderr)
    
    # 1. 네이버 웹 검색에서 직접 블로그 URL 가져오기
    blogs = get_naver_blogs_from_web_search(keyword)
    
    if not blogs:
        print("웹 스크래핑 결과가 없습니다", file=sys.stderr)
        return {
            "keyword": keyword,
            "blogs_found": 0,
            "blogs_extracted": 0,
            "word_frequency": [],
            "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
            "blog_contents": [],
            "total_words": 0
        }
    
    # 2. 각 블로그에서 내용 추출
    all_text = ""
    blog_contents = []
    extracted_count = 0
    
    for i, blog in enumerate(blogs):
        print(f"블로그 {i+1} 내용 추출 중...", file=sys.stderr)
        
        blog_data = extract_blog_content_web(blog['url'])
        
        if blog_data and blog_data.get('content') and len(blog_data['content']) > 100:
            content = blog_data['content']
            extracted_title = blog_data.get('title', '')
            
            all_text += " " + content
            
            # 추출된 제목이 있으면 사용, 없으면 웹 검색 제목 사용
            final_title = extracted_title if extracted_title else blog['title']
            
            blog_contents.append({
                "url": blog['url'],
                "title": final_title,
                "content": content[:500],  # 요약용
                "length": len(content)
            })
            
            extracted_count += 1
            print(f"블로그 {i+1} 추출 완료 (길이: {len(content)}자)", file=sys.stderr)
        else:
            print(f"블로그 {i+1} 내용 추출 실패", file=sys.stderr)
    
    if not all_text.strip():
        print("내용 추출 실패", file=sys.stderr)
        return {
            "keyword": keyword,
            "blogs_found": len(blogs),
            "blogs_extracted": 0,
            "word_frequency": [],
            "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
            "blog_contents": [],
            "total_words": 0
        }
    
    # 3. 단어 빈도 분석
    words = re.findall(r'[가-힣]{2,}', all_text)
    
    # 제외 단어 정의
    exclude_words = {
        '그리고', '하지만', '그래서', '그런데', '이렇게', '저렇게', '항상', '보통', '특히',
        '조금', '많이', '아주', '정말', '매우', '너무', '상당히', '약간', '모든', '각각',
        '때문에', '그래도', '하나', '가지', '정도', '위해서', '따라서', '이런', '저런', 
        '어떤', '이것', '저것', '그것', '여기', '저기', '거기', '어디', '언제', '누구',
        '무엇', '어떻게', '왜', '얼마나', '처럼', '같이', '만큼', '까지', '부터', '에서',
        '입니다', '습니다', '해요', '이에요', '네요', '하고', '또는', '혹은', '이제', 
        '지금', '오늘', '생각', '마음', '기분', '상황', '경우', '때문', '이유', '목적',
        '결과', '방법', '과정', '시간', '동안', '계속', '다시', '정말', '진짜', '사실'
    }
    
    # 필터링
    filtered_words = []
    for word in words:
        if (len(word) >= 2 and 
            word not in exclude_words and 
            not re.match(r'^[가-힣]*[은는이가을를에서의도로부터까지만]$', word) and
            not re.match(r'^[가-힣]*[하다지다되다같다]$', word) and
            not word.endswith('적으로') and
            not word.endswith('하게')):
            filtered_words.append(word)
    
    word_counts = Counter(filtered_words)
    
    # 명사형 단어 선별
    noun_like_words = []
    for word, count in word_counts.most_common(50):
        if (not word.endswith('다') and 
            not word.endswith('기') and
            not word.endswith('게') and
            not word.endswith('히') and
            len(word) >= 2 and
            count >= 2):
            noun_like_words.append((word, count))
    
    top_words = noun_like_words[:20]
    
    # 검색의도 분석
    search_intent = analyze_search_intent(keyword, top_words[:10])
    
    return {
        "keyword": keyword,
        "blogs_found": len(blogs),
        "blogs_extracted": extracted_count,
        "word_frequency": top_words,
        "search_intent": search_intent,
        "blog_contents": blog_contents,
        "total_words": len(set(filtered_words))
    }

def analyze_search_intent(keyword, top_keywords):
    """검색의도 분석"""
    try:
        keyword_lower = keyword.lower()
        top_words = [word for word, count in top_keywords] if top_keywords else []
        
        # 교육/학원 관련 의도 패턴
        education_patterns = {
            '학원': '학원 선택 및 교육 서비스 비교 의도',
            '교육': '교육 프로그램 및 학습 방법 탐색 의도',
            '수업': '수업 방식 및 커리큘럼 정보 탐색 의도',
            '강의': '강의 내용 및 강사 정보 파악 의도'
        }
        
        # 기술/스킬 관련 의도 패턴
        skill_patterns = {
            '스피치': '발표 및 소통 능력 향상을 위한 학습 의도',
            '발표': '발표 기술 및 자신감 향상 학습 의도',
            '면접': '면접 준비 및 실전 대응 능력 향상 의도'
        }
        
        # 키워드 매칭으로 의도 파악
        intent = ""
        for pattern, description in education_patterns.items():
            if pattern in keyword_lower or any(pattern in word for word in top_words):
                intent = description
                break
                
        if not intent:
            for pattern, description in skill_patterns.items():
                if pattern in keyword_lower or any(pattern in word for word in top_words):
                    intent = description
                    break
        
        if not intent:
            intent = f"'{keyword}' 관련 정보 및 해결방안 탐색을 통한 학습 및 개선 의도"
            
        return intent
        
    except Exception as e:
        print(f"검색의도 분석 오류: {str(e)}", file=sys.stderr)
        return f"'{keyword}' 관련 정보 탐색 의도"

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("사용법: python web_scraping_analyzer.py <키워드>")
        sys.exit(1)
    
    keyword = sys.argv[1]
    result = analyze_keyword_with_web_scraping(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))