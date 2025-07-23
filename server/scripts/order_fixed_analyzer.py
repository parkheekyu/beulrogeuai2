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

def analyze_keyword_with_correct_order(keyword, session_id=None):
    """순서 정확성에 특화된 키워드 분석"""
    session_prefix = f"[{session_id}] " if session_id else ""
    print(f"{session_prefix}키워드 '{keyword}' 순서 정확성 우선 분석 시작...", file=sys.stderr)
    
    try:
        # 네이버 뷰 탭에서 정확한 순서로 블로그 추출
        ordered_blogs = extract_blogs_in_exact_order(keyword)
        
        if len(ordered_blogs) < 2:  # 2개 이상이면 진행
            print(f"순서 정확성 분석 실패: {len(ordered_blogs)}개만 발견", file=sys.stderr)
            return create_empty_result(keyword)
        
        # 각 블로그 내용 추출
        extracted_blogs = []
        all_content = ""
        
        for i, blog_info in enumerate(ordered_blogs):
            print(f"블로그 {i+1} 본문 추출 중...", file=sys.stderr)
            
            content = scrape_blog_content_simple(blog_info['url'])
            if content and len(content) > 100:
                clean_content = clean_html_tags(content)
                clean_title = clean_html_tags(blog_info['title'])
                
                extracted_blogs.append({
                    'title': clean_title,
                    'url': blog_info['url'],
                    'content': clean_content,
                    'length': len(clean_content),
                    'rank': blog_info.get('rank', i+1)  # rank 정보 포함
                })
                
                all_content += " " + clean_content
                print(f"블로그 {i+1} 추출 완료 (길이: {len(clean_content)}자)", file=sys.stderr)
        
        # 간단한 단어 분석
        word_frequency = simple_word_analysis(all_content, keyword)
        
        # 검색의도 분석 추가
        search_intent = analyze_search_intent(keyword, all_content)
        
        # 형태소 분석 및 공출현 키워드 쌍 생성
        morpheme_pairs = analyze_morpheme_pairs(all_content, keyword)
        
        result = {
            "keyword": keyword,
            "blogs_found": len(ordered_blogs),
            "blogs_extracted": len(extracted_blogs),
            "word_frequency": word_frequency,
            "search_intent": search_intent,
            "morpheme_pairs": morpheme_pairs,
            "blog_contents": extracted_blogs,
            "total_words": len(all_content.split()),
            "analysis_method": "order_priority"
        }
        
        print(f"순서 정확성 분석 완료: {len(extracted_blogs)}개 추출", file=sys.stderr)
        return result
        
    except Exception as e:
        print(f"순서 정확성 분석 오류: {str(e)}", file=sys.stderr)
        return create_empty_result(keyword)

