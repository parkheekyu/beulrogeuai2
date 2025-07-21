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

def analyze_keyword_with_ordered_api(keyword):
    """순서가 정확한 API 기반 키워드 분석"""
    print(f"키워드 '{keyword}' 순서 정확한 API 분석 시작...", file=sys.stderr)
    
    try:
        # 1. 웹 스크래핑으로 정확한 순서의 블로그 URL 확보
        ordered_blogs = get_ordered_blog_urls(keyword)
        
        if not ordered_blogs:
            print("웹 스크래핑에서 블로그를 찾지 못했습니다", file=sys.stderr)
            return create_empty_result(keyword)
        
        # 2. 네이버 API로 더 많은 블로그 정보 가져오기
        api_blogs = get_naver_blogs_api(keyword, max_results=30)
        
        if not api_blogs:
            print("API에서 블로그를 찾지 못했습니다", file=sys.stderr)
            return create_empty_result(keyword)
        
        # 3. 웹 스크래핑 순서와 API 결과 매칭
        matched_blogs = match_blogs_by_order(ordered_blogs, api_blogs)
        
        if not matched_blogs:
            print("순서 매칭된 블로그가 없습니다", file=sys.stderr)
            return create_empty_result(keyword)
        
        # 4. 상위 3개 블로그 내용 추출
        extracted_blogs = []
        all_content = ""
        
        for i, blog in enumerate(matched_blogs[:3]):
            print(f"블로그 {i+1} 내용 추출 중...", file=sys.stderr)
            
            # API description + 웹 스크래핑 보완
            content = get_enhanced_blog_content(blog)
            
            if content:
                extracted_blogs.append({
                    'title': clean_html_tags(blog.get('title', '')),
                    'url': blog.get('link', ''),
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
            "blogs_found": len(api_blogs),
            "blogs_extracted": len(extracted_blogs),
            "word_frequency": word_frequency,
            "search_intent": search_intent,
            "blog_contents": extracted_blogs,
            "total_words": len(all_content.split())
        }
        
        print(f"순서 정확한 API 분석 완료: {len(matched_blogs)}개 매칭, {len(extracted_blogs)}개 추출", file=sys.stderr)
        return result
        
    except Exception as e:
        print(f"분석 오류: {str(e)}", file=sys.stderr)
        return create_empty_result(keyword)

def get_ordered_blog_urls(keyword):
    """웹 스크래핑으로 정확한 순서의 블로그 URL 가져오기"""
    try:
        # 네이버 뷰 탭 검색 URL (정확한 키워드 매칭)
        quoted_keyword = urllib.parse.quote('"' + keyword + '"')
        search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={quoted_keyword}"
        print(f"웹 스크래핑 URL: {search_url}", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        
        response = requests.get(search_url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        blog_items = []
        
        # 여러 셀렉터 시도 (검증된 방식)
        selectors = ['li.bx', 'div.total_wrap', 'li.total']
        
        for selector in selectors:
            results = soup.select(selector)
            print(f"셀렉터 '{selector}': {len(results)}개 결과", file=sys.stderr)
            
            if results:
                for result in results:
                    links = result.find_all('a', href=True)
                    
                    for link in links:
                        href = link.get('href', '')
                        
                        if 'blog.naver.com' in href:
                            title = link.get_text(strip=True)
                            title = re.sub(r'<[^>]*>', '', title)
                            
                            if (title and len(title) > 3 and '더보기' not in title and
                                '...' not in title and title != '네이버 블로그'):
                                
                                title_lower = title.lower()
                                keyword_lower = keyword.lower()
                                
                                if (keyword_lower in title_lower or 
                                    any(word in title_lower for word in keyword_lower.split() if len(word) > 1)):
                                    
                                    # PostView URL로 변환
                                    postview_url = convert_to_postview_url(href)
                                    if postview_url:
                                        blog_items.append({
                                            'url': postview_url,
                                            'title': title,
                                            'original_url': href
                                        })
                                        
                                        if len(blog_items) >= 10:  # 상위 10개만
                                            break
                        
                        if len(blog_items) >= 10:
                            break
                    
                    if len(blog_items) >= 10:
                        break
                
                if blog_items:
                    break
        
        # 중복 제거
        unique_blogs = []
        seen_urls = set()
        
        for item in blog_items:
            if item['url'] not in seen_urls:
                unique_blogs.append(item)
                seen_urls.add(item['url'])
        
        print(f"웹 스크래핑으로 {len(unique_blogs)}개 순서 확보", file=sys.stderr)
        return unique_blogs
        
    except Exception as e:
        print(f"웹 스크래핑 오류: {str(e)}", file=sys.stderr)
        return []

def convert_to_postview_url(url):
    """일반 URL을 PostView URL로 변환"""
    try:
        if 'PostView.naver' in url:
            return url
        
        if 'blog.naver.com' in url:
            # 경로 형태에서 추출
            if '/PostList.naver' in url or url.endswith('.com') or url.count('/') < 4:
                return None  # 목록 페이지나 홈페이지는 제외
            
            parts = url.replace('https://blog.naver.com/', '').split('/')
            if len(parts) >= 2:
                blog_id = parts[0]
                log_no = parts[1].split('?')[0]
                return f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
        
        return None
    except:
        return None

def get_naver_blogs_api(keyword, max_results=30):
    """네이버 API로 블로그 검색 (더 많은 결과)"""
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

def match_blogs_by_order(ordered_blogs, api_blogs):
    """웹 스크래핑 순서와 API 결과 매칭"""
    matched_blogs = []
    
    for i, ordered_blog in enumerate(ordered_blogs):
        ordered_url = ordered_blog['url']
        ordered_title = ordered_blog['title'].lower()
        
        # API 결과에서 매칭되는 블로그 찾기
        best_match = None
        best_score = 0
        
        for api_blog in api_blogs:
            api_url = api_blog.get('link', '')
            api_title = clean_html_tags(api_blog.get('title', '')).lower()
            
            # URL 매칭 시도
            if ordered_url == api_url:
                matched_blogs.append(api_blog)
                print(f"URL 매칭 성공 {i+1}위: {api_blog.get('title', '')}", file=sys.stderr)
                break
            
            # 제목 유사도 매칭
            title_similarity = calculate_title_similarity(ordered_title, api_title)
            if title_similarity > best_score and title_similarity > 0.7:
                best_match = api_blog
                best_score = title_similarity
        
        # URL 매칭 실패시 최고 유사도 제목 사용
        if len(matched_blogs) == i and best_match:
            matched_blogs.append(best_match)
            print(f"제목 매칭 성공 {i+1}위: {best_match.get('title', '')} (유사도: {best_score:.2f})", file=sys.stderr)
        
        # 매칭 실패시 웹 스크래핑 정보로 더미 생성
        if len(matched_blogs) == i:
            dummy_blog = {
                'title': ordered_blog['title'],
                'link': ordered_blog['url'],
                'description': f"{ordered_blog['title']} 관련 내용입니다.",
                'bloggername': '',
                'bloggerlink': '',
                'postdate': ''
            }
            matched_blogs.append(dummy_blog)
            print(f"더미 생성 {i+1}위: {ordered_blog['title']}", file=sys.stderr)
    
    return matched_blogs

def calculate_title_similarity(title1, title2):
    """제목 유사도 계산"""
    try:
        # 공통 단어 비율 계산
        words1 = set(re.findall(r'[가-힣]+', title1))
        words2 = set(re.findall(r'[가-힣]+', title2))
        
        if not words1 or not words2:
            return 0
        
        common_words = words1.intersection(words2)
        total_words = words1.union(words2)
        
        return len(common_words) / len(total_words)
    except:
        return 0

def get_enhanced_blog_content(blog):
    """API description + 웹 스크래핑으로 향상된 블로그 내용 추출"""
    content = ""
    
    # 1. 웹 스크래핑으로 전체 본문 우선 시도
    try:
        url = blog.get('link', '')
        if url and 'blog.naver.com' in url:
            scraped_content = scrape_blog_content(url)
            if scraped_content and len(scraped_content) > 200:
                content = scraped_content
                print(f"웹 스크래핑으로 {len(content)}자 추출 성공", file=sys.stderr)
    except Exception as e:
        print(f"웹 스크래핑 실패: {e}", file=sys.stderr)
    
    # 2. 웹 스크래핑 실패시 API description 사용
    if not content:
        api_description = blog.get('description', '')
        if api_description:
            content = clean_html_tags(api_description)
            content = re.sub(r'\s+', ' ', content).strip()
            print(f"API description으로 {len(content)}자 추출", file=sys.stderr)
    
    return content

def scrape_blog_content(url):
    """블로그 웹 스크래핑으로 전체 내용 추출"""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        
        response = requests.get(url, headers=headers, timeout=15)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 1. 스마트에디터 내용 추출 (최신 블로그)
        main_container = soup.select_one('div.se-main-container')
        if main_container:
            # 모든 텍스트 컴포넌트 추출
            text_elements = main_container.select('div.se-component, div.se-text, div.se-text-paragraph, p, span')
            
            all_text_parts = []
            processed_texts = set()
            
            for elem in text_elements:
                elem_text = elem.get_text(separator=' ', strip=True)
                
                # 의미있는 텍스트만 추출 (20자 이상)
                if elem_text and len(elem_text) > 20:
                    # 중복 제거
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
                # 긴 텍스트부터 정렬
                all_text_parts.sort(key=len, reverse=True)
                content = ' '.join(all_text_parts)
                
                # 문장 단위 중복 제거
                sentences = content.split('. ')
                unique_sentences = []
                seen_sentences = set()
                
                for sentence in sentences:
                    sentence_clean = sentence.strip()
                    if len(sentence_clean) > 15 and sentence_clean not in seen_sentences:
                        unique_sentences.append(sentence_clean)
                        seen_sentences.add(sentence_clean)
                
                final_content = '. '.join(unique_sentences)
                final_content = re.sub(r'\s+', ' ', final_content).strip()
                
                if len(final_content) > 200:
                    return final_content[:3000]  # 최대 3000자
        
        # 2. 구형 블로그 에디터 내용 추출
        legacy_selectors = [
            'div#postViewArea',
            'div.post_ct', 
            'div.blog-content',
            'div.post-content'
        ]
        
        for selector in legacy_selectors:
            elem = soup.select_one(selector)
            if elem:
                content = elem.get_text(separator=' ', strip=True)
                content = re.sub(r'\s+', ' ', content).strip()
                if content and len(content) > 200:
                    return content[:3000]
        
        # 3. 최후 수단: body 전체에서 추출
        body = soup.find('body')
        if body:
            # 불필요한 요소들 제거
            for unwanted in body(["script", "style", "nav", "footer", "header", "aside", "noscript"]):
                unwanted.decompose()
            
            content = body.get_text(separator=' ', strip=True)
            content = re.sub(r'\s+', ' ', content).strip()
            
            if len(content) > 200:
                return content[:3000]
        
        return ""
        
    except Exception as e:
        print(f"스크래핑 오류: {e}", file=sys.stderr)
        return ""

def clean_html_tags(text):
    """HTML 태그 완전 제거 및 텍스트 정리"""
    if not text:
        return ""
    
    # HTML 태그 제거
    text = re.sub(r'<[^>]*>', '', text)
    
    # HTML 엔티티 변환
    text = text.replace('&lt;', '<')
    text = text.replace('&gt;', '>')
    text = text.replace('&amp;', '&')
    text = text.replace('&quot;', '"')
    text = text.replace('&#39;', "'")
    text = text.replace('&nbsp;', ' ')
    
    # 불필요한 공백 정리
    text = re.sub(r'\s+', ' ', text)
    text = text.strip()
    
    return text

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
        '네이버', '블로그', '포스팅', '포스트', '게시글', '글쓴이', '작성자', '이번에', '오늘',
        '관련', '내용'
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

def create_empty_result(keyword):
    """빈 결과 생성"""
    return {
        "keyword": keyword,
        "blogs_found": 0,
        "blogs_extracted": 0,
        "word_frequency": [],
        "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
        "blog_contents": [],
        "total_words": 0
    }

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("사용법: python ordered_api_analyzer.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    print(f"키워드 분석 시작: {keyword}", file=sys.stderr)
    
    result = analyze_keyword_with_ordered_api(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))