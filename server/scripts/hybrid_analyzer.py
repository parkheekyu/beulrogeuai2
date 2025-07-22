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

def analyze_keyword_hybrid(keyword):
    """하이브리드 방식: 웹 스크래핑 순서 + API 본문 + 직접 스크래핑 보완"""
    print(f"키워드 '{keyword}' 하이브리드 분석 시작...", file=sys.stderr)
    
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
        
        # 3. 단어 빈도 분석 (간단한 형태소 분석)
        word_frequency = simple_morpheme_analysis(all_content, keyword)
        
        # 4. lablog.co.kr 방식의 고급 형태소 쌍 분석
        print("형태소 쌍 분석 시작...", file=sys.stderr)
        morpheme_pairs = generate_morpheme_pairs(all_content, keyword)
        semantic_clusters = analyze_semantic_clusters(morpheme_pairs) if morpheme_pairs else {}
        
        # 5. 검색 의도 분석
        search_intent = analyze_search_intent(keyword, word_frequency)
        
        result = {
            "keyword": keyword,
            "blogs_found": len(ordered_blogs),
            "blogs_extracted": len(extracted_blogs),
            "word_frequency": word_frequency,
            "morpheme_pairs": morpheme_pairs,
            "semantic_clusters": semantic_clusters,
            "search_intent": search_intent,
            "blog_contents": extracted_blogs,
            "total_words": len(all_content.split())
        }
        
        print(f"하이브리드 분석 완료: {len(extracted_blogs)}개 추출", file=sys.stderr)
        return result
        
    except Exception as e:
        print(f"분석 오류: {str(e)}", file=sys.stderr)
        return create_empty_result(keyword)