def extract_blogs_in_exact_order(keyword):
    """네이버 검색 결과에서 정확한 순서로 블로그 추출"""
    try:
        # 네이버 뷰 탭 검색
        quoted_keyword = urllib.parse.quote(keyword)
        search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={quoted_keyword}"
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.8,en-US;q=0.5,en;q=0.3'
        }
        
        print(f"순서 분석용 URL: {search_url}", file=sys.stderr)
        
        response = requests.get(search_url, headers=headers, timeout=15)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # HTML을 파일로 저장해서 구조 분석 (디버깅용)
        # with open('/tmp/naver_search.html', 'w', encoding='utf-8') as f:
        #     f.write(response.text)
        
        blogs_found = []
        
        # 방법 1: JSON 데이터에서 직접 추출 시도
        json_data = extract_from_script_json(response.text)
        if json_data and len(json_data) >= 3:
            print(f"JSON 데이터에서 {len(json_data)}개 블로그 발견", file=sys.stderr)
            return json_data[:3]
        
        # 방법 2: 구조화된 검색 결과에서 순서대로 추출
        # 실제 검색 결과가 나타나는 다양한 패턴 시도
        
        # 패턴 1: li.bx 구조
        search_items = soup.select('li.bx')
        print(f"li.bx 패턴: {len(search_items)}개 발견", file=sys.stderr)
        
        if search_items and len(search_items) >= 3:
            # 동적으로 블로그가 있는 li.bx 항목들을 순서대로 찾기
            blog_rank = 1
            
            for i, item in enumerate(search_items[:15]):
                print(f"li.bx[{i}] 처리 중...", file=sys.stderr)
                
                # 이 항목에 블로그 링크가 있는지 확인
                blog_links = item.find_all('a', href=lambda x: x and 'blog.naver.com' in x)
                
                if blog_links:
                    # .title_link가 있는지 먼저 확인 (정확한 제목 있는 블로그)
                    title_link = item.select_one('.title_link')
                    
                    if title_link:  # 제목이 확실한 블로그만 추출
                        blog_info = extract_blog_from_item(item, blog_rank)
                        if blog_info:
                            blogs_found.append(blog_info)
                            print(f"실제 순서 {blog_rank}위: {blog_info['title'][:50]}...", file=sys.stderr)
                            blog_rank += 1
                            
                            if len(blogs_found) >= 3:
                                break
                        else:
                            print(f"li.bx[{i}] 블로그 추출 실패", file=sys.stderr)
                    else:
                        print(f"li.bx[{i}] .title_link 없음", file=sys.stderr)
                else:
                    print(f"li.bx[{i}] 블로그 링크 없음", file=sys.stderr)
        
        # 패턴 2: div.total_wrap 구조
        if len(blogs_found) < 3:
            total_wraps = soup.select('div.total_wrap')
            print(f"div.total_wrap 패턴: {len(total_wraps)}개 발견", file=sys.stderr)
            
            for wrap in total_wraps:
                items = wrap.find_all('div', recursive=False)  # 직접 자식만
                for i, item in enumerate(items[:5]):
                    blog_info = extract_blog_from_item(item, len(blogs_found)+1)
                    if blog_info and not any(b['url'] == blog_info['url'] for b in blogs_found):
                        blogs_found.append(blog_info)
                        if len(blogs_found) >= 3:
                            break
                if len(blogs_found) >= 3:
                    break
        
        print(f"최종 추출된 블로그: {len(blogs_found)}개", file=sys.stderr)
        return blogs_found
        
    except Exception as e:
        print(f"블로그 추출 오류: {str(e)}", file=sys.stderr)
        return []

def extract_from_script_json(html_text):
    """HTML에서 JSON 데이터 추출 시도"""
    try:
        # 네이버 검색 결과에 포함된 JSON 데이터 패턴 찾기
        json_patterns = [
            r'window\.__APOLLO_STATE__\s*=\s*({.+?});',
            r'window\.__INITIAL_STATE__\s*=\s*({.+?});',
            r'"items"\s*:\s*(\[.+?\])',
            r'"blogSearchResult"\s*:\s*({.+?})',
        ]
        
        for pattern in json_patterns:
            matches = re.findall(pattern, html_text, re.DOTALL)
            if matches:
                try:
                    json_str = matches[0]
                    data = json.loads(json_str)
                    # JSON 구조에서 블로그 정보 추출
                    blogs = parse_blog_data_from_json(data)
                    if blogs:
                        print(f"JSON 패턴에서 {len(blogs)}개 블로그 추출", file=sys.stderr)
                        return blogs
                except:
                    continue
        
        return []
        
    except Exception as e:
        print(f"JSON 추출 오류: {str(e)}", file=sys.stderr)
        return []

