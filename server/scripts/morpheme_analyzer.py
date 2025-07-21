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

def analyze_keyword_with_morpheme(keyword):
    """형태소 분석 기반 키워드 분석"""
    print(f"키워드 '{keyword}' 형태소 분석 시작...", file=sys.stderr)
    
    try:
        # 1. 웹 스크래핑으로 정확한 순서의 상위 3개 블로그 URL 확보
        ordered_blogs = get_top_3_blog_urls(keyword)
        
        if not ordered_blogs:
            print("웹 스크래핑에서 블로그를 찾지 못했습니다", file=sys.stderr)
            return create_empty_result(keyword)
        
        # 2. 각 블로그별로 전체 본문 추출
        extracted_blogs = []
        all_content = ""
        
        for i, blog_url in enumerate(ordered_blogs):
            print(f"블로그 {i+1} 전체 본문 추출 중...", file=sys.stderr)
            
            # 직접 웹 스크래핑으로 전체 본문 추출
            full_content = scrape_full_blog_content(blog_url['url'])
            title = blog_url['title']
            
            if full_content and len(full_content) > 100:
                # HTML 태그 완전 제거
                clean_content = clean_html_tags(full_content)
                clean_title = clean_html_tags(title)
                
                extracted_blogs.append({
                    'title': clean_title,
                    'url': blog_url['url'],
                    'content': clean_content,
                    'length': len(clean_content)
                })
                
                all_content += " " + clean_content
                print(f"블로그 {i+1} 추출 완료 (길이: {len(clean_content)}자)", file=sys.stderr)
            else:
                print(f"블로그 {i+1} 내용 추출 실패", file=sys.stderr)
        
        if not extracted_blogs:
            print("추출된 블로그가 없습니다", file=sys.stderr)
            return create_empty_result(keyword)
        
        # 3. 형태소 분석 기반 키워드 빈도 분석
        print("형태소 분석 시작...", file=sys.stderr)
        word_frequency = analyze_morpheme_frequency(all_content, keyword)
        
        # 4. 검색 의도 분석
        search_intent = analyze_search_intent(keyword, word_frequency)
        
        result = {
            "keyword": keyword,
            "blogs_found": len(ordered_blogs),
            "blogs_extracted": len(extracted_blogs),
            "word_frequency": word_frequency,
            "search_intent": search_intent,
            "blog_contents": extracted_blogs,
            "total_words": len(all_content.split())
        }
        
        print(f"형태소 분석 완료: {len(extracted_blogs)}개 추출", file=sys.stderr)
        return result
        
    except Exception as e:
        print(f"분석 오류: {str(e)}", file=sys.stderr)
        return create_empty_result(keyword)

def analyze_morpheme_frequency(content, keyword):
    """형태소 분석 API를 통한 의미있는 키워드 추출"""
    if not content or len(content) < 50:
        print("내용이 너무 짧아 형태소 분석을 건너뜁니다", file=sys.stderr)
        return []
    
    try:
        # whereispost.com의 형태소 분석 API 사용
        api_url = "https://whereispost.com/morpheme/"
        
        # 내용이 너무 길면 적절히 자르기 (API 제한 고려)
        analysis_content = content[:3000] if len(content) > 3000 else content
        
        payload = {
            'textfield': analysis_content
        }
        
        print(f"형태소 분석 API 호출 (텍스트 길이: {len(analysis_content)}자)", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Referer': 'https://whereispost.com/morpheme/'
        }
        
        response = requests.post(api_url, data=payload, headers=headers, timeout=15)
        response.raise_for_status()
        
        # HTML 응답에서 형태소 분석 결과 파싱
        morphemes = parse_morpheme_response(response.text)
        
        if morphemes:
            print(f"형태소 분석 완료: {len(morphemes)}개 형태소 추출", file=sys.stderr)
            # 의미있는 키워드만 필터링하여 빈도 계산
            word_frequency = extract_meaningful_keywords(morphemes, keyword)
            return word_frequency
        else:
            print("형태소 분석 결과가 없습니다. 기본 분석으로 대체합니다", file=sys.stderr)
            return fallback_word_analysis(content, keyword)
            
    except Exception as e:
        print(f"형태소 분석 API 오류: {str(e)}", file=sys.stderr)
        print("기본 단어 분석으로 대체합니다", file=sys.stderr)
        return fallback_word_analysis(content, keyword)

def parse_morpheme_response(html_content):
    """형태소 분석 결과 HTML 파싱"""
    try:
        soup = BeautifulSoup(html_content, 'html.parser')
        
        # 테이블에서 형태소 분석 결과 추출
        table = soup.find('table')
        if not table:
            return []
        
        morphemes = []
        rows = table.find_all('tr')[1:]  # 헤더 제외
        
        for row in rows:
            cols = row.find_all('td')
            if len(cols) >= 3:
                original_word = cols[0].get_text(strip=True)
                morpheme = cols[1].get_text(strip=True)
                pos_tag = cols[2].get_text(strip=True)
                
                morphemes.append({
                    'original': original_word,
                    'morpheme': morpheme,
                    'pos_tag': pos_tag
                })
        
        return morphemes
        
    except Exception as e:
        print(f"형태소 결과 파싱 오류: {str(e)}", file=sys.stderr)
        return []

