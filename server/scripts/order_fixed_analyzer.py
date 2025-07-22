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

def analyze_keyword_with_correct_order(keyword):
    """순서 정확성에 특화된 키워드 분석"""
    print(f"키워드 '{keyword}' 순서 정확성 우선 분석 시작...", file=sys.stderr)
    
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
                    'length': len(clean_content)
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
    """검색의도 분석"""
    try:
        # 키워드와 콘텐츠 기반으로 검색의도 분석
        content_sample = content[:1000]  # 처음 1000자만 사용
        
        # 기본적인 의도 분류
        if any(word in keyword for word in ['방법', '어떻게', '하는법', '팁']):
            intent_type = "방법 탐색"
        elif any(word in keyword for word in ['추천', '비교', '순위', '리뷰']):
            intent_type = "정보 수집"
        elif any(word in keyword for word in ['학원', '과외', '수업', '강의']):
            intent_type = "교육 서비스"
        elif any(word in keyword for word in ['가격', '비용', '료', '얼마']):
            intent_type = "비용 정보"
        else:
            intent_type = "일반 정보"
        
        # 검색의도 상세 분석
        intent_analysis = f"'{keyword}' 키워드로 검색하는 사용자들은 주로 {intent_type}를 원하고 있습니다. "
        
        if "교육" in content_sample or "학습" in content_sample:
            intent_analysis += "교육 및 학습 관련 정보를 찾고 있으며, "
        if "경험" in content_sample or "후기" in content_sample:
            intent_analysis += "실제 경험담과 후기를 통한 검증된 정보를 원하고, "
        if "전문" in content_sample or "프로" in content_sample:
            intent_analysis += "전문적이고 신뢰할 수 있는 정보를 추구합니다."
        
        return intent_analysis
        
    except:
        return f"'{keyword}' 관련 정보를 찾고 있는 사용자들의 검색 의도를 분석중입니다."

def analyze_morpheme_pairs(content, main_keyword):
    """형태소 분석 및 키워드 쌍 생성"""
    try:
        # 간단한 형태소 분석 (한글 2-4글자 단어 추출)
        words = re.findall(r'[가-힣]{2,4}', content)
        word_freq = Counter(words)
        
        # 주요 키워드들 추출 (빈도 5 이상)
        significant_words = [word for word, freq in word_freq.items() if freq >= 5]
        
        # 키워드 쌍 생성 및 공출현 빈도 계산
        pairs = []
        main_keyword_clean = re.sub(r'[^가-힣]', '', main_keyword)
        
        for word in significant_words[:15]:  # 상위 15개 단어
            if word != main_keyword_clean and len(word) >= 2:
                # 공출현 빈도 계산 (단순화된 방식 - 더 관대하게)
                co_occurrence = max(1, min(word_freq[word], word_freq.get(main_keyword_clean, 1)))
                pairs.append({
                    'keyword1': main_keyword_clean,
                    'keyword2': word,
                    'cnt1': word_freq.get(main_keyword_clean, 0),
                    'cnt2': word_freq[word],
                    'co_occurrence': co_occurrence
                })
        
        # 빈도순으로 정렬
        pairs.sort(key=lambda x: x['co_occurrence'], reverse=True)
        
        return pairs[:10]  # 상위 10개 쌍만 반환
        
    except:
        return []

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
    if len(sys.argv) != 2:
        print("사용법: python order_fixed_analyzer.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    result = analyze_keyword_with_correct_order(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))