def parse_blog_data_from_json(data):
    """JSON 데이터에서 블로그 정보 파싱"""
    try:
        blogs = []
        
        # 다양한 JSON 구조에서 블로그 정보 찾기
        def find_blog_items(obj, path=""):
            if isinstance(obj, dict):
                for key, value in obj.items():
                    if key in ['items', 'results', 'blogs', 'data'] and isinstance(value, list):
                        for item in value:
                            if isinstance(item, dict) and 'blogId' in item or 'url' in item:
                                blog_info = extract_blog_info_from_dict(item)
                                if blog_info:
                                    blogs.append(blog_info)
                    else:
                        find_blog_items(value, f"{path}.{key}")
            elif isinstance(obj, list):
                for i, item in enumerate(obj):
                    find_blog_items(item, f"{path}[{i}]")
        
        find_blog_items(data)
        return blogs[:3]  # 상위 3개만
        
    except Exception as e:
        print(f"JSON 파싱 오류: {str(e)}", file=sys.stderr)
        return []

def extract_blog_info_from_dict(item):
    """딕셔너리에서 블로그 정보 추출"""
    try:
        url = ""
        title = ""
        
        # URL 추출
        if 'url' in item:
            url = item['url']
        elif 'link' in item:
            url = item['link']
        elif 'blogId' in item and 'logNo' in item:
            url = f"https://blog.naver.com/PostView.naver?blogId={item['blogId']}&logNo={item['logNo']}"
        
        # 제목 추출
        if 'title' in item:
            title = item['title']
        elif 'subject' in item:
            title = item['subject']
        elif 'name' in item:
            title = item['name']
        
        if url and 'blog.naver.com' in url and title and len(title) > 5:
            return {
                'url': ensure_postview_format(url),
                'title': clean_title(title),
                'rank': 0  # 순서는 나중에 설정
            }
        
        return None
        
    except Exception as e:
        print(f"블로그 정보 추출 오류: {str(e)}", file=sys.stderr)
        return None

def extract_blog_from_item(item, rank):
    """DOM 요소에서 블로그 정보 추출 - 개선된 버전"""
    try:
        # 모든 링크를 찾아서 블로그 링크 식별
        all_links = item.find_all('a', href=True)
        
        for link in all_links:
            href = link.get('href', '')
            
            # 네이버 블로그 링크인지 확인
            if 'blog.naver.com' not in href:
                continue
            
            # 제목 추출 - 여러 방법 시도
            title = ""
            
            # 방법 1: 링크 자체의 텍스트
            link_text = link.get_text(strip=True)
            if link_text and len(link_text) > 5 and is_valid_title(link_text):  # 길이 조건 완화
                title = link_text
            
            # 방법 2: 현재 li.bx 항목에서 .title_link 직접 찾기
            if not title:
                # 현재 항목에서 .title_link 찾기
                current = link
                for _ in range(8):  # 최대 8단계 상위로 이동
                    if current.parent:
                        current = current.parent
                        if current.name == 'li' and 'bx' in current.get('class', []):
                            title_link = current.select_one('.title_link')
                            if title_link:
                                candidate_text = title_link.get_text(strip=True)
                                if candidate_text and len(candidate_text) > 5 and is_valid_title(candidate_text):
                                    title = candidate_text
                                    break
            
            # 방법 3: 형제 요소에서 제목 찾기
            if not title:
                siblings = link.find_next_siblings()
                for sibling in siblings[:3]:  # 다음 3개 형제만 확인
                    sibling_text = sibling.get_text(strip=True)
                    if sibling_text and len(sibling_text) > 5 and is_valid_title(sibling_text):  # 길이 조건 완화
                        title = sibling_text
                        break
            
            # PostView URL로 변환
            postview_url = ensure_postview_format(href)
            if not postview_url:
                continue
            
            # 최종 검증 및 반환
            if title and is_valid_title(title):
                print(f"블로그 {rank} 추출 성공: {title[:50]}...", file=sys.stderr)
                return {
                    'url': postview_url,
                    'title': clean_title(title),
                    'rank': rank
                }
            elif link_text and len(link_text) > 3:  # 더 관대한 대안
                # 매우 짧은 제목이라도 블로그 링크가 확실하면 사용
                print(f"블로그 {rank} 대안 추출: {link_text[:30]}...", file=sys.stderr)
                return {
                    'url': postview_url,
                    'title': clean_title(link_text) if link_text else f"블로그 포스트 {rank}",
                    'rank': rank
                }
        
        print(f"블로그 {rank} 추출 실패: 유효한 제목을 찾지 못함", file=sys.stderr)
        return None
        
    except Exception as e:
        print(f"항목에서 블로그 추출 오류: {str(e)}", file=sys.stderr)
        return None