def get_top_3_blog_urls(keyword):
    """웹 스크래핑으로 상위 3개 블로그 URL과 제목 확보 - 순서 정확성 우선"""
    
    # 순서 정확성을 위해 하나의 검색만 사용 (네이버 검색 결과 순서 유지)
    search_strategies = [
        (keyword, "일반 검색")  # 정확한 매칭보다는 일반 검색이 실제 순서와 더 일치
    ]
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'ko-KR,ko;q=0.8,en-US;q=0.5,en;q=0.3',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive'
    }
    
    blog_items = []
    
    for search_keyword, strategy_name in search_strategies:
        if len(blog_items) >= 3:
            break
            
        try:
            quoted_keyword = urllib.parse.quote(search_keyword)
            search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={quoted_keyword}"
            print(f"웹 스크래핑 URL: {search_url}", file=sys.stderr)
            
            response = requests.get(search_url, headers=headers, timeout=15)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # 순서를 유지하면서 블로그 링크 찾기
            found_in_this_strategy = []
            
            # 네이버 뷰 탭 검색 결과의 정확한 구조 분석
            # 실제 검색 결과 항목들을 순서대로 추출
            
            # 방법 1: 검색 결과 컨테이너들을 순서대로 찾기
            search_result_selectors = [
                'li.bx',           # 주요 검색 결과 항목
                'div.total_wrap',  # 전체 검색 결과 래퍼
                'li.total',        # 개별 검색 결과
                'div.api_subject_bx', # API 기반 검색 결과
                '.lst_total li',   # 목록 내 항목들
                '.total_group > div' # 그룹 내 항목들
            ]
            
            extracted_items = []
            
            for selector in search_result_selectors:
                items = soup.select(selector)
                print(f"'{selector}' 셀렉터로 {len(items)}개 검색 결과 발견", file=sys.stderr)
                
                if len(items) >= 3:  # 충분한 결과가 있는 셀렉터 우선 사용
                    for i, item in enumerate(items[:10]):  # 상위 10개만 확인
                        # 각 검색 결과 항목에서 블로그 링크 찾기
                        blog_links = item.find_all('a', href=lambda x: x and 'blog.naver.com' in x)
                        
                        for link in blog_links:
                            href = link.get('href', '')
                            title = link.get_text(strip=True)
                            
                            # PostView URL로 변환
                            postview_url = convert_to_postview_format(href)
                            if not postview_url:
                                continue
                            
                            # 제목이 유효한 블로그 포스트 제목인지 확인
                            if is_valid_blog_title(title):
                                # 중복 제거
                                if not any(item['url'] == postview_url for item in extracted_items):
                                    extracted_items.append({
                                        'url': postview_url,
                                        'title': clean_title(title),
                                        'rank': len(extracted_items) + 1,
                                        'strategy': strategy_name,
                                        'selector': selector,
                                        'position': i + 1
                                    })
                                    
                                    print(f"발견: {len(extracted_items)}위 - {title} (셀렉터: {selector}, 위치: {i+1})", file=sys.stderr)
                                    
                                    if len(extracted_items) >= 3:
                                        break
                        
                        if len(extracted_items) >= 3:
                            break
                    
                    if len(extracted_items) >= 3:
                        break
            
            # 추출된 결과를 found_in_this_strategy에 추가
            found_in_this_strategy.extend(extracted_items)
            
            # 만약 여전히 3개 미만이면 더 관대한 방법으로 추가 검색
            if len(extracted_items) < 3:
                print(f"추가 검색 필요: 현재 {len(extracted_items)}개만 발견", file=sys.stderr)
                
                # 전체 페이지에서 블로그 링크 검색 (순서대로)
                all_blog_links = soup.find_all('a', href=lambda x: x and 'blog.naver.com' in x)
                
                for link in all_blog_links:
                    if len(extracted_items) >= 3:
                        break
                        
                    href = link.get('href', '')
                    title = link.get_text(strip=True)
                    
                    postview_url = convert_to_postview_format(href)
                    if not postview_url:
                        continue
                    
                    if is_valid_blog_title(title):
                        # 중복 제거
                        if not any(item['url'] == postview_url for item in extracted_items):
                            extracted_items.append({
                                'url': postview_url,
                                'title': clean_title(title),
                                'rank': len(extracted_items) + 1,
                                'strategy': f"{strategy_name} (추가)",
                            })
                            
                            print(f"추가 발견: {len(extracted_items)}위 - {title}", file=sys.stderr)
            
            # 이 전략에서 찾은 블로그들을 전체 목록에 추가
            blog_items.extend(found_in_this_strategy)
            
            if found_in_this_strategy:
                print(f"{strategy_name}에서 {len(found_in_this_strategy)}개 추가 발견", file=sys.stderr)
                
        except Exception as e:
            print(f"검색 전략 '{strategy_name}' 실패: {str(e)}", file=sys.stderr)
            continue
    
    print(f"웹 스크래핑으로 {len(blog_items)}개 블로그 확보", file=sys.stderr)
    
    # 상위 3개 확보가 안 되면 더 관대한 검색 시도
    if len(blog_items) < 3:
        print("추가 블로그 검색 시도...", file=sys.stderr)
        additional_blogs = search_additional_blogs(keyword, 3 - len(blog_items), headers)
        blog_items.extend(additional_blogs)
    
    return blog_items[:3]  # 정확히 상위 3개만 반환

def convert_to_postview_format(url):
    """URL을 PostView 형태로 변환"""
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
        
        return None
        
    except Exception as e:
        print(f"URL 변환 오류: {url}, {e}", file=sys.stderr)
        return None

def clean_title(title):
    """제목 정리"""
    if not title:
        return ""
    
    # HTML 태그 제거
    title = re.sub(r'<[^>]*>', '', title)
    # 특수문자 정리
    title = re.sub(r'\s+', ' ', title).strip()
    # 길이 제한
    if len(title) > 100:
        title = title[:97] + "..."
    
    return title

