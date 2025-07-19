#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import requests
from bs4 import BeautifulSoup
import re
import json
import sys
import urllib.parse
from collections import Counter
from urllib.parse import urljoin, urlparse
import time

class NaverBlogAnalyzer:
    def __init__(self):
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)

    def search_naver_blogs(self, keyword, count=3):
        """네이버에서 블로그 검색하여 실제 포스트 URL 추출"""
        search_url = f"https://search.naver.com/search.naver?where=blog&query={keyword}&start=1"
        
        try:
            response = self.session.get(search_url)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            blog_links = []
            
            # 네이버 블로그 검색 결과에서 링크 추출 - 더 포괄적인 방법
            # 모든 링크에서 blog.naver.com 포함된 것들 찾기
            all_links = soup.find_all('a', href=True)
            
            print(f"전체 링크 수: {len(all_links)}", file=sys.stderr)
            
            for link in all_links:
                if len(blog_links) >= count:
                    break
                    
                href = link.get('href')
                if href and 'blog.naver.com' in href:
                    # 네이버 검색 리디렉션 URL 처리
                    if href.startswith('/url?'):
                        # URL 파라미터에서 실제 URL 추출
                        try:
                            parsed = urllib.parse.parse_qs(href.split('?')[1])
                            if 'url' in parsed:
                                href = urllib.parse.unquote(parsed['url'][0])
                        except:
                            continue
                    elif href.startswith('//'):
                        href = 'https:' + href
                    elif href.startswith('/'):
                        continue  # 상대 경로는 스킵
                    
                    # 중복 제거 및 유효한 블로그 URL인지 확인
                    if href not in blog_links and 'blog.naver.com' in href:
                        # PostView URL이면 바로 추가
                        if '/PostView.' in href:
                            blog_links.append(href)
                            print(f"PostView URL 추가: {href}", file=sys.stderr)
                        else:
                            # 일반 블로그 URL이면 포스트 번호가 있는지 확인
                            url_parts = href.split('/')
                            if len(url_parts) >= 5 and url_parts[4].isdigit():
                                # 블로그ID/포스트번호 형태면 PostView로 변환
                                blog_id = url_parts[3]
                                post_no = url_parts[4]
                                post_url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={post_no}"
                                if post_url not in blog_links:
                                    blog_links.append(post_url)
                                    print(f"변환된 PostView URL 추가: {post_url}", file=sys.stderr)
            
            # 여전히 부족하면 일반 블로그 홈에서 최신 포스트 찾기
            if len(blog_links) < count:
                home_urls = []
                for link in all_links:
                    href = link.get('href')
                    if href and 'blog.naver.com' in href and '/PostView.' not in href:
                        if href not in home_urls and len(home_urls) < count:
                            home_urls.append(href)
                
                for home_url in home_urls:
                    if len(blog_links) >= count:
                        break
                    try:
                        post_url = self.get_latest_post_url(home_url)
                        if post_url and post_url not in blog_links:
                            blog_links.append(post_url)
                            print(f"블로그 홈에서 추출한 포스트: {post_url}", file=sys.stderr)
                    except:
                        pass
            
            print(f"최종 추출된 블로그 포스트 링크: {blog_links}", file=sys.stderr)
            return blog_links[:count]
            
        except Exception as e:
            print(f"블로그 검색 중 오류: {e}", file=sys.stderr)
            return []

    def get_latest_post_url(self, blog_home_url):
        """블로그 홈페이지에서 최신 포스트 URL 추출"""
        try:
            response = self.session.get(blog_home_url)
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # 최신 포스트 링크 찾기
            post_links = soup.select('a[href*="/PostView."]')
            if post_links:
                href = post_links[0].get('href')
                if href.startswith('/'):
                    href = urljoin(blog_home_url, href)
                return href
        except:
            pass
        return None

    def extract_blog_content(self, blog_url):
        """개별 블로그 포스트 내용 추출"""
        try:
            print(f"블로그 URL 처리 중: {blog_url}", file=sys.stderr)
            
            # 네이버 검색 결과 리디렉션 URL 처리
            if 'search.naver.com' in blog_url or 'cr.shopping.naver.com' in blog_url:
                # 리디렉션 URL에서 실제 블로그 URL 추출
                try:
                    redirect_response = self.session.get(blog_url, allow_redirects=True, timeout=10)
                    final_url = redirect_response.url
                    if 'blog.naver.com' in final_url:
                        blog_url = final_url
                        print(f"리디렉션된 URL: {blog_url}", file=sys.stderr)
                except Exception as redirect_error:
                    print(f"리디렉션 처리 중 오류: {redirect_error}", file=sys.stderr)
            
            # URL이 PostView 형태가 아니면 변환 시도
            if 'blog.naver.com' in blog_url and '/PostView.' not in blog_url:
                # 블로그 ID와 포스트 번호 추출 시도
                try:
                    url_parts = blog_url.split('/')
                    if len(url_parts) >= 4:
                        blog_id = url_parts[3]
                        if len(url_parts) >= 5 and url_parts[4].isdigit():
                            post_no = url_parts[4]
                            blog_url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={post_no}"
                            print(f"URL 변환: {blog_url}", file=sys.stderr)
                except Exception as url_error:
                    print(f"URL 변환 중 오류: {url_error}", file=sys.stderr)
            
            # 모바일 버전 처리
            if 'm.blog.naver.com' in blog_url:
                blog_url = blog_url.replace('m.blog.naver.com', 'blog.naver.com')
            
            time.sleep(2)  # 요청 간격 늘림
            response = self.session.get(blog_url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # 제목 추출
            title_selectors = [
                '.se-title-text',
                '.pcol1',
                'h1',
                '.post_title',
                '.blog_title'
            ]
            
            title = ""
            for selector in title_selectors:
                title_elem = soup.select_one(selector)
                if title_elem:
                    title = title_elem.get_text(strip=True)
                    break
            
            # 본문 내용 추출 (더 많은 선택자 시도)
            content_selectors = [
                '.se-main-container',      # 스마트에디터 3.0
                '.se_component_wrap',      # 스마트에디터 2.0  
                '.se-section-text',        # 스마트에디터 텍스트
                '#postViewArea',           # 구 버전
                '.post-view',              # 일반적인 클래스
                '.post_ct',                # 포스트 내용
                '.entry-content',          # 일반적인 블로그
                '.content',                # 범용
                '.view_content',           # 뷰 콘텐츠
                '.post_content',           # 포스트 콘텐츠
                'article',                 # HTML5
                '#content',                # ID 선택자
                '.blog_content',           # 블로그 콘텐츠
                '.text_area'               # 텍스트 영역
            ]
            
            content_text = ""
            for selector in content_selectors:
                content_elem = soup.select_one(selector)
                if content_elem:
                    content_text = content_elem.get_text(strip=True)
                    if len(content_text) > 50:  # 충분한 텍스트가 있을 때만 사용
                        break
            
            # 여전히 내용이 부족하면 다른 방법 시도
            if len(content_text) < 50:
                # 모든 p, div 태그에서 텍스트 추출
                paragraphs = soup.select('p, div.se-text-paragraph, div.se-module-text')
                all_text = []
                for p in paragraphs:
                    text = p.get_text(strip=True)
                    if text and len(text) > 10:
                        all_text.append(text)
                
                if all_text:
                    content_text = ' '.join(all_text)
            
            # 제목과 내용 결합
            full_text = f"{title} {content_text}" if title else content_text
            
            cleaned_text = self.clean_text(full_text)
            print(f"추출된 텍스트 길이: {len(cleaned_text)}자", file=sys.stderr)
            
            return cleaned_text
            
        except Exception as e:
            print(f"블로그 내용 추출 중 오류 ({blog_url}): {e}", file=sys.stderr)
            return ""

    def clean_text(self, text):
        """텍스트 정리"""
        if not text:
            return ""
        
        # 불필요한 문자 제거
        text = re.sub(r'[^\w\s가-힣]', ' ', text)
        # 연속된 공백 제거
        text = re.sub(r'\s+', ' ', text)
        # 앞뒤 공백 제거
        text = text.strip()
        
        return text

    def analyze_word_frequency(self, texts, min_length=2):
        """단어 빈도 분석"""
        all_words = []
        
        for text in texts:
            if text:
                # 띄어쓰기 단위로 분리
                words = text.split()
                # 최소 길이 이상의 단어만 포함
                filtered_words = [word for word in words if len(word) >= min_length]
                all_words.extend(filtered_words)
        
        # 빈도 계산
        word_freq = Counter(all_words)
        
        # 상위 50개 단어 반환
        return word_freq.most_common(50)

    def analyze_keyword(self, keyword):
        """키워드 분석 메인 함수"""
        print(f"키워드 '{keyword}' 분석 시작...", file=sys.stderr)
        
        # 1. 블로그 검색
        blog_urls = self.search_naver_blogs(keyword)
        print(f"찾은 블로그 URL: {len(blog_urls)}개", file=sys.stderr)
        
        if not blog_urls:
            return {
                "keyword": keyword,
                "blogs_found": 0,
                "word_frequency": [],
                "error": "블로그를 찾을 수 없습니다."
            }
        
        # 2. 각 블로그 내용 추출
        all_texts = []
        blog_details = []
        successful_extractions = 0
        
        for i, url in enumerate(blog_urls):
            print(f"블로그 {i+1} 내용 추출 중...", file=sys.stderr)
            content = self.extract_blog_content(url)
            if content:
                all_texts.append(content)
                successful_extractions += 1
                
                # 제목과 내용 분리 (첫 줄을 제목으로 간주)
                lines = content.split('\n')
                title = lines[0] if lines else "제목 없음"
                if len(title) > 100:
                    title = title[:100] + "..."
                
                # 미리보기용 내용 (500자 제한)
                preview_content = content[:500] + "..." if len(content) > 500 else content
                
                blog_details.append({
                    "url": url,
                    "title": title.strip(),
                    "content": preview_content,
                    "length": len(content)
                })
                
                print(f"블로그 {i+1} 추출 완료 (길이: {len(content)}자)", file=sys.stderr)
            else:
                print(f"블로그 {i+1} 추출 실패", file=sys.stderr)
        
        if not all_texts:
            return {
                "keyword": keyword,
                "blogs_found": len(blog_urls),
                "blogs_extracted": 0,
                "word_frequency": [],
                "blog_contents": [],
                "error": "블로그 내용을 추출할 수 없습니다."
            }
        
        # 3. 단어 빈도 분석
        word_frequency = self.analyze_word_frequency(all_texts)
        
        return {
            "keyword": keyword,
            "blogs_found": len(blog_urls),
            "blogs_extracted": successful_extractions,
            "word_frequency": word_frequency,
            "blog_contents": blog_details,
            "total_words": sum(count for word, count in word_frequency)
        }

def main():
    if len(sys.argv) != 2:
        print("사용법: python naver_analyzer.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    analyzer = NaverBlogAnalyzer()
    
    try:
        result = analyzer.analyze_keyword(keyword)
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except Exception as e:
        error_result = {
            "keyword": keyword,
            "error": str(e),
            "blogs_found": 0,
            "word_frequency": []
        }
        print(json.dumps(error_result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()