def is_valid_title(title):
    """유효한 블로그 제목인지 확인 - 더 관대한 버전"""
    if not title or len(title) < 5:
        return False
    
    # 길이 제한
    if len(title) > 200:
        return False
    
    # 명백히 네이버 UI 요소인 것만 제외 (더 관대하게)
    invalid_exact_matches = [
        '네이버 블로그', '로그인', '더보기', '전체보기', '목록열기',
        '공유하기', '이웃추가', '프롤로그', '블로그 서재', '메뉴',
        '바로가기', '본문', '블로그 홈', '댓글쓰기', '공감하기'
    ]
    
    for invalid in invalid_exact_matches:
        if title == invalid or title.strip() == invalid:
            return False
    
    # URL이나 특수 패턴으로 시작하는 경우 제외
    if title.startswith(('http', 'www', 'javascript:', 'mailto:')):
        return False
    
    # 숫자만 있는 경우 제외
    if title.isdigit():
        return False
    
    return True

def ensure_postview_format(url):
    """URL을 PostView 형태로 변환"""
    try:
        if not url or 'blog.naver' not in url:
            return None
            
        if 'PostView.naver' in url:
            return url
        
        # 일반 URL을 PostView로 변환
        if 'blog.naver.com/' in url:
            path = url.split('blog.naver.com/')[-1]
            parts = path.split('/')
            
            if len(parts) >= 2:
                blog_id = parts[0]
                log_no = parts[1].split('?')[0]
                
                if log_no.isdigit() and len(log_no) > 5:
                    return f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
        
        return None
        
    except:
        return None

def clean_title(title):
    """제목 정리"""
    if not title:
        return ""
    
    # HTML 태그 제거
    title = re.sub(r'<[^>]*>', '', title)
    # 공백 정리
    title = re.sub(r'\s+', ' ', title).strip()
    # 길이 제한
    if len(title) > 100:
        title = title[:97] + "..."
    
    return title

def clean_html_tags(text):
    """HTML 태그 제거 및 텍스트 정리"""
    if not text:
        return ""
    
    # HTML 태그 제거
    text = re.sub(r'<[^>]*>', '', text)
    # 특수 문자 정리
    text = re.sub(r'&[a-zA-Z0-9#]+;', ' ', text)
    # 연속 공백 제거
    text = re.sub(r'\s+', ' ', text)
    # 앞뒤 공백 제거
    text = text.strip()
    
    return text

def scrape_blog_content_simple(url):
    """간단한 블로그 내용 추출"""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.8,en-US;q=0.5,en;q=0.3'
        }
        
        response = requests.get(url, headers=headers, timeout=20)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 다양한 방법으로 본문 추출
        content_selectors = [
            'div.se-main-container',  # 스마트에디터 3.0
            'div.se-text',           # 스마트에디터 2.0
            'div#postViewArea',      # 구버전
            'div.post_ct',           # 일반 포스트
            'div.blog_content'       # 기타
        ]
        
        for selector in content_selectors:
            elements = soup.select(selector)
            if elements:
                content = ""
                for elem in elements:
                    text = elem.get_text(separator=' ', strip=True)
                    if text and len(text) > 50:
                        content += " " + text
                
                if len(content) > 200:
                    return content[:3000]  # 최대 3000자
        
        # 전체 body에서 추출 (fallback)
        body = soup.find('body')
        if body:
            content = body.get_text(separator=' ', strip=True)
            if len(content) > 200:
                return content[:3000]
        
        return ""
        
    except Exception as e:
        print(f"블로그 내용 추출 오류: {url}, {e}", file=sys.stderr)
        return ""

