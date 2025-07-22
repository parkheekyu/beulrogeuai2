#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import requests
import urllib.parse
from bs4 import BeautifulSoup

def debug_naver_search_structure(keyword):
    """네이버 검색 결과 구조를 자세히 분석하여 순서 파악"""
    try:
        quoted_keyword = urllib.parse.quote(keyword)
        search_url = f"https://search.naver.com/search.naver?where=view&sm=tab_jum&query={quoted_keyword}"
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.8,en-US;q=0.5,en;q=0.3'
        }
        
        print(f"네이버 검색 구조 분석: {search_url}", file=sys.stderr)
        
        response = requests.get(search_url, headers=headers, timeout=15)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # HTML 구조 저장 (디버깅용)
        with open('/tmp/naver_debug.html', 'w', encoding='utf-8') as f:
            f.write(response.text)
        
        print("=== 네이버 검색 결과 구조 분석 ===", file=sys.stderr)
        
        # 1. 모든 블로그 링크를 순서대로 찾기
        print("\n1. 전체 블로그 링크 순서:", file=sys.stderr)
        all_blog_links = soup.find_all('a', href=lambda x: x and 'blog.naver.com' in x)
        
        for i, link in enumerate(all_blog_links[:10]):
            href = link.get('href', '')
            title = link.get_text(strip=True)
            print(f"  {i+1}. {title[:50]}... -> {href[:80]}", file=sys.stderr)
        
        # 2. li.bx 구조 분석
        print("\n2. li.bx 구조 분석:", file=sys.stderr)
        search_items = soup.select('li.bx')
        
        for i, item in enumerate(search_items[:10]):
            print(f"\n--- li.bx[{i}] ---", file=sys.stderr)
            
            # 이 항목 안의 모든 링크 찾기
            item_links = item.find_all('a', href=True)
            for j, link in enumerate(item_links):
                href = link.get('href', '')
                if 'blog.naver.com' in href:
                    title = link.get_text(strip=True)
                    print(f"  링크 {j}: {title[:40]}... -> {href[:60]}", file=sys.stderr)
            
            # 제목 클래스들 확인
            title_selectors = ['.total_tit', '.api_txt_lines', '.title_link', 'dt a', 'h3']
            for selector in title_selectors:
                elements = item.select(selector)
                if elements:
                    for elem in elements:
                        text = elem.get_text(strip=True)
                        if text and len(text) > 10:
                            print(f"  제목 ({selector}): {text[:50]}...", file=sys.stderr)
        
        # 3. 특정 패턴으로 정확한 검색 결과 순서 찾기
        print("\n3. 검색 결과 순서 패턴 분석:", file=sys.stderr)
        
        # 방법 A: data-order, data-rank 등의 속성 찾기
        ordered_items = soup.select('[data-order], [data-rank], [data-position]')
        if ordered_items:
            print("순서 속성이 있는 요소들:", file=sys.stderr)
            for item in ordered_items[:5]:
                attrs = item.attrs
                print(f"  {attrs}", file=sys.stderr)
        
        # 방법 B: 검색 결과 컨테이너의 직접 자식들
        result_containers = soup.select('.lst_total, .total_wrap, .api_ani_send')
        for container in result_containers:
            print(f"\n컨테이너: {container.get('class', [])}", file=sys.stderr)
            direct_children = container.find_all(recursive=False)
            for i, child in enumerate(direct_children[:5]):
                child_links = child.find_all('a', href=lambda x: x and 'blog.naver.com' in x)
                if child_links:
                    for link in child_links:
                        title = link.get_text(strip=True)
                        print(f"  자식 {i}: {title[:40]}...", file=sys.stderr)
        
        return True
        
    except Exception as e:
        print(f"구조 분석 오류: {str(e)}", file=sys.stderr)
        return False

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("사용법: python naver_order_debug.py <키워드>", file=sys.stderr)
        sys.exit(1)
    
    keyword = sys.argv[1]
    debug_naver_search_structure(keyword)