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
        
        # 3. 단어 빈도 분석
        word_frequency = analyze_word_frequency(all_content, keyword)
        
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
        
        print(f"하이브리드 분석 완료: {len(extracted_blogs)}개 추출", file=sys.stderr)
        return result
        
    except Exception as e:
        print(f"분석 오류: {str(e)}", file=sys.stderr)
        return create_empty_result(keyword)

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
                            if 'blog.naver.com' in href and 'PostView' in href:
                                title_elem = link
                                break
                    
                    if title_elem:
                        href = title_elem.get('href', '')
                        title = title_elem.get_text(strip=True)
                        
                        # 네이버 블로그 PostView 링크인지 확인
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

def analyze_search_intent(keyword, word_frequency):
    """키워드와 빈도 분석을 통한 검색 의도 심층 분석"""
    if not word_frequency:
        return f"'{keyword}' 관련 기본 정보를 찾고 있는 것으로 보입니다."
    
    # 키워드별 의도 카테고리 분류
    intent_categories = {
        "문제해결": ["극복", "해결", "치료", "개선", "방법", "도움", "상담", "지원"],
        "학습욕구": ["학원", "수업", "강의", "교육", "훈련", "연습", "코칭", "피드백"],
        "감정관리": ["불안", "긴장", "공포", "두려움", "걱정", "스트레스", "마음"],
        "성과지향": ["자신감", "성공", "합격", "효과", "변화", "향상", "발전", "성취"],
        "실용정보": ["면접", "취업", "발표", "말하기", "소통", "표현", "전달"],
        "체험후기": ["후기", "경험", "느낌", "만족", "추천", "선택", "결정"]
    }
    
    # 각 카테고리별 점수 계산
    category_scores = {}
    total_word_count = sum(item['count'] for item in word_frequency)
    
    for category, keywords in intent_categories.items():
        score = 0
        matched_words = []
        
        for freq_item in word_frequency:
            word = freq_item['word']
            count = freq_item['count']
            
            for intent_keyword in keywords:
                if intent_keyword in word:
                    score += count
                    if word not in matched_words:
                        matched_words.append(word)
                    break
        
        if score > 0:
            category_scores[category] = {
                'score': score,
                'percentage': round((score / total_word_count) * 100, 1),
                'words': matched_words[:3]  # 상위 3개만
            }
    
    # 가장 높은 점수의 카테고리들 찾기
    if not category_scores:
        return f"'{keyword}' 관련 일반적인 정보 탐색 의도로 보입니다."
    
    # 점수 순으로 정렬
    sorted_categories = sorted(category_scores.items(), key=lambda x: x[1]['score'], reverse=True)
    
    # 의도 분석 결과 생성
    primary_intent = sorted_categories[0]
    primary_category = primary_intent[0]
    primary_data = primary_intent[1]
    
    # 검색 의도 텍스트 생성
    intent_texts = {
        "문제해결": f"'{keyword}' 문제를 직접 해결하고 싶어하는 적극적 해결 의도",
        "학습욕구": f"'{keyword}' 관련 체계적 학습을 통한 실력 향상 의도", 
        "감정관리": f"'{keyword}' 관련 감정적 어려움을 관리하고 싶은 의도",
        "성과지향": f"'{keyword}' 분야에서 구체적 성과를 얻고자 하는 목표 지향 의도",
        "실용정보": f"'{keyword}' 관련 실무에 바로 적용 가능한 정보 탐색 의도",
        "체험후기": f"'{keyword}' 관련 실제 경험담과 후기를 통한 정보 수집 의도"
    }
    
    main_intent = intent_texts.get(primary_category, f"'{keyword}' 관련 정보 탐색")
    
    # 부가 의도 추가 (2순위가 있고 점수가 의미있을 때)
    additional_info = ""
    if len(sorted_categories) > 1:
        secondary_intent = sorted_categories[1]
        secondary_category = secondary_intent[0]
        secondary_percentage = secondary_intent[1]['percentage']
        
        if secondary_percentage > 10:  # 10% 이상일 때만 언급
            additional_texts = {
                "문제해결": "구체적인 해결책 모색",
                "학습욕구": "체계적 학습 방법 탐색", 
                "감정관리": "심리적 부담 완화 방법",
                "성과지향": "실질적 성과 달성",
                "실용정보": "실무 적용 가능한 정보",
                "체험후기": "실제 사용자 경험"
            }
            
            secondary_text = additional_texts.get(secondary_category, "부가적 정보")
            additional_info = f", 동시에 {secondary_text}에도 관심을 보이고 있습니다"
    
    # 핵심 키워드 언급
    key_words = primary_data['words']
    if key_words:
        key_words_text = f" (핵심: {', '.join(key_words[:2])})"
    else:
        key_words_text = ""
    
    return main_intent + additional_info + key_words_text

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