def simple_word_analysis(text, keyword):
    """간단한 단어 빈도 분석"""
    if not text:
        return {}
    
    # 한글 단어만 추출
    words = re.findall(r'[가-힣]{2,}', text)
    
    # 빈도 계산
    word_freq = Counter(words)
    
    # 상위 20개 단어만 반환
    return dict(word_freq.most_common(20))

def analyze_search_intent(keyword, content):
    """네이버 방식 검색의도 분석 - 4가지 의도 카테고리"""
    try:
        content_sample = content[:2000]  # 더 많은 콘텐츠 분석
        
        # 1. 의도 분류 (네이버 분류 참고)
        intent_scores = {
            "Informational": 0,    # 정보 탐색
            "Transactional": 0,    # 구매·거래
            "Navigational": 0,     # 특정 사이트·서비스 탐색
            "Commercial": 0        # 상업적 검토
        }
        
        # 키워드 기반 의도 분석
        if any(word in keyword for word in ['방법', '어떻게', '하는법', '팁', '가이드', '설명', '알아보기']):
            intent_scores["Informational"] += 3
        if any(word in keyword for word in ['추천', '비교', '순위', '리뷰', '후기', '평가']):
            intent_scores["Commercial"] += 3
        if any(word in keyword for word in ['학원', '과외', '수업', '강의', '센터', '클래스']):
            intent_scores["Transactional"] += 2
        if any(word in keyword for word in ['가격', '비용', '료', '얼마', '무료', '할인']):
            intent_scores["Commercial"] += 2
        
        # 콘텐츠 기반 의도 강화
        informational_words = ['정보', '설명', '이해', '알아', '배우', '학습', '공부', '방법', '원리']
        transactional_words = ['등록', '신청', '예약', '상담', '문의', '방문', '선택', '결정']
        commercial_words = ['가격', '비용', '할인', '무료', '이벤트', '프로모션', '특가', '혜택']
        navigational_words = ['홈페이지', '사이트', '블로그', '카페', '공식', '주소', '위치']
        
        for word in informational_words:
            intent_scores["Informational"] += content_sample.count(word) * 0.1
        for word in transactional_words:
            intent_scores["Transactional"] += content_sample.count(word) * 0.1
        for word in commercial_words:
            intent_scores["Commercial"] += content_sample.count(word) * 0.1
        for word in navigational_words:
            intent_scores["Navigational"] += content_sample.count(word) * 0.1
        
        # 최고 점수 의도 결정
        primary_intent = max(intent_scores, key=intent_scores.get)
        
        # 의도별 상세 분석
        intent_descriptions = {
            "Informational": f"'{keyword}' 관련 정보를 탐색하려는 의도가 강합니다. 사용자들은 해당 주제에 대한 기본 지식, 방법론, 개념 이해를 원하고 있습니다.",
            "Transactional": f"'{keyword}' 서비스나 상품을 실제로 이용하려는 의도가 강합니다. 등록, 신청, 구매 등 구체적인 행동을 준비하고 있습니다.",
            "Commercial": f"'{keyword}' 관련 상품이나 서비스를 비교 검토하려는 의도가 강합니다. 가격, 후기, 평판 등을 통해 의사결정을 준비하고 있습니다.",
            "Navigational": f"'{keyword}' 관련 특정 웹사이트나 서비스에 접근하려는 의도가 강합니다. 이미 알고 있는 브랜드나 서비스를 찾고 있습니다."
        }
        
        # 2차 의도도 추가
        sorted_intents = sorted(intent_scores.items(), key=lambda x: x[1], reverse=True)
        secondary_intent = sorted_intents[1][0] if len(sorted_intents) > 1 and sorted_intents[1][1] > 0 else None
        
        analysis = intent_descriptions[primary_intent]
        if secondary_intent and intent_scores[secondary_intent] > intent_scores[primary_intent] * 0.5:
            analysis += f" 또한 {secondary_intent.lower()} 특성도 함께 보입니다."
        
        return analysis
        
    except:
        return f"'{keyword}' 관련 정보를 찾고 있는 사용자들의 검색 의도를 분석중입니다."

