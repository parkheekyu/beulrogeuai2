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

def get_naver_blogs_with_api(keyword, client_id, client_secret, max_results=3):
    """네이버 통합검색 API를 사용해서 블로그 URL들을 가져오기 (웹 검색과 동일한 결과)"""
    try:
        # 통합검색 API로 변경하여 실제 웹 검색과 동일한 결과 추출 (정확한 키워드 매칭)
        enc_text = urllib.parse.quote(f'"{keyword}"')  # 따옴표로 감싸서 정확한 매칭
        
        # 통합검색 API 사용 (실제 네이버 검색과 동일한 알고리즘)
        url_webkr = f"https://openapi.naver.com/v1/search/webkr?query={enc_text}&display=100&sort=sim&start=1"
        
        print(f"통합검색 API 사용:", file=sys.stderr)
        print(f"  URL: {url_webkr}", file=sys.stderr)
        
        url = url_webkr
        
        print(f"네이버 API 요청 URL: {url}", file=sys.stderr)
        
        request = urllib.request.Request(url)
        request.add_header("X-Naver-Client-Id", client_id)
        request.add_header("X-Naver-Client-Secret", client_secret)
        
        response = urllib.request.urlopen(request)
        rescode = response.getcode()
        
        if rescode == 200:
            response_body = response.read()
            data = json.loads(response_body.decode('utf-8'))
            
            print(f"API 응답 받음 - 총 {len(data.get('items', []))}개 결과", file=sys.stderr)
            
            naver_urls = []
            titles = []
            postdates = []
            
            print(f"통합검색 결과: {len(data['items'])}개", file=sys.stderr)
            
            # 통합검색 결과에서 블로그만 필터링
            blog_items = []
            for item in data['items']:
                if 'blog.naver' in item['link']:
                    blog_items.append(item)
            
            print(f"블로그 필터링 결과: {len(blog_items)}개", file=sys.stderr)
            
            # 상위 3개 블로그 선택
            selected_items = blog_items[:max_results]
            print(f"최종 선택: {len(selected_items)}개", file=sys.stderr)
            for i, item in enumerate(selected_items):
                clean_title = re.sub(r'<[^>]*>', '', item['title'])
                print(f"  선택 {i+1}: {clean_title}", file=sys.stderr)
            
            # 선택된 블로그들 처리
            for i, item in enumerate(selected_items):
                clean_title = re.sub(r'<[^>]*>', '', item['title'])
                print(f"처리 중인 블로그 {i+1}: {clean_title}", file=sys.stderr)
                
                if 'blog.naver' in item['link']:
                    # PostView URL로 변환
                    original_url = item['link']
                    processed_url = original_url
                    
                    if 'PostView.naver' not in original_url:
                        # URL 패턴 변환
                        if '/PostList.naver' in original_url:
                            print(f"블로그 {i+1}: PostList URL 스킵", file=sys.stderr)
                            continue
                        
                        try:
                            # 다양한 URL 패턴 처리
                            if 'blog.naver.com/' in original_url:
                                # 표준 블로그 URL 패턴: https://blog.naver.com/blogId/logNo
                                parts = original_url.replace('https://blog.naver.com/', '').split('/')
                                if len(parts) >= 2 and parts[1]:  # logNo가 있는 경우
                                    blog_id = parts[0]
                                    log_no = parts[1].split('?')[0]
                                    processed_url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
                                    print(f"블로그 {i+1}: URL 변환 성공 - {processed_url}", file=sys.stderr)
                                elif len(parts) >= 1:  # blogId만 있는 경우 (메인 페이지)
                                    blog_id = parts[0]
                                    print(f"블로그 {i+1}: 메인 페이지 URL - 최신 글 검색 필요", file=sys.stderr)
                                    # 메인 페이지 URL도 처리 시도
                                    processed_url = original_url
                                else:
                                    print(f"블로그 {i+1}: URL 패턴 인식 실패 - {original_url}", file=sys.stderr)
                                    processed_url = original_url
                            else:
                                print(f"블로그 {i+1}: 지원하지 않는 URL 패턴 - {original_url}", file=sys.stderr)
                                processed_url = original_url
                        except Exception as e:
                            print(f"블로그 {i+1}: URL 변환 오류 - {e}", file=sys.stderr)
                            processed_url = original_url
                    
                    naver_urls.append(processed_url)
                    
                    # HTML 태그 제거
                    title = re.sub(r'<[^>]*>', '', item['title'])
                    titles.append(title)
                    # postdate가 없을 수 있음
                    postdates.append(item.get('postdate', '날짜 정보 없음'))
            
            return naver_urls[:max_results], titles[:max_results], postdates[:max_results]
        else:
            print(f"네이버 API 오류: {rescode}", file=sys.stderr)
            return [], [], []
            
    except Exception as e:
        print(f"네이버 API 호출 오류: {str(e)}", file=sys.stderr)
        return [], [], []

