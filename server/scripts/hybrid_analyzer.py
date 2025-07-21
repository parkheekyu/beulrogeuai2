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
    """웹 스크래핑으로 정확한 네이버 검색 순서 파악"""
    try:
        # 네이버 검색 URL
        search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={urllib.parse.quote('\"' + keyword + '\"')}"
        print(f"네이버 웹 검색 URL: {search_url}", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        
        response = requests.get(search_url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 블로그 검색 결과 추출
        blog_results = soup.select('li.bx')
        print(f"발견된 검색 결과: {len(blog_results)}개 (셀렉터: li.bx)", file=sys.stderr)
        
        unique_blogs = []
        seen_urls = set()
        
        for result in blog_results:
            title_elem = result.select_one('a.api_txt_lines.total_tit')
            if not title_elem:
                continue
                
            title = title_elem.get_text(strip=True)
            url = title_elem.get('href', '')
            
            # 네이버 블로그만 처리
            if 'blog.naver.com' in url and url not in seen_urls:
                seen_urls.add(url)
                unique_blogs.append({
                    'title': title,
                    'url': url
                })
                
                if len(unique_blogs) >= max_results:
                    break
        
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