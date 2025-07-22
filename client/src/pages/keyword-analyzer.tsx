import { useState } from "react";
import { Search, Target, BarChart3, FileText, Copy, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { KeywordAnalysisResult } from "@/lib/types";

export default function KeywordAnalyzer() {
  const [keyword, setKeyword] = useState("");
  const [analysisResult, setAnalysisResult] = useState<KeywordAnalysisResult | null>(null);
  const { toast } = useToast();

  const analyzeKeywordMutation = useMutation({
    mutationFn: async (keyword: string) => {
      const response = await fetch("/api/analyze-keyword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: (data: KeywordAnalysisResult) => {
      setAnalysisResult(data);
      
      // 결과를 localStorage에 저장 (칼럼 생성기에서 사용하기 위해)  
      const wordFrequency = data.morpheme_pairs?.map(pair => ({
        word: pair.keyword2,
        count: pair.cnt2
      })) || [];
      
      // 기존 word_frequency가 있으면 그것도 추가
      if (data.word_frequency) {
        const existingWords = new Set(wordFrequency.map(w => w.word));
        Object.entries(data.word_frequency).forEach(([word, count]) => {
          if (!existingWords.has(word)) {
            wordFrequency.push({ word, count: count as number });
          }
        });
      }
      
      const saveData = {
        ...data,
        word_frequency: wordFrequency
      };
      localStorage.setItem('keywordAnalysisResult', JSON.stringify(saveData));
      
      toast({
        title: "키워드 분석 완료",
        description: `${data.blogs_extracted}개 블로그에서 ${data.total_words}개 단어를 분석했습니다.`,
      });
    },
    onError: (error) => {
      toast({
        title: "분석 실패",
        description: error instanceof Error ? error.message : "키워드 분석에 실패했습니다",
        variant: "destructive",
      });
    },
  });

  const handleAnalyze = () => {
    if (!keyword.trim()) {
      toast({
        title: "키워드를 입력해주세요",
        description: "분석할 키워드를 입력하세요.",
        variant: "destructive",
      });
      return;
    }
    analyzeKeywordMutation.mutate(keyword.trim());
  };

  return (
    <div className="flex-1 bg-white dark:bg-gray-900 overflow-auto">
      <div className="container mx-auto p-4 space-y-6 max-w-4xl">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            키워드 분석기
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            네이버 상위 블로그를 분석하여 키워드 트렌드를 파악합니다
          </p>
        </div>

        {/* 검색 입력 - 컴팩트하게 */}
        <Card className="max-w-xl mx-auto shadow-sm">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <div className="flex-1">
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="분석할 키워드를 입력하세요"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAnalyze();
                    }
                  }}
                  className="h-10"
                />
              </div>
              <Button 
                onClick={handleAnalyze} 
                disabled={analyzeKeywordMutation.isPending}
                className="h-10 px-6"
              >
                {analyzeKeywordMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    분석중
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4 mr-2" />
                    분석
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 분석 결과 - 간결하고 깔끔한 디자인 */}
        {analysisResult && (
          <div className="space-y-4">
            {/* 간결한 분석 요약 */}
            <div className="grid grid-cols-3 gap-4">
              <Card className="p-4 text-center">
                <div className="text-lg font-bold text-blue-600">
                  {analysisResult.keyword}
                </div>
                <div className="text-xs text-gray-500">검색 키워드</div>
              </Card>
              <Card className="p-4 text-center">
                <div className="text-lg font-bold text-green-600">
                  {analysisResult.blogs_found}
                </div>
                <div className="text-xs text-gray-500">분석 블로그</div>
              </Card>
              <Card className="p-4 text-center">
                <div className="text-lg font-bold text-orange-600">
                  {analysisResult.total_words || 0}
                </div>
                <div className="text-xs text-gray-500">분석 단어수</div>
              </Card>
            </div>

            {/* 검색의도 - 간결하게 */}
            {analysisResult.search_intent && (
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-blue-600" />
                  <span className="font-medium text-sm">검색의도</span>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-sm">
                  {analysisResult.search_intent}
                </div>
              </Card>
            )}

            {/* lablog 방식 고급 형태소 분석 */}
            {analysisResult.advanced_morpheme_analysis && analysisResult.advanced_morpheme_analysis.morpheme_pairs && analysisResult.advanced_morpheme_analysis.morpheme_pairs.length > 0 && (
              <Card className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-blue-600" />
                    <span className="font-medium text-sm">lablog 방식 형태소 분석 ({analysisResult.advanced_morpheme_analysis.morpheme_pairs.length}개)</span>
                    <span className="text-xs text-gray-500">• 고급 의미분석</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const morphemeText = analysisResult.advanced_morpheme_analysis!.morpheme_pairs
                        .slice(0, 20)
                        .map(pair => `${pair.keyword1}→${pair.keyword2}(${pair.co_occurrence})`)
                        .join('\n');
                      
                      navigator.clipboard.writeText(morphemeText);
                      toast({
                        title: "형태소 분석 결과 복사됨",
                        description: "고급 형태소 분석 결과가 클립보드에 복사되었습니다.",
                      });
                    }}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    분석결과 복사
                  </Button>
                </div>
                
                {/* 카테고리별 통계 */}
                {analysisResult.advanced_morpheme_analysis.category_analysis && Object.keys(analysisResult.advanced_morpheme_analysis.category_analysis).length > 0 && (
                  <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">카테고리별 분석</div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {Object.entries(analysisResult.advanced_morpheme_analysis.category_analysis).map(([category, stats]: [string, any]) => {
                        const getCategoryIcon = (cat: string) => {
                          switch (cat) {
                            case 'education': return '🎓';
                            case 'emotion': return '💭';
                            case 'action': return '⚡';
                            case 'result': return '🎯';
                            case 'feature': return '✨';
                            case 'business': return '💼';
                            case 'location': return '📍';
                            case 'finance': return '💰';
                            default: return '📄';
                          }
                        };
                        
                        return (
                          <div key={category} className="text-center p-2 bg-white dark:bg-gray-800 rounded border">
                            <div className="text-lg">{getCategoryIcon(category)}</div>
                            <div className="text-xs font-medium text-gray-600 dark:text-gray-400">{category}</div>
                            <div className="text-sm font-bold text-blue-600">{stats.percentage}%</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                {/* lablog 방식 형태소 쌍 목록 */}
                <div className="space-y-2">
                  {analysisResult.advanced_morpheme_analysis.morpheme_pairs.slice(0, 12).map((pair: any, index) => {
                    const getCategoryColor = (category?: string) => {
                      switch (category) {
                        case 'business': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300';
                        case 'education': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
                        case 'emotion': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
                        case 'action': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300';
                        case 'result': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300';
                        case 'feature': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300';
                        case 'location': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300';
                        case 'finance': return 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300';
                        default: return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
                      }
                    };

                    return (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="font-medium text-sm">
                            <span className="text-blue-600">{pair.keyword1}</span>
                            <span className="mx-2 text-gray-400">↔</span>
                            <span className="text-purple-600">{pair.keyword2}</span>
                          </div>
                          <div className="flex gap-1">
                            <span className={`px-2 py-0.5 text-xs rounded ${getCategoryColor(pair.category1)}`}>
                              {pair.category1}
                            </span>
                            <span className={`px-2 py-0.5 text-xs rounded ${getCategoryColor(pair.category2)}`}>
                              {pair.category2}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 space-x-2">
                          <span>공출현: {pair.co_occurrence}</span>
                          <span>의미점수: {pair.semantic_score}</span>
                          <span>유사도: {(pair.jaccard_similarity * 100).toFixed(1)}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {analysisResult.advanced_morpheme_analysis.morpheme_pairs.length > 12 && (
                  <div className="text-center mt-3 text-xs text-gray-500">
                    상위 12개만 표시 (전체 {analysisResult.advanced_morpheme_analysis.morpheme_pairs.length}개)
                  </div>
                )}
              </Card>
            )}

            {/* 추천 키워드 (기존 형태소 분석) - 칼럼 생성기에서 사용 */}
            {analysisResult.morpheme_pairs && analysisResult.morpheme_pairs.length > 0 && (
              <Card className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-green-600" />
                    <span className="font-medium text-sm">추천 키워드 ({analysisResult.morpheme_pairs.length}개)</span>
                    <span className="text-xs text-gray-500">• 칼럼 생성기에서 활용</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const recommendedKeywords = analysisResult.morpheme_pairs!
                        .slice(0, 15)
                        .map(pair => pair.keyword2)
                        .filter(Boolean)
                        .join(', ');
                      
                      navigator.clipboard.writeText(recommendedKeywords);
                      toast({
                        title: "추천 키워드 복사 완료",
                        description: "칼럼 생성기의 연관키워드 필드에 붙여넣기 하세요!",
                      });
                    }}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    키워드 복사
                  </Button>
                </div>
                
                {/* 추천 키워드 목록 */}
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg mb-4">
                  <div className="text-xs text-blue-600 dark:text-blue-300 mb-2 font-medium">
                    📝 칼럼 생성용 추천 키워드 (상위 15개)
                  </div>
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    {analysisResult.morpheme_pairs.slice(0, 15).map(pair => pair.keyword2).filter(Boolean).join(', ')}
                  </div>
                </div>
                
                {/* 상세 형태소 분석 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {analysisResult.morpheme_pairs.slice(0, 10).map((pair, index) => {
                    const getCategoryColor = (category?: string) => {
                      switch (category) {
                        case 'business': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300';
                        case 'education': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
                        case 'emotion': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
                        case 'action': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300';
                        case 'result': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300';
                        case 'feature': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300';
                        case 'location': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300';
                        case 'finance': return 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300';
                        default: return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
                      }
                    };

                    return (
                      <div 
                        key={index} 
                        className="p-3 bg-gray-50 dark:bg-gray-800 rounded border"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">
                            {pair.keyword1} → {pair.keyword2}
                          </span>
                          <span className={`px-2 py-0.5 text-xs rounded ${getCategoryColor(pair.category)}`}>
                            {pair.category || 'general'}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 space-x-2">
                          <span>빈도: {pair.cnt2}</span>
                          <span>연관성: {pair.co_occurrence}</span>
                          <span>TF: {pair.tf_score?.toFixed(3)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {analysisResult.morpheme_pairs.length > 10 && (
                  <div className="text-center mt-3">
                    <span className="text-xs text-gray-500">
                      상위 10개만 표시 (전체 {analysisResult.morpheme_pairs.length}개)
                    </span>
                  </div>
                )}
              </Card>
            )}

            {/* 단어 빈도 - 간결하게 */}
            {analysisResult.word_frequency && Object.keys(analysisResult.word_frequency).length > 0 && (
              <Card className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-purple-600" />
                    <span className="font-medium text-sm">단어 빈도 ({Object.keys(analysisResult.word_frequency).length}개)</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const forbiddenWords = [
                        '마약', '총기', '도검', '폭약', '음란물', '점집',
                        '해킹', '개인정보', '이미테이션', '도박',
                        '다이어트', '의약품', '담배술', '건강기능식품',
                        '문신', '성인용품', '성인사이트', '성형', '시술',
                        '고위험군', '법률', '금융', '보험', '대출', '병원',
                        '최고', '최초', '최대', '제일', '최상', '강추',
                        '1등', '위', '장담', '100%', '할인', '무료', '공짜',
                        '대박', '최저가', '배송', '총알', '특급배송',
                        '직구', '공구', '구매대행', '이벤트', '대행',
                        '보장', '상담', '바로가기', '연락처', '이메일',
                        '전화', '추천', '추천인', '다운로드', '가입',
                        '빠른', '저렴한', '잘하는'
                      ];
                      
                      const validWords = Object.keys(analysisResult.word_frequency!)
                        .filter(word => !forbiddenWords.some(forbidden => word.includes(forbidden)));
                      
                      const wordList = validWords.join(', ');
                      navigator.clipboard.writeText(wordList);
                      toast({
                        title: "복사 완료",
                        description: `${validWords.length}개 키워드가 클립보드에 복사되었습니다.`,
                      });
                    }}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    복사
                  </Button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {Object.entries(analysisResult.word_frequency)
                    .sort(([,a], [,b]) => (b as number) - (a as number))
                    .slice(0, 20)
                    .map(([word, count], index) => (
                      <div 
                        key={word} 
                        className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-center"
                      >
                        <div className="font-medium text-sm text-gray-900 dark:text-white">
                          {word}
                        </div>
                        <div className="text-xs text-gray-500">
                          {count}회
                        </div>
                      </div>
                    ))}
                </div>
                {Object.keys(analysisResult.word_frequency).length > 20 && (
                  <div className="text-center mt-3">
                    <span className="text-xs text-gray-500">
                      상위 20개만 표시 (전체 {Object.keys(analysisResult.word_frequency).length}개)
                    </span>
                  </div>
                )}
              </Card>
            )}

            {/* 블로그 내용 - 새로 추가 */}
            {analysisResult.blog_contents && analysisResult.blog_contents.length > 0 && (
              <Card className="p-4">
                <CardHeader className="p-0 pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-blue-600" />
                    <span className="font-medium text-sm">
                      스크래핑한 블로그 ({analysisResult.blog_contents.length}개)
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <ScrollArea className="h-96">
                    <div className="space-y-4">
                      {analysisResult.blog_contents.map((blog, index) => (
                        <div key={index} className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-800">
                          <div className="flex items-start gap-3">
                            <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-800 flex items-center justify-center text-xs font-bold text-blue-600 dark:text-blue-300 shrink-0">
                              {blog.rank || index + 1}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-sm text-gray-900 dark:text-white mb-2">
                                {blog.title}
                              </h4>
                              <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-4">
                                {blog.content?.substring(0, 200)}...
                              </div>
                              <div className="mt-2 text-xs text-gray-500">
                                길이: {blog.content?.length || 0}자
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}