def search_additional_blogs(keyword, needed_count, headers):
    """추가 블로그 검색 (더 관대한 조건)"""
    additional_blogs = []
    
    try:
        # 일반 블로그 탭에서 검색
        quoted_keyword = urllib.parse.quote(keyword)
        blog_search_url = f"https://search.naver.com/search.naver?where=blog&sm=tab_jum&query={quoted_keyword}"
        
        response = requests.get(blog_search_url, headers=headers, timeout=15)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 모든 블로그 링크 수집
        blog_links = soup.find_all('a', href=lambda x: x and 'blog.naver.com' in x)
        
        for link in blog_links:
            if len(additional_blogs) >= needed_count:
                break
                
            href = link.get('href', '')
            title = link.get_text(strip=True)
            
            postview_url = convert_to_postview_format(href)
            if postview_url and title and len(title) > 5:
                additional_blogs.append({
                    'url': postview_url,
                    'title': clean_title(title),
                    'rank': len(additional_blogs) + 1,
                    'strategy': '추가 검색'
                })
                
                print(f"추가 발견: {title}", file=sys.stderr)
        
    except Exception as e:
        print(f"추가 검색 실패: {str(e)}", file=sys.stderr)
    
    return additional_blogs

def is_valid_blog_title(title):
    """블로그 포스트 제목이 유효한지 확인"""
    if not title or len(title) < 5:
        return False
    
    # 네이버 UI 요소나 시스템 텍스트 제외
    invalid_patterns = [
        '네이버 블로그', '블로그', '검색', '로그인', '더보기',
        '공감', '댓글', '공유하기', '이웃추가', '프롤로그',
        '전체보기', '목록열기', '태그', '메뉴', '바로가기'
    ]
    
    for pattern in invalid_patterns:
        if pattern in title:
            return False
    
    # 길이 제한
    if len(title) > 200:
        return False
    
    # URL이나 특수 문자로 시작하는 경우 제외
    if title.startswith(('http', 'www', '[', '{', '<')):
        return False
    
    return True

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
        
        # 4. iframe 내부 content 확인
        iframe = soup.select_one('iframe#mainFrame')
        if iframe:
            iframe_src = iframe.get('src')
            if iframe_src:
                # iframe 내용도 스크래핑 시도
                iframe_content = scrape_iframe_content(iframe_src, headers)
                if iframe_content:
                    print(f"iframe 추출: {len(iframe_content)}자", file=sys.stderr)
                    return iframe_content
        
        # 5. 최후 수단: body 전체에서 의미있는 텍스트 추출
        body = soup.find('body')
        if body:
            # 불필요한 요소들 제거
            for unwanted in body(["script", "style", "nav", "footer", "header", "aside", "noscript", "menu"]):
                unwanted.decompose()
            
            content = body.get_text(separator=' ', strip=True)
            content = re.sub(r'\s+', ' ', content).strip()
            
            # 의미있는 길이인지 확인
            if len(content) > 500:
                print(f"전체 body 추출: {len(content)}자", file=sys.stderr)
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

def scrape_iframe_content(iframe_src, headers):
    """iframe 내용 스크래핑"""
    try:
        if iframe_src.startswith('//'):
            iframe_src = 'https:' + iframe_src
        elif iframe_src.startswith('/'):
            iframe_src = 'https://blog.naver.com' + iframe_src
        
        response = requests.get(iframe_src, headers=headers, timeout=15)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # iframe 내부의 content 추출
        content_elem = soup.select_one('div.se-main-container, div#postViewArea, body')
        if content_elem:
            content = content_elem.get_text(separator=' ', strip=True)
            content = re.sub(r'\s+', ' ', content).strip()
            if len(content) > 200:
                return content[:3000]
        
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