def extract_meaningful_keywords(morphemes, keyword):
    """형태소에서 의미있는 키워드만 추출"""
    
    # 의미있는 품사 태그들
    meaningful_pos_tags = {
        'NNG',    # 일반명사
        'NNP',    # 고유명사  
        'NNB',    # 의존명사
        'VV',     # 동사 어간
        'VA',     # 형용사 어간
        'MAG',    # 일반부사
        'SL',     # 외국어
        'SH',     # 한자
        'SN'      # 숫자
    }
    
    # 불용어
    stop_words = {
        '것', '수', '때', '곳', '점', '정도', '경우', '방법', '이유', '문제', '상황', '결과',
        '시간', '사람', '생각', '마음', '느낌', '기분', '상태', '모습', '모양', '형태',
        '내용', '부분', '전체', '일부', '과정', '단계', '방식', '종류', '유형', '계획',
        '그것', '이것', '저것', '여기', '거기', '저기', '지금', '오늘', '어제', '내일',
        '네이버', '블로그', '포스팅', '글', '사진', '이미지', '동영상', '링크', '공유',
        keyword.lower()  # 검색 키워드 자체도 제외
    }
    
    # 형태소에서 의미있는 키워드 추출
    meaningful_words = []
    
    for item in morphemes:
        morpheme = item['morpheme']
        pos_tag = item['pos_tag']
        
        # 품사가 의미있고, 2글자 이상이며, 불용어가 아닌 경우
        if (pos_tag in meaningful_pos_tags and 
            len(morpheme) >= 2 and 
            morpheme not in stop_words and
            re.match(r'^[가-힣]+$', morpheme)):  # 한글만
            
            meaningful_words.append(morpheme)
    
    # 빈도 계산
    word_counts = Counter(meaningful_words)
    
    # 상위 20개 반환
    top_words = word_counts.most_common(20)
    
    return [{"word": word, "count": count} for word, count in top_words]

def fallback_word_analysis(content, keyword):
    """형태소 분석 실패시 기본 단어 분석"""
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
        '관련', '내용', '요즘', '정말', '진짜', '너무', '아주', '매우', '정도', '거의',
        keyword  # 키워드 자체도 제외
    }
    
    # 빈도 계산
    word_counts = Counter(word for word in words if word not in stop_words)
    
    # 상위 20개 반환
    top_words = word_counts.most_common(20)
    
    return [{"word": word, "count": count} for word, count in top_words]

def get_top_3_blog_urls(keyword):
    """웹 스크래핑으로 상위 3개 블로그 URL과 제목 확보"""
    try:
        # 네이버 뷰 탭 검색 (정확한 키워드)
        quoted_keyword = urllib.parse.quote(f'"{keyword}"')
        search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={quoted_keyword}"
        print(f"웹 스크래핑 URL: {search_url}", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.8,en-US;q=0.5,en;q=0.3',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive'
        }
        
        response = requests.get(search_url, headers=headers, timeout=15)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        blog_items = []
        
        # 다양한 셀렉터로 검색 결과 추출 시도
        result_selectors = [
            'li.bx',
            'div.total_wrap',
            'li.total',
            'div.api_subject_bx',
            'div.total_group'
        ]
        
        for selector in result_selectors:
            results = soup.select(selector)
            print(f"셀렉터 '{selector}': {len(results)}개 결과", file=sys.stderr)
            
            if results:
                for result in results:
                    # 제목과 링크 추출
                    title_elem = result.select_one('a.title_link, a.api_txt_lines, dt a, h3 a, .total_tit a')
                    
                    if not title_elem:
                        # 더 넓은 범위에서 링크 찾기
                        links = result.find_all('a', href=True)
                        for link in links:
                            href = link.get('href', '')
                            if 'blog.naver.com' in href:
                                title_elem = link
                                break
                    
                    if title_elem:
                        href = title_elem.get('href', '')
                        title = title_elem.get_text(strip=True)
                        
                        # 네이버 블로그 링크인지 확인
                        if ('blog.naver.com' in href and 
                            title and len(title) > 5 and
                            '...' not in title and 
                            '더보기' not in title):
                            
                            # 제목에 키워드가 포함되어 있는지 확인
                            title_lower = title.lower()
                            keyword_lower = keyword.lower()
                            
                            if (keyword_lower in title_lower or 
                                any(word in title_lower for word in keyword_lower.split() if len(word) > 1)):
                                
                                # PostView URL로 변환
                                postview_url = ensure_postview_url(href)
                                if postview_url:
                                    blog_items.append({
                                        'url': postview_url,
                                        'title': title,
                                        'rank': len(blog_items) + 1
                                    })
                                    
                                    print(f"발견: {len(blog_items)}위 - {title}", file=sys.stderr)
                                    
                                    if len(blog_items) >= 3:  # 상위 3개만
                                        break
                    
                    if len(blog_items) >= 3:
                        break
                
                if blog_items:
                    break
        
        print(f"웹 스크래핑으로 {len(blog_items)}개 블로그 확보", file=sys.stderr)
        return blog_items[:3]  # 상위 3개만 반환
        
    except Exception as e:
        print(f"웹 스크래핑 오류: {str(e)}", file=sys.stderr)
        return []