def analyze_morpheme_pairs(content, main_keyword):
    """네이버 방식 형태소 분석 및 Co-occurrence 네트워크"""
    try:
        # 1. 전처리 - URL, 특수문자 제거, 정규화
        cleaned_content = re.sub(r'http[s]?://\S+', '', content)
        cleaned_content = re.sub(r'[^\w\s가-힣]', ' ', cleaned_content)
        cleaned_content = re.sub(r'\s+', ' ', cleaned_content)
        
        # 2. 의미있는 형태소 분석 - 완전한 단어 단위 추출
        # 복합어와 완전한 명사 우선 추출
        meaningful_words = []
        
        # Step 1: 긴 복합어 먼저 추출 (4-8글자)
        compound_words = re.findall(r'[가-힣]{4,8}', cleaned_content)
        for word in compound_words:
            # 의미있는 복합어만 선별 (끝이 명사형태로 끝나는 것)
            if word.endswith(('업체', '회사', '센터', '학원', '방법', '기술', '서비스', '시스템', '프로그램', '솔루션')):
                meaningful_words.append(word)
        
        # Step 2: 일반 명사 추출 (2-5글자)
        regular_nouns = re.findall(r'[가-힣]{2,5}', cleaned_content)
        
        # 절반짜리 형태소 필터링
        incomplete_patterns = [
            r'.*제$',  # "홈페이지제" 같은 불완전한 형태소
            r'^제.*',  # "제작업체"에서 "제"만 떨어진 것
            r'.*의$',  # "업체의" 같은 조사 포함
            r'.*을$', r'.*를$', r'.*이$', r'.*가$',  # 조사 포함
            r'.*에서$', r'.*에게$', r'.*로$', r'.*으로$'  # 조사 포함
        ]
        
        filtered_nouns = []
        for word in regular_nouns:
            # 불완전한 패턴 제외
            is_incomplete = any(re.match(pattern, word) for pattern in incomplete_patterns)
            if not is_incomplete and len(word) >= 2:
                filtered_nouns.append(word)
        
        # 복합어 우선, 일반 명사 후순위로 결합
        nouns = meaningful_words + filtered_nouns
        
        # 3. 불용어 제거 (의미없는 단어, 조사, 어미, 접속사 등)
        stopwords = {
            # 접속사, 부사
            '그리고', '하지만', '그런데', '따라서', '또한', '즉', '예를', '들어',
            '이런', '저런', '그런', '어떤', '이것', '저것', '그것', '여기', '저기', '거기',
            '때문', '경우', '사실', '정말', '진짜', '아직', '이미', '벌써', '곧', '먼저',
            '다시', '또', '더', '가장', '매우', '너무', '정말', '아주', '꽤', '상당',
            '약간', '조금', '많이', '적게', '크게', '작게', '길게', '짧게',
            # 의미없는 절반짜리 형태소
            '홈페이지제', '제작업', '페이지제', '작업체', '업체의', '회사의', '센터의',
            # 일반적인 동사 어간
            '있습니다', '합니다', '됩니다', '있는', '하는', '되는', '만드는', '보는',
            # 불완전한 형태소
            '제', '의', '을', '를', '이', '가', '에서', '에게', '로', '으로'
        }
        
        nouns = [word for word in nouns if word not in stopwords and len(word) >= 2]
        word_freq = Counter(nouns)
        
        # 4. TF-IDF 스코어링 (문서 빈도 기반 중요도)
        total_words = len(nouns)
        significant_words = []
        
        for word, freq in word_freq.items():
            if freq >= 2:  # 최소 2회 이상 등장 (기준 완화)
                tf_score = freq / total_words
                # 단어 길이 가중치 (더 긴 단어에 높은 점수)
                length_weight = min(2.0, len(word) / 2)
                # 복합어 보너스 (띄어쓰기 없는 긴 단어)
                compound_bonus = 1.5 if len(word) >= 4 else 1.0
                
                score = tf_score * length_weight * compound_bonus
                significant_words.append((word, freq, score))
        
        # 스코어 순으로 정렬
        significant_words.sort(key=lambda x: x[2], reverse=True)
        
        # 5. Co-occurrence 네트워크 구축
        pairs = []
        main_keyword_clean = re.sub(r'[^가-힣]', '', main_keyword)
        
        # 문장 단위로 공출현 분석
        sentences = re.split(r'[.!?]\s*', cleaned_content)
        
        for word_data in significant_words[:20]:  # 상위 20개 단어
            word = word_data[0]
            if word == main_keyword_clean or len(word) < 2:
                continue
            
            # 공출현 빈도 계산 (같은 문장에서 등장하는 횟수)
            co_occurrence = 0
            for sentence in sentences:
                if main_keyword_clean in sentence and word in sentence:
                    co_occurrence += 1
            
            # 공출현이 없어도 높은 빈도의 중요 단어들은 포함
            if co_occurrence > 0 or word_freq[word] >= 5:
                # 공출현이 없으면 1로 설정
                if co_occurrence == 0:
                    co_occurrence = 1
                
                # 의미적 관련성 스코어 계산
                semantic_score = co_occurrence / max(len(sentences), 1) * 100
                
                # 키워드 카테고리 분류
                category = classify_keyword_category(word)
                
                pairs.append({
                    'keyword1': main_keyword_clean,
                    'keyword2': word,
                    'cnt1': word_freq.get(main_keyword_clean, 0),
                    'cnt2': word_freq[word],
                    'co_occurrence': co_occurrence,
                    'semantic_score': round(semantic_score, 2),
                    'category': category,
                    'tf_score': round(word_data[2], 4)
                })
        
        # 6. 공출현 빈도와 의미 스코어로 정렬
        pairs.sort(key=lambda x: (x['co_occurrence'], x['semantic_score']), reverse=True)
        
        return pairs[:15]  # 상위 15개 쌍 반환
        
    except Exception as e:
        print(f"형태소 분석 오류: {e}", file=sys.stderr)
        return []