def analyze_word_frequency(content, keyword):
    """형태소 분석 기반 의미있는 키워드 추출"""
    if not content:
        return []
    
    # 1. 한글 단어 추출 (2-6글자, 의미단위 고려)
    words = re.findall(r'[가-힣]{2,6}', content)
    
    # 2. 형태소 패턴 기반 의미있는 단어 필터링
    meaningful_words = []
    
    # 명사형 패턴 (일반명사, 고유명사 등)
    noun_patterns = [
        r'.*학원$', r'.*교육$', r'.*수업$', r'.*강의$', r'.*훈련$', r'.*연습$',
        r'.*방법$', r'.*기술$', r'.*능력$', r'.*실력$', r'.*경험$', r'.*효과$',
        r'.*과정$', r'.*프로그램$', r'.*커리큘럼$', r'.*코칭$', r'.*피드백$',
        r'.*면접$', r'.*취업$', r'.*합격$', r'.*성공$', r'.*변화$', r'.*개선$',
        r'.*극복$', r'.*해결$', r'.*치료$', r'.*상담$', r'.*도움$', r'.*지원$'
    ]
    
    # 상태/감정 형용사 패턴
    adjective_patterns = [
        r'.*긴장$', r'.*불안$', r'.*떨림$', r'.*공포$', r'.*두려움$', r'.*걱정$',
        r'.*자신감$', r'.*확신$', r'.*만족$', r'.*성취$', r'.*발전$', r'.*향상$'
    ]
    
    # 동작 동사 패턴
    verb_patterns = [
        r'.*말하기$', r'.*발표$', r'.*소통$', r'.*전달$', r'.*표현$', r'.*설명$',
        r'.*연설$', r'.*토론$', r'.*대화$', r'.*질문$', r'.*답변$', r'.*응답$'
    ]
    
    all_patterns = noun_patterns + adjective_patterns + verb_patterns
    
    for word in words:
        # 패턴 매칭 또는 일반적인 의미 단어
        is_meaningful = False
        
        # 패턴 확인
        for pattern in all_patterns:
            if re.match(pattern, word):
                is_meaningful = True
                break
        
        # 일반적인 의미 단어 (3글자 이상)
        if not is_meaningful and len(word) >= 3:
            # 교육/학습 관련 키워드
            education_keywords = ['교육', '학습', '강사', '선생', '원장', '직원', '학생', '수강']
            # 능력/기술 관련 키워드  
            skill_keywords = ['능력', '기술', '실력', '재능', '역량', '경력', '전문']
            # 감정/상태 관련 키워드
            emotion_keywords = ['감정', '기분', '마음', '정신', '심리', '상태', '느낌']
            
            all_keywords = education_keywords + skill_keywords + emotion_keywords
            
            if any(kw in word for kw in all_keywords):
                is_meaningful = True
        
        if is_meaningful:
            meaningful_words.append(word)
    
    # 3. 불용어 제거 (형태소 분석 원리 적용)
    stop_words = {
        # 대명사, 지시어
        '그것', '이것', '저것', '여기', '거기', '저기', '이곳', '그곳', '저곳',
        '지금', '오늘', '어제', '내일', '이번', '다음', '요즘', '최근',
        
        # 접속사, 부사
        '그리고', '하지만', '그래서', '그런데', '또한', '따라서', '그러나', '그럼',
        '정말', '진짜', '너무', '아주', '매우', '꽤', '상당히', '굉장히', '정말로',
        '조금', '좀', '약간', '살짝', '겨우', '단지', '오직', '단순히',
        
        # 어미, 조사 (단독 추출된 경우)
        '입니다', '습니다', '있습니다', '없습니다', '됩니다', '합니다',
        '에서', '에게', '에는', '에도', '에만', '으로', '로서', '까지', '부터',
        
        # 플랫폼/기술 관련 (분석에 불필요)
        '네이버', '블로그', '포스팅', '포스트', '게시글', '글쓴이', '작성자',
        '인스타', '유튜브', '페이스북', '카톡', '카카오', '구글', '다음',
        
        # 일반적이고 의미없는 단어
        '관련', '내용', '정보', '자료', '데이터', '문서', '파일', '링크', '사진', '이미지',
        '것', '수', '때', '곳', '점', '정도', '경우', '방법', '이유', '문제', '상황',
        '결과', '시간', '사람', '생각', '과정', '단계', '방식', '종류', '유형',
        
        keyword.lower()  # 검색 키워드 자체도 제외
    }
    
    # 4. 빈도 계산 (형태소별 가중치 적용)
    filtered_words = [word for word in meaningful_words if word.lower() not in stop_words and len(word) >= 2]
    word_counts = Counter(filtered_words)
    
    # 5. 의미 가중치 적용
    weighted_counts = {}
    for word, count in word_counts.items():
        weight = 1.0
        
        # 교육/훈련 관련 키워드 가중치 증가
        if any(pattern in word for pattern in ['학원', '교육', '수업', '강의', '훈련', '연습']):
            weight *= 1.5
        
        # 감정/상태 관련 키워드 가중치 증가
        if any(pattern in word for pattern in ['불안', '긴장', '공포', '두려움', '자신감']):
            weight *= 1.3
        
        # 결과/효과 관련 키워드 가중치 증가
        if any(pattern in word for pattern in ['극복', '해결', '개선', '향상', '성공', '합격']):
            weight *= 1.2
        
        weighted_counts[word] = int(count * weight)
    
    # 상위 20개 반환
    top_words = sorted(weighted_counts.items(), key=lambda x: x[1], reverse=True)[:20]
    
    return [{"word": word, "count": count} for word, count in top_words]