def ensure_postview_url(url):
    """URL을 PostView 형태로 변환"""
    try:
        if 'PostView.naver' in url:
            return url
        
        if 'blog.naver.com' in url:
            # 일반 블로그 URL에서 PostView 형태 추출
            if url.count('/') >= 4:
                parts = url.replace('https://blog.naver.com/', '').split('/')
                if len(parts) >= 2:
                    blog_id = parts[0]
                    log_no = parts[1].split('?')[0]
                    return f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
        
        return url  # 변환 실패시 원본 반환
    except:
        return url

def scrape_full_blog_content(url):
    """블로그에서 전체 본문 내용 추출"""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.8,en-US;q=0.5,en;q=0.3',
            'Referer': 'https://search.naver.com/'
        }
        
        print(f"스크래핑 시도: {url}", file=sys.stderr)
        
        response = requests.get(url, headers=headers, timeout=20)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 1. 스마트에디터 3.0 (최신)
        se_main = soup.select_one('div.se-main-container')
        if se_main:
            content = extract_smarteditor_content(se_main)
            if content and len(content) > 200:
                print(f"스마트에디터 3.0 추출: {len(content)}자", file=sys.stderr)
                return content
        
        # 2. 스마트에디터 2.0
        se_text_elements = soup.select('div.se-text, div.se-text-paragraph')
        if se_text_elements:
            all_text = []
            for elem in se_text_elements:
                text = elem.get_text(separator=' ', strip=True)
                if text and len(text) > 20:
                    all_text.append(text)
            
            if all_text:
                content = ' '.join(all_text)
                content = re.sub(r'\s+', ' ', content).strip()
                if len(content) > 200:
                    print(f"스마트에디터 2.0 추출: {len(content)}자", file=sys.stderr)
                    return content[:3000]
        
        # 3. 구형 에디터
        post_area = soup.select_one('div#postViewArea, div.post_ct, div.blog-content')
        if post_area:
            content = post_area.get_text(separator=' ', strip=True)
            content = re.sub(r'\s+', ' ', content).strip()
            if content and len(content) > 200:
                print(f"구형 에디터 추출: {len(content)}자", file=sys.stderr)
                return content[:3000]
        
        print(f"내용 추출 실패: {url}", file=sys.stderr)
        return ""
        
    except Exception as e:
        print(f"스크래핑 오류 ({url}): {str(e)}", file=sys.stderr)
        return ""

def extract_smarteditor_content(se_main):
    """스마트에디터 3.0 내용 정교하게 추출"""
    try:
        content_parts = []
        
        # 모든 텍스트 컴포넌트 찾기
        text_components = se_main.select('div.se-component')
        
        for component in text_components:
            # 텍스트 타입 컴포넌트만
            if 'se-text' in component.get('class', []):
                text_elem = component.select_one('div.se-text-paragraph, p, div')
                if text_elem:
                    text = text_elem.get_text(separator=' ', strip=True)
                    if text and len(text) > 10:
                        content_parts.append(text)
        
        if content_parts:
            full_content = ' '.join(content_parts)
            full_content = re.sub(r'\s+', ' ', full_content).strip()
            return full_content[:4000]  # 최대 4000자
        
        return ""
    except:
        return ""

def clean_html_tags(text):
    """HTML 태그 완전 제거 및 텍스트 정리"""
    if not text:
        return ""
    
    # HTML 태그 제거
    text = re.sub(r'<[^>]*>', '', text)
    
    # HTML 엔티티 변환
    entity_map = {
        '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"',
        '&#39;': "'", '&nbsp;': ' ', '&hellip;': '...', '&middot;': '·'
    }
    
    for entity, char in entity_map.items():
        text = text.replace(entity, char)
    
    # 불필요한 공백 및 특수문자 정리
    text = re.sub(r'\s+', ' ', text)
    text = text.strip()
    
    return text

def analyze_search_intent(keyword, word_frequency):
    """검색 의도 분석"""
    if not word_frequency:
        return f"'{keyword}' 관련 정보 탐색 의도"
    
    top_words = [item['word'] for item in word_frequency[:5]]
    if top_words:
        top_words_str = ', '.join(top_words)
        return f"'{keyword}' 관련 정보를 찾고 있으며, 특히 {top_words_str} 등에 관심이 있어 보입니다."
    
    return f"'{keyword}' 관련 정보 탐색 의도"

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
        print("사용법: python morpheme_analyzer.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    print(f"키워드 분석 시작: {keyword}", file=sys.stderr)
    
    result = analyze_keyword_with_morpheme(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))