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

def get_naver_blogs_from_web_search(keyword, max_results=3):
    """웹 스크래핑으로 정확한 네이버 검색 순서 파악 (web_scraping_analyzer.py 검증된 방식 완전 복사)"""
    try:
        # 네이버 뷰 탭 검색 URL (정확한 키워드 매칭)
        quoted_keyword = urllib.parse.quote('"' + keyword + '"')
        search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={quoted_keyword}"
        print(f"네이버 웹 검색 URL: {search_url}", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        
        response = requests.get(search_url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # web_scraping_analyzer.py와 동일한 로직
        blog_items = []
        
        # 여러 셀렉터 시도 (검증된 방식)
        selectors = [
            'li.bx',           # 기본 셀렉터
            'div.total_wrap',  # 대안 셀렉터 1  
            'li.total'         # 대안 셀렉터 2
        ]
        
        for selector in selectors:
            results = soup.select(selector)
            print(f"셀렉터 '{selector}': {len(results)}개 결과", file=sys.stderr)
            
            if results:
                for result in results:
                    # 모든 링크 찾기
                    links = result.find_all('a', href=True)
                    
                    for link in links:
                        href = link.get('href', '')
                        
                        # 네이버 블로그 링크만 처리
                        if 'blog.naver.com' in href:
                            # 제목 추출
                            title = link.get_text(strip=True)
                            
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

def get_blog_content_with_api(url, client_id, client_secret):
    """네이버 API로 블로그 본문 가져오기"""
    try:
        print(f"API로 블로그 본문 추출 중: {url}", file=sys.stderr)
        
        # URL에서 blogId와 logNo 추출
        parsed_url = urllib.parse.urlparse(url)
        query_params = urllib.parse.parse_qs(parsed_url.query)
        
        if 'blogId' in query_params and 'logNo' in query_params:
            blog_id = query_params['blogId'][0]
            log_no = query_params['logNo'][0]
            
            # 블로그 API로 상세 내용 가져오기
            enc_text = urllib.parse.quote(f'site:blog.naver.com/{blog_id}/{log_no}')
            api_url = f"https://openapi.naver.com/v1/search/blog?query={enc_text}&display=1&start=1"
            
            request = urllib.request.Request(api_url)
            request.add_header("X-Naver-Client-Id", client_id)
            request.add_header("X-Naver-Client-Secret", client_secret)
            
            response = urllib.request.urlopen(request)
            rescode = response.getcode()
            
            if rescode == 200:
                response_body = response.read()
                data = json.loads(response_body.decode('utf-8'))
                
                if data.get('items'):
                    item = data['items'][0]
                    
                    # API에서 제공하는 완전한 본문 내용
                    content = item.get('description', '')
                    title = re.sub(r'<[^>]*>', '', item.get('title', ''))
                    
                    # HTML 태그 제거
                    content = re.sub(r'<[^>]*>', '', content)
                    content = content.replace('&quot;', '"').replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
                    
                    print(f"API로 {len(content)}자 본문 추출 성공", file=sys.stderr)
                    
                    return {
                        'title': title,
                        'content': content
                    }
        
        return {'title': '', 'content': ''}
        
    except Exception as e:
        print(f"API 본문 추출 오류: {str(e)}", file=sys.stderr)
        return {'title': '', 'content': ''}

def analyze_keyword_with_hybrid_approach(keyword):
    """하이브리드 방식: 웹 스크래핑 + API"""
    print(f"키워드 '{keyword}' 하이브리드 분석 시작...", file=sys.stderr)
    
    # 환경변수에서 API 키 가져오기
    client_id = os.environ.get('NAVER_CLIENT_ID')
    client_secret = os.environ.get('NAVER_CLIENT_SECRET')
    
    if not client_id or not client_secret:
        print("네이버 API 키가 설정되지 않았습니다", file=sys.stderr)
        return {
            "keyword": keyword,
            "blogs_found": 0,
            "blogs_extracted": 0,
            "word_frequency": [],
            "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
            "blog_contents": [],
            "total_words": 0
        }
    
    # 1. 웹 스크래핑으로 정확한 검색 순서 파악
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
    
    # 2. API로 각 블로그의 완전한 본문 추출
    blog_contents = []
    all_content = ""
    extracted_count = 0
    
    for i, blog in enumerate(blogs):
        print(f"블로그 {i+1} 내용 추출 중...", file=sys.stderr)
        blog_data = get_blog_content_with_api(blog['url'], client_id, client_secret)
        
        if blog_data['content']:
            blog_info = {
                'title': blog_data['title'] or blog['title'],
                'url': blog['url'],
                'content': blog_data['content']
            }
            blog_contents.append(blog_info)
            all_content += " " + blog_data['content']
            extracted_count += 1
            
            print(f"블로그 {i+1} 추출 완료 (길이: {len(blog_data['content'])}자)", file=sys.stderr)
        else:
            print(f"블로그 {i+1} 추출 실패", file=sys.stderr)
    
    # 3. 키워드 빈도 분석
    if all_content:
        words = re.findall(r'[가-힣]{2,}', all_content)
        word_count = Counter(words)
        
        # 상위 20개 키워드
        top_words = word_count.most_common(20)
        word_frequency = [{"word": word, "count": count} for word, count in top_words]
        
        # 검색 의도 분석
        search_intent = f"'{keyword}' 관련 정보를 찾고 있으며, 특히 "
        if extracted_count > 0:
            common_themes = [word for word, count in top_words[:5]]
            search_intent += ", ".join(common_themes) + " 등에 관심이 있어 보입니다."
        else:
            search_intent += "구체적인 해결방안을 찾고 있어 보입니다."
    else:
        word_frequency = []
        search_intent = f"'{keyword}' 관련 정보 탐색 의도"
    
    result = {
        "keyword": keyword,
        "blogs_found": len(blogs),
        "blogs_extracted": extracted_count,
        "word_frequency": word_frequency,
        "search_intent": search_intent,
        "blog_contents": blog_contents,
        "total_words": len(all_content.split()) if all_content else 0
    }
    
    print(f"하이브리드 분석 완료: {len(blogs)}개 발견, {extracted_count}개 추출", file=sys.stderr)
    return result

def main():
    if len(sys.argv) != 2:
        print("사용법: python hybrid_analyzer.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    print(f"키워드 분석 시작: {keyword}", file=sys.stderr)
    
    result = analyze_keyword_with_hybrid_approach(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()