def generate_morpheme_pairs(text, keyword):
    """lablog.co.kr 방식의 형태소 쌍 분석"""
    from collections import defaultdict
    from itertools import combinations
    
    # 1단계: 문장별 분리
    sentences = re.split(r'[.!?]\s*', text)
    
    # 2단계: 키워드 추출 및 불용어 제거
    all_keywords = []
    sentence_keywords = []
    
    stopwords = {
        '것', '수', '등', '자신', '경우', '때문', '정도', '부분', '생각', '마음', 
        '이런', '저런', '그런', '이것', '그것', '저것', '여기', '거기', '저기',
        '이제', '지금', '그래서', '하지만', '그리고', '또한', '따라서', '즉',
        '통해', '대한', '위해', '관련', '필요', '중요', '가능', '어려운', '많은',
        '사람', '시간', '방법', '문제', '상황', '결과', '과정', '단계'
    }
    
    for sentence in sentences:
        # 한글 단어 추출 (2글자 이상)
        words = re.findall(r'[가-힣]{2,}', sentence)
        meaningful_words = [w for w in words if len(w) >= 2 and w not in stopwords]
        
        if meaningful_words:
            sentence_keywords.append(meaningful_words)
            all_keywords.extend(meaningful_words)
    
    # 3단계: 단어 빈도 계산 (의미별 가중치 적용)
    word_freq = Counter()
    for word in all_keywords:
        weight = get_semantic_weight_advanced(word)
        word_freq[word] += weight
    
    # 4단계: 문장 내 공기빈도 (co-occurrence) 계산
    co_occurrence = defaultdict(int)
    for words_in_sentence in sentence_keywords:
        # 문장 내 모든 단어 조합 생성
        for pair in combinations(set(words_in_sentence), 2):
            sorted_pair = tuple(sorted(pair))
            co_occurrence[sorted_pair] += 1
    
    # 5단계: morphemeList 형식으로 변환
    morpheme_pairs = []
    used_words = set()
    
    # 빈도 기준으로 정렬
    sorted_words = sorted(word_freq.items(), key=lambda x: x[1], reverse=True)
    
    for keyword1, cnt1 in sorted_words[:10]:  # 상위 10개
        if keyword1 in used_words:
            continue
            
        # keyword1과 가장 연관성 높은 keyword2 찾기
        best_pair = None
        best_cooccur = 0
        
        for (word1, word2), cooccur_count in co_occurrence.items():
            if keyword1 in (word1, word2):
                other_word = word2 if word1 == keyword1 else word1
                if other_word not in used_words and cooccur_count > best_cooccur:
                    best_pair = other_word
                    best_cooccur = cooccur_count
        
        if best_pair and best_pair in word_freq:
            cnt2 = word_freq[best_pair]
            morpheme_pairs.append({
                'keyword1': keyword1,
                'cnt1': int(cnt1),
                'keyword2': best_pair, 
                'cnt2': int(cnt2),
                'co_occurrence': best_cooccur
            })
            used_words.update([keyword1, best_pair])
        else:
            # 단일 키워드
            morpheme_pairs.append({
                'keyword1': keyword1,
                'cnt1': int(cnt1),
                'keyword2': '',
                'cnt2': 0,
                'co_occurrence': 0
            })
            used_words.add(keyword1)
    
    return morpheme_pairs