def extract_blog_content_requests(url):
    """requests를 사용해서 블로그 내용 추출 (기존 방식 개선)"""
    try:
        print(f"블로그 URL 처리 중: {url}", file=sys.stderr)
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        
        # URL에서 blogId와 logNo 추출
        if 'PostView.naver' in url:
            import urllib.parse
            parsed_url = urllib.parse.urlparse(url)
            query_params = urllib.parse.parse_qs(parsed_url.query)
            
            if 'blogId' in query_params and 'logNo' in query_params:
                blog_id = query_params['blogId'][0]
                log_no = query_params['logNo'][0]
                
                # iframe 내부 URL 직접 접근
                iframe_url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}&redirect=Dlog&widgetTypeCall=true"
                
                response = requests.get(iframe_url, headers=headers, timeout=10)
                response.raise_for_status()
                
                soup = BeautifulSoup(response.text, 'html.parser')
                
                # 블로그 제목 추출 시도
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
                        if extracted_title and len(extracted_title) > 5:  # 너무 짧은 제목 제외
                            break
                
                # 다양한 셀렉터로 내용 추출 시도
                content_selectors = [
                    "div.se-main-container",
                    "div.se-component-content", 
                    "div.__se_component_area",
                    "div.blog-content",
                    "div.post-content",
                    "div#postViewArea",
                    "div.post_ct",
                    "div.se-text"
                ]
                
                content = ""
                for selector in content_selectors:
                    elements = soup.select(selector)
                    if elements:
                        content = ' '.join([elem.get_text(strip=True) for elem in elements])
                        break
                
                if not content:
                    # body 전체에서 텍스트 추출
                    body = soup.find('body')
                    if body:
                        # 스크립트와 스타일 태그 제거
                        for script in body(["script", "style"]):
                            script.decompose()
                        content = body.get_text(strip=True)
                
                # 텍스트 정리
                content = re.sub(r'\s+', ' ', content)
                content = content.replace('\u200b', '')  # 제로 폭 공백 제거
                
                # 추출된 제목과 내용을 함께 반환
                return {
                    'title': extracted_title,
                    'content': content
                }
        
        # PostView URL이 아닌 경우 (메인 페이지 등)
        else:
            # 메인 페이지에서 최신 글 찾기
            response = requests.get(url, headers=headers, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # 메인 페이지에서 최신 글 링크 찾기
            post_links = []
            
            # 다양한 패턴의 블로그 글 링크 찾기
            link_selectors = [
                "a[href*='PostView.naver']",
                "a[href*='/PostView/']",
                "div.item a",
                "li.item a",
                "div.post a"
            ]
            
            for selector in link_selectors:
                links = soup.select(selector)
                for link in links:
                    href = link.get('href')
                    if href and ('PostView' in href or 'logNo' in href):
                        if href.startswith('/'):
                            href = 'https://blog.naver.com' + href
                        post_links.append(href)
                        break  # 첫 번째 글만
                if post_links:
                    break
            
            # 찾은 글이 있으면 재귀적으로 호출
            if post_links:
                return extract_blog_content_requests(post_links[0])
            
            # 메인 페이지에서 직접 내용 추출
            content = soup.get_text(strip=True)
            content = re.sub(r'\s+', ' ', content)
            
            return {
                'title': "블로그 메인 페이지",
                'content': content[:1000] if content else "내용을 추출할 수 없습니다."
            }
        
        return {
            'title': '',
            'content': ''
        }
        
    except Exception as e:
        print(f"블로그 내용 추출 오류 ({url}): {str(e)}", file=sys.stderr)
        return {
            'title': '',
            'content': ''
        }

def analyze_search_intent(keyword, top_keywords):
    """키워드와 상위 키워드를 바탕으로 검색의도 분석"""
    try:
        # 키워드 패턴 기반 검색의도 분석
        keyword_lower = keyword.lower()
        top_words = [word for word, count in top_keywords] if top_keywords else []
        
        # 교육/학원 관련 의도 패턴
        education_patterns = {
            '학원': '학원 선택 및 교육 서비스 비교 의도',
            '교육': '교육 프로그램 및 학습 방법 탐색 의도',
            '수업': '수업 방식 및 커리큘럼 정보 탐색 의도',
            '강의': '강의 내용 및 강사 정보 파악 의도',
            '과외': '개인 맞춤 교육 서비스 탐색 의도'
        }
        
        # 기술/스킬 관련 의도 패턴
        skill_patterns = {
            '스피치': '발표 및 소통 능력 향상을 위한 학습 의도',
            '발표': '발표 기술 및 자신감 향상 학습 의도',
            '면접': '면접 준비 및 실전 대응 능력 향상 의도',
            '보이스': '목소리 훈련 및 발성 교정 학습 의도',
            '영어': '영어 실력 향상 및 회화 능력 개발 의도'
        }
        
        # 문제해결 관련 의도 패턴
        problem_patterns = {
            '불안': '불안감 극복 및 자신감 회복 솔루션 탐색 의도',
            '긴장': '긴장감 완화 및 안정감 확보 방법 탐색 의도',
            '극복': '특정 어려움 해결 및 개선 방법 탐색 의도',
            '해결': '문제 상황 타개 및 실질적 해법 모색 의도'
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
            for pattern, description in problem_patterns.items():
                if pattern in keyword_lower or any(pattern in word for word in top_words):
                    intent = description
                    break
        
        # 일반적인 정보 탐색 의도로 폴백
        if not intent:
            intent = f"'{keyword}' 관련 정보 및 해결방안 탐색을 통한 학습 및 개선 의도"
            
        return intent
        
    except Exception as e:
        print(f"검색의도 분석 오류: {str(e)}", file=sys.stderr)
        return f"'{keyword}' 관련 정보 탐색 의도"

def analyze_keyword_with_improved_api(keyword):
    """개선된 네이버 API 기반 키워드 분석"""
    client_id = os.getenv('NAVER_CLIENT_ID')
    client_secret = os.getenv('NAVER_CLIENT_SECRET')
    
    # API 키가 없으면 기존 방식으로 폴백
    if not client_id or not client_secret:
        print("네이버 API 키가 없어 기존 방식으로 진행합니다", file=sys.stderr)
        return fallback_to_existing_method(keyword)
    
    print(f"키워드 '{keyword}' 분석 시작 (네이버 API 사용)...", file=sys.stderr)
    
    # 1. 네이버 API로 블로그 URL 가져오기
    urls, titles, postdates = get_naver_blogs_with_api(keyword, client_id, client_secret)
    
    if not urls:
        print("API 검색 결과가 없어 기존 방식으로 폴백합니다", file=sys.stderr)
        return fallback_to_existing_method(keyword)
    
    print(f"찾은 블로그 URL: {len(urls)}개", file=sys.stderr)
    
    # 2. 각 블로그에서 내용 추출
    all_text = ""
    blog_contents = []
    extracted_count = 0
    
    for i, url in enumerate(urls):
        print(f"블로그 {i+1} 내용 추출 중...", file=sys.stderr)
        
        blog_data = extract_blog_content_requests(url)
        
        if blog_data and blog_data.get('content') and len(blog_data['content']) > 100:  # 최소 길이 체크
            content = blog_data['content']
            extracted_title = blog_data.get('title', '')
            
            all_text += " " + content
            
            # 추출된 제목이 있으면 사용, 없으면 API 제목 사용
            final_title = extracted_title if extracted_title else (titles[i] if i < len(titles) else f"블로그 {i+1}")
            
            blog_contents.append({
                "url": url,
                "title": final_title,
                "content": content[:500],  # 요약용으로 500자만 저장
                "length": len(content)
            })
            
            extracted_count += 1
            print(f"블로그 {i+1} 추출 완료 (길이: {len(content)}자)", file=sys.stderr)
        else:
            print(f"블로그 {i+1} 내용 추출 실패", file=sys.stderr)
    
    if not all_text.strip():
        print("내용 추출 실패로 기존 방식으로 폴백합니다", file=sys.stderr)
        return fallback_to_existing_method(keyword)
    
    # 3. 단어 빈도 분석 (명사 중심 필터링)
    words = re.findall(r'[가-힣]{2,}', all_text)
    
    # 제외할 조사, 부사, 어미, 접속사 등
    exclude_words = {
        '그리고', '하지만', '그래서', '그런데', '이렇게', '저렇게', '항상', '보통', '아마도', '특히',
        '조금', '많이', '아주', '정말', '매우', '너무', '상당히', '약간', '어느', '모든', '각각',
        '때문에', '그래도', '하나', '둘', '셋', '가지', '정도', '쪽으로', '위해서', '따라서',
        '이런', '저런', '어떤', '이것', '저것', '그것', '여기', '저기', '거기', '어디', '언제',
        '누구', '무엇', '어떻게', '왜', '얼마나', '처럼', '같이', '처럼', '만큼', '까지',
        '부터', '에서', '에게', '한테', '께서', '에서', '으로', '로써', '에서', '에게서',
        '라고', '이라고', '다고', '한다고', '된다고', '라는', '이라는', '다는', '한다는',
        '입니다', '습니다', '세요', '거나', '거든', '지만', '면서', '으면', '다면',
        '니다', '어요', '해요', '이요', '예요', '이에요', '네요', '더라', '더니',
        '하고', '그리고', '또는', '혹은', '그런', '이런', '저런', '어떤', '이번', '다음',
        '올해', '작년', '내년', '이제', '지금', '오늘', '어제', '내일', '모레', '요즘',
        '가서', '와서', '해서', '되어', '되는', '하는', '있는', '없는', '좋은', '나쁜',
        '맞는', '틀린', '새로운', '오래된', '빠른', '느린', '큰', '작은', '높은', '낮은',
        '만들어', '하기', '되기', '가기', '오기', '보기', '듣기', '말하기', '읽기', '쓰기',
        '생각', '느낌', '마음', '기분', '감정', '상황', '경우', '때문', '이유', '목적',
        '결과', '영향', '효과', '작용', '역할', '기능', '특징', '장점', '단점', '문제',
        '해결', '방법', '방식', '과정', '단계', '절차', '순서', '계획', '준비', '시작',
        '진행', '완료', '마무리', '종료', '끝나', '마지막', '처음', '시작', '중간', '도중',
        '동안', '시간', '기간', '순간', '잠깐', '잠시', '곧', '바로', '즉시', '천천히',
        '빨리', '늦게', '일찍', '제때', '때마침', '갑자기', '서서히', '점점', '차츰', '더욱',
        '계속', '반복', '다시', '또다시', '재차', '한번', '두번', '여러번', '몇번', '자주',
        '가끔', '종종', '때로', '이따가', '나중에', '미리', '먼저', '다음에', '끝에',
        '마침', '드디어', '역시', '물론', '당연히', '확실히', '분명히', '분명', '명확히'
    }
    
    # 제외 단어와 짧은 단어 필터링
    filtered_words = []
    for word in words:
        if (len(word) >= 2 and 
            word not in exclude_words and 
            not re.match(r'^[가-힣]*[은는이가을를에서의도로부터까지만]$', word) and  # 조사로 끝나는 단어 제외
            not re.match(r'^[가-힣]*[하다지다되다같다]$', word) and  # 동사 어간 제외
            not word.endswith('적으로') and  # 부사형 제외
            not word.endswith('하게') and
            not word.endswith('스럽게')):
            filtered_words.append(word)
    
    word_counts = Counter(filtered_words)
    
    # 더 엄격한 필터링 - 명사형 단어만 선별
    noun_like_words = []
    for word, count in word_counts.most_common(100):
        # 동사형 패턴 제외
        if (not word.endswith('다') and 
            not word.endswith('기') and
            not word.endswith('며') and
            not word.endswith('아') and
            not word.endswith('어') and
            not word.endswith('여') and
            not word.endswith('네') and
            not word.endswith('요') and
            not word.endswith('죠') and
            not word.endswith('게') and
            not word.endswith('지') and
            not word.endswith('니') and
            # 일반적인 부사, 형용사 어미 제외
            not word.endswith('히') and
            not word.endswith('로') and
            not word.endswith('게') and
            not word.endswith('이') and
            # 핵심 키워드에 집중
            len(word) >= 2 and
            count >= 2):  # 최소 2번 이상 나타난 단어만
            noun_like_words.append((word, count))
    
    # 상위 30개 명사형 단어만 선택
    top_words = noun_like_words[:30]
    
    # 검색의도 분석
    search_intent = analyze_search_intent(keyword, top_words[:10])
    
    return {
        "keyword": keyword,
        "blogs_found": len(urls),
        "blogs_extracted": extracted_count,
        "word_frequency": top_words,
        "search_intent": search_intent,
        "blog_contents": blog_contents,
        "total_words": len(set(filtered_words))
    }

def fallback_to_existing_method(keyword):
    """기존 방식으로 폴백"""
    try:
        # 기존 naver_analyzer.py 임포트 및 실행
        import subprocess
        result = subprocess.run(['python3', 'server/scripts/naver_analyzer.py', keyword], 
                              capture_output=True, text=True, cwd='.')
        
        if result.returncode == 0:
            return json.loads(result.stdout)
        else:
            print(f"기존 방식도 실패: {result.stderr}", file=sys.stderr)
            return {
                "keyword": keyword,
                "blogs_found": 0,
                "blogs_extracted": 0,
                "word_frequency": [],
                "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
                "blog_contents": [],
                "total_words": 0,
                "error": "키워드 분석에 실패했습니다"
            }
    except Exception as e:
        print(f"폴백 방식 오류: {str(e)}", file=sys.stderr)
        return {
            "keyword": keyword,
            "blogs_found": 0,
            "blogs_extracted": 0,
            "word_frequency": [],
            "search_intent": f"'{keyword}' 관련 정보 탐색 의도",
            "blog_contents": [],
            "total_words": 0,
            "error": "키워드 분석에 실패했습니다"
        }

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("사용법: python improved_naver_analyzer.py <키워드>")
        sys.exit(1)
    
    keyword = sys.argv[1]
    result = analyze_keyword_with_improved_api(keyword)
    print(json.dumps(result, ensure_ascii=False, indent=2))