def classify_keyword_category(word):
    """키워드 카테고리 분류"""
    categories = {
        'business': ['사업', '창업', '운영', '수익', '투자', '자본', '경영', '매출', '법인', '등록'],
        'education': ['학원', '수업', '강의', '교육', '학습', '과외', '선생', '강사', '교사', '스쿨'],
        'emotion': ['불안', '걱정', '두려', '자신', '확신', '만족', '기대', '희망', '감정'],
        'action': ['방법', '연습', '훈련', '실습', '체험', '도전', '시작', '준비', '계획'],
        'result': ['효과', '결과', '성과', '향상', '개선', '발전', '성공', '합격', '달성'],
        'feature': ['특징', '장점', '단점', '차이', '비교', '선택', '추천', '후기', '평가'],
        'location': ['서울', '호치민', '베트남', '국내', '해외', '현지', '지역', '위치', '주소'],
        'finance': ['가격', '비용', '할인', '무료', '달러', '수수료', '주식', '주가', '금리']
    }
    
    for category, keywords in categories.items():
        if any(keyword in word for keyword in keywords):
            return category
    
    return 'general'

def create_empty_result(keyword):
    """빈 결과 생성"""
    return {
        "keyword": keyword,
        "blogs_found": 0,
        "blogs_extracted": 0,
        "word_frequency": {},
        "search_intent": f"'{keyword}' 관련 정보를 찾고 있습니다.",
        "morpheme_pairs": [],
        "blog_contents": [],
        "total_words": 0,
        "analysis_method": "empty"
    }

if __name__ == "__main__":
    if len(sys.argv) < 2 or len(sys.argv) > 3:
        print("사용법: python order_fixed_analyzer.py <키워드> [세션ID]", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    session_id = sys.argv[2] if len(sys.argv) == 3 else None
    result = analyze_keyword_with_correct_order(keyword, session_id)
    print(json.dumps(result, ensure_ascii=False, indent=2))