def simple_morpheme_analysis(text, keyword):
    """간단한 형태소 분석으로 키워드 빈도 추출"""
    # 한글 단어만 추출 (2글자 이상)
    words = re.findall(r'[가-힣]{2,}', text)
    
    # 불용어 제거
    stopwords = {
        '것', '수', '등', '자신', '경우', '때문', '정도', '부분', '생각', '마음',
        '이런', '저런', '그런', '이것', '그것', '저것', '여기', '거기', '저기',
        '이제', '지금', '그래서', '하지만', '그리고', '또한', '따라서', '즉',
        '통해', '대한', '위해', '관련', '필요', '중요', '가능', '어려운', '많은',
        '사람', '시간', '방법', '문제', '상황', '결과', '과정', '단계'
    }
    
    # 의미있는 단어만 필터링
    meaningful_words = [w for w in words if len(w) >= 2 and w not in stopwords]
    
    # 빈도 계산
    word_counts = Counter(meaningful_words)
    
    # 상위 20개 반환
    top_words = sorted(word_counts.items(), key=lambda x: x[1], reverse=True)[:20]
    return [{"word": word, "count": count} for word, count in top_words]

def get_semantic_weight_advanced(word):
    """의미적 중요도에 따른 고급 가중치 계산"""
    # 교육/학습 관련 (높은 가중치)
    education_patterns = ['학원', '교육', '강의', '수업', '훈련', '코칭', '과정', '커리큘럼', '선생', '강사']
    
    # 감정/심리 관련 (최고 가중치)  
    emotion_patterns = ['불안', '긴장', '자신감', '떨림', '두려움', '스트레스', '공포', '마음', '감정']
    
    # 행동/스킬 관련 (중간 가중치)
    action_patterns = ['발표', '말하기', '스피치', '연습', '훈련', '개선', '향상', '소통', '전달']
    
    # 결과/성과 관련 (중간 가중치)
    result_patterns = ['효과', '변화', '성과', '결과', '합격', '성공', '해결', '극복', '개선']
    
    # 면접/취업 관련 (높은 가중치)
    career_patterns = ['면접', '취업', '입시', '채용', '직장', '회사', '기업', '대학']
    
    if any(pattern in word for pattern in emotion_patterns):
        return 2.0  # 최고 가중치
    elif any(pattern in word for pattern in education_patterns):
        return 1.6  
    elif any(pattern in word for pattern in career_patterns):
        return 1.5
    elif any(pattern in word for pattern in action_patterns):
        return 1.3
    elif any(pattern in word for pattern in result_patterns):
        return 1.4
    else:
        return 1.0  # 기본 가중치

def analyze_semantic_clusters(morpheme_pairs):
    """의미적 클러스터 분석"""
    clusters = {
        '교육_학습': ['학원', '교육', '강의', '수업', '훈련', '코칭', '과정'],
        '심리_감정': ['불안', '긴장', '자신감', '떨림', '두려움', '스트레스', '공포'],  
        '발표_소통': ['발표', '말하기', '스피치', '소통', '전달', '표현', '연설'],
        '면접_취업': ['면접', '취업', '입시', '채용', '합격', '직장', '회사'],
        '효과_성과': ['효과', '변화', '성과', '결과', '성공', '해결', '극복', '개선']
    }
    
    cluster_analysis = {}
    total_count = sum(item['cnt1'] + item['cnt2'] for item in morpheme_pairs)
    
    for cluster_name, keywords in clusters.items():
        cluster_items = []
        cluster_count = 0
        
        for item in morpheme_pairs:
            if (any(kw in item['keyword1'] for kw in keywords) or 
                any(kw in item['keyword2'] for kw in keywords)):
                cluster_items.append(item)
                cluster_count += item['cnt1'] + item['cnt2']
        
        if cluster_items:
            cluster_analysis[cluster_name] = {
                'items': cluster_items,
                'total_count': cluster_count,
                'dominance_percent': round((cluster_count / total_count) * 100, 1) if total_count > 0 else 0,
                'top_keywords': [item['keyword1'] for item in cluster_items[:3]]
            }
    
    return cluster_analysis

def analyze_search_intent(keyword, word_frequency):
    """사용자의 진짜 검색 동기 분석 - 왜 이 키워드를 검색했을까?"""
    if not word_frequency:
        return analyze_keyword_psychology(keyword, [])
    
    # 심리적 동기 기반 의도 분석
    psychological_drivers = {
        "절박한_문제해결": {
            "keywords": ["극복", "해결", "치료", "개선", "방법", "도움", "상담", "지원", "긴급", "빨리"],
            "motivation": "당장 해결이 필요한 문제가 있어서",
            "urgency": "high"
        },
        "미래_준비": {
            "keywords": ["면접", "취업", "입시", "승진", "발표", "회의", "프레젠테이션"],
            "motivation": "다가올 중요한 일을 대비해서",
            "urgency": "medium"
        },
        "자기계발_욕구": {
            "keywords": ["학원", "수업", "강의", "교육", "훈련", "연습", "코칭", "실력"],
            "motivation": "더 나은 자신이 되고 싶어서",
            "urgency": "medium"
        },
        "불안_해소": {
            "keywords": ["불안", "긴장", "공포", "두려움", "걱정", "스트레스", "떨림", "심장"],
            "motivation": "심리적 고통을 덜고 싶어서",
            "urgency": "high"
        },
        "성과_갈망": {
            "keywords": ["자신감", "성공", "합격", "효과", "변화", "향상", "발전", "성취"],
            "motivation": "눈에 보이는 결과를 얻고 싶어서",
            "urgency": "medium"
        },
        "정보_수집": {
            "keywords": ["후기", "경험", "느낌", "만족", "추천", "선택", "결정", "비교"],
            "motivation": "신중한 선택을 하기 위해 정보가 필요해서",
            "urgency": "low"
        }
    }
    
    # 각 심리적 동기별 점수 계산
    motivation_scores = {}
    total_word_count = sum(item['count'] for item in word_frequency)
    
    for driver, data in psychological_drivers.items():
        score = 0
        matched_words = []
        urgency_multiplier = {"high": 1.5, "medium": 1.0, "low": 0.8}[data["urgency"]]
        
        for freq_item in word_frequency:
            word = freq_item['word']
            count = freq_item['count']
            
            for trigger_keyword in data["keywords"]:
                if trigger_keyword in word:
                    weighted_score = count * urgency_multiplier
                    score += weighted_score
                    if word not in matched_words:
                        matched_words.append(word)
                    break
        
        if score > 0:
            motivation_scores[driver] = {
                'score': score,
                'percentage': round((score / total_word_count) * 100, 1),
                'motivation': data["motivation"],
                'words': matched_words[:2]
            }
    
    # 키워드 자체에서 오는 심리적 단서 분석
    keyword_psychology = analyze_keyword_psychology(keyword, word_frequency)
    
    # 가장 높은 점수의 동기 찾기
    if not motivation_scores:
        return keyword_psychology
    
    # 점수 순으로 정렬
    sorted_motivations = sorted(motivation_scores.items(), key=lambda x: x[1]['score'], reverse=True)
    primary_motivation = sorted_motivations[0]
    
    driver_name = primary_motivation[0]
    motivation_data = primary_motivation[1]
    
    # 실제 검색 동기 텍스트 생성
    base_motivation = motivation_data["motivation"]
    evidence_words = motivation_data["words"]
    
    # 부가적 동기가 있는지 확인
    secondary_context = ""
    if len(sorted_motivations) > 1:
        secondary = sorted_motivations[1]
        if secondary[1]["percentage"] > 15:  # 15% 이상일 때
            secondary_context = f" 또한 {secondary[1]['motivation']}는 마음도 있어 보입니다."
    
    # 증거 키워드 추가
    evidence_text = ""
    if evidence_words:
        evidence_text = f" (관련 키워드: {', '.join(evidence_words)})"
    
    # 키워드별 특화 분석 추가
    keyword_specific = get_keyword_specific_insight(keyword, driver_name, evidence_words)
    
    return f"'{keyword}'를 검색한 이유: {base_motivation}{secondary_context}{evidence_text}{keyword_specific}"

def analyze_keyword_psychology(keyword, word_frequency):
    """키워드 자체에서 드러나는 심리적 의도 분석"""
    
    # 키워드 패턴별 심리 분석
    keyword_patterns = {
        "불안증|공포증|스트레스": "심리적 고통을 겪고 있어서 해결책을 찾는",
        "학원|교육|수업": "체계적으로 배워서 실력을 늘리고 싶은",
        "면접|취업|입시": "중요한 관문을 앞두고 성공하고 싶은", 
        "방법|해결|극복": "구체적인 해결책이 절실한",
        "후기|추천|비교": "신중하게 선택하려는",
        "효과|결과|성공": "확실한 변화를 원하는"
    }
    
    import re
    for pattern, psychology in keyword_patterns.items():
        if re.search(pattern, keyword):
            return f"'{keyword}'를 검색한 이유: {psychology} 마음에서 정보를 찾고 있는 것으로 보입니다."
    
    return f"'{keyword}' 관련 정보를 찾고 있는 것으로 보입니다."

def get_keyword_specific_insight(keyword, driver_name, evidence_words):
    """키워드별 구체적인 검색 의도 분석"""
    
    # 구체적인 검색 시나리오별 분석
    specific_scenarios = {
        "서울스피치학원|스피치학원": {
            "자기계발_욕구": "학원 비교 및 추천 업체 검색 의도 - 체계적인 교육을 통해 말하기 실력을 향상시키고 싶어함",
            "정보_수집": "학원 후기 및 커리큘럼 비교 검색 - 등록 전 신중한 선택을 위한 정보 수집",
            "성과_갈망": "검증된 교육 효과를 가진 학원 탐색 - 확실한 변화를 원하는 목표 지향적 검색",
            "미래_준비": "면접/발표 대비 전문 교육 기관 검색 - 특정 목표를 위한 단기 집중 교육 희망"
        },
        "발표불안증|발표공포증": {
            "절박한_문제해결": "발표불안증 즉시 해결 방법 검색 - 곧 있을 발표나 면접을 앞둔 긴급 상황",
            "불안_해소": "발표 시 떨림/긴장 완화 방법 검색 - 신체적 증상 완화에 집중",
            "미래_준비": "발표불안증 극복을 위한 사전 대비책 검색 - 향후 상황을 위한 미리 준비",
            "자기계발_욕구": "발표 실력 향상을 위한 체계적 훈련 방법 검색 - 근본적인 능력 개발 의도"
        },
        "면접준비|면접대비": {
            "미래_준비": "면접 합격을 위한 전략적 준비 방법 검색 - 특정 면접 일정을 앞둔 실용적 준비",
            "성과_갈망": "면접 성공 사례 및 고득점 전략 검색 - 확실한 합격을 위한 검증된 방법 탐색",
            "불안_해소": "면접 긴장감 완화 및 자신감 향상 방법 검색 - 심리적 부담 경감에 집중"
        },
        "말하기|스피치": {
            "자기계발_욕구": "의사소통 능력 향상을 위한 체계적 학습 검색 - 전반적인 말하기 실력 개발",
            "실용정보": "일상 및 업무에서 활용 가능한 말하기 기술 검색 - 즉시 적용 가능한 실무형 정보",
            "성과_갈망": "설득력 있는 말하기 및 프레젠테이션 기술 검색 - 타인에게 영향을 미치는 능력 개발"
        }
    }
    
    import re
    for keyword_pattern, scenario_insights in specific_scenarios.items():
        if re.search(keyword_pattern, keyword):
            specific_insight = scenario_insights.get(driver_name)
            if specific_insight:
                return f" → 구체적으로는 '{specific_insight}'로 분석됩니다."
    
    return ""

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
        print("사용법: python hybrid_analyzer.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    print(f"키워드 분석 시작: {keyword}", file=sys.stderr)
    
    result = analyze_keyword_hybrid(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))