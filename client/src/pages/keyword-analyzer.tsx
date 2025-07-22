import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search, TrendingUp, FileText, BarChart3, Copy, Target } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";

interface WordFrequency {
  word: string;
  count: number;
}

interface BlogContent {
  url: string;
  title: string;
  content: string;
  length: number;
}

interface MorphemePair {
  keyword1: string;
  keyword2: string;
  cnt1: number;
  cnt2: number;
  co_occurrence: number;
  semantic_score?: number;
  category?: string;
  tf_score?: number;
}

interface AnalysisResult {
  keyword: string;
  blogs_found: number;
  blogs_extracted: number;
  word_frequency: [string, number][];
  search_intent?: string;
  morpheme_pairs?: MorphemePair[];
  total_words: number;
  blog_contents?: BlogContent[];
  error?: string;
}

export default function KeywordAnalyzer() {
  const [keyword, setKeyword] = useState("");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const { toast } = useToast();

  // 진행상황 복원
  useEffect(() => {
    const progressData = localStorage.getItem('keywordAnalyzerProgress');
    if (progressData) {
      try {
        const parsedData = JSON.parse(progressData);
        setKeyword(parsedData.keyword || '');
        setAnalysisResult(parsedData.analysisResult || null);
      } catch (error) {
        console.error('Error loading progress data:', error);
      }
    }
  }, []);

  // 진행상황 자동 저장
  useEffect(() => {
    const saveProgress = setTimeout(() => {
      localStorage.setItem('keywordAnalyzerProgress', JSON.stringify({
        keyword,
        analysisResult
      }));
    }, 1000);

    return () => clearTimeout(saveProgress);
  }, [keyword, analysisResult]);

  const analyzeKeywordMutation = useMutation({
    mutationFn: async (searchKeyword: string) => {
      const response = await fetch("/api/analyze-keyword", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ keyword: searchKeyword }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }

      return await response.json();
    },
    onSuccess: (data: AnalysisResult) => {
      console.log("=== 프론트엔드 수신 데이터 ===");
      console.log("전체 데이터:", data);
      console.log("blog_contents 타입:", typeof data.blog_contents);
      console.log("blog_contents 배열 여부:", Array.isArray(data.blog_contents));
      console.log("blog_contents 길이:", data.blog_contents?.length);
      if (data.blog_contents) {
        data.blog_contents.forEach((blog, i) => {
          console.log(`블로그 ${i+1}:`, blog);
        });
      }
      setAnalysisResult(data);
      
      // 결과를 localStorage에 저장 (칼럼 생성기에서 사용하기 위해)
      if (!data.error && data.word_frequency) {
        localStorage.setItem('keywordAnalysisResult', JSON.stringify(data));
      }
      
      if (data.error) {
        toast({
          title: "분석 중 오류 발생",
          description: data.error,
          variant: "destructive",
        });
      } else {
        toast({
          title: "키워드 분석 완료",
          description: `${data.blogs_extracted}개 블로그에서 ${data.total_words}개 단어를 분석했습니다.`,
        });
      }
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

  const getFrequencyColor = (index: number) => {
    if (index < 5) return "bg-red-500";
    if (index < 10) return "bg-orange-500";
    if (index < 20) return "bg-yellow-500";
    return "bg-gray-500";
  };

  return (
    <div className="flex-1 bg-gray-50 dark:bg-gray-900 overflow-auto">
      <div className="container mx-auto p-6 space-y-8 max-w-6xl">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            키워드 분석기
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            네이버 블로그 상위 노출 글을 분석하여 핵심 키워드를 추출합니다
          </p>
        </div>

        {/* 검색 입력 */}
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              키워드 입력
            </CardTitle>
            <CardDescription>
              분석하고 싶은 키워드를 입력하세요. 네이버 블로그 상위 3개 글을 분석합니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="keyword">검색 키워드</Label>
              <Input
                id="keyword"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="예: 영어학원, 수학 과외, 코딩 교육"
                onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
              />
            </div>
            <Button 
              onClick={handleAnalyze}
              disabled={analyzeKeywordMutation.isPending}
              className="w-full"
            >
              {analyzeKeywordMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  분석 중...
                </>
              ) : (
                <>
                  <TrendingUp className="mr-2 h-4 w-4" />
                  키워드 분석 시작
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 분석 결과 */}
        {analysisResult && (
          <div className="max-w-6xl mx-auto space-y-6">
            {/* 분석 요약 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  분석 결과 요약
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {analysisResult.keyword}
                    </div>
                    <div className="text-sm text-gray-600">검색 키워드</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {analysisResult.blogs_found}
                    </div>
                    <div className="text-sm text-gray-600">발견된 블로그</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {analysisResult.blogs_extracted}
                    </div>
                    <div className="text-sm text-gray-600">분석된 블로그</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {analysisResult.total_words || 0}
                    </div>
                    <div className="text-sm text-gray-600">총 단어 수</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 검색의도 분석 결과 */}
            {analysisResult.search_intent && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    사용자 검색의도
                  </CardTitle>
                  <CardDescription>
                    키워드 분석을 통해 파악한 사용자의 검색 목적과 의도입니다
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      {analysisResult.search_intent}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 형태소 분석 결과 */}
            {analysisResult.morpheme_pairs && analysisResult.morpheme_pairs.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    형태소 키워드 쌍 분석 ({analysisResult.morpheme_pairs.length}개)
                  </CardTitle>
                  <CardDescription>
                    주요 키워드 간의 공출현 빈도와 관련성을 분석한 결과입니다
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analysisResult.morpheme_pairs.map((pair, index) => {
                      const getCategoryColor = (category?: string) => {
                        switch (category) {
                          case 'business': return 'bg-emerald-100 text-emerald-800';
                          case 'education': return 'bg-blue-100 text-blue-800';
                          case 'emotion': return 'bg-red-100 text-red-800';
                          case 'action': return 'bg-green-100 text-green-800';
                          case 'result': return 'bg-yellow-100 text-yellow-800';
                          case 'feature': return 'bg-purple-100 text-purple-800';
                          case 'location': return 'bg-orange-100 text-orange-800';
                          case 'finance': return 'bg-pink-100 text-pink-800';
                          default: return 'bg-gray-100 text-gray-800';
                        }
                      };
                      
                      return (
                        <div
                          key={`${pair.keyword1}-${pair.keyword2}`}
                          className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-lg border hover:shadow-md transition-all"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400 font-bold text-sm">
                              {index + 1}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-gray-900 dark:text-white">
                                {pair.keyword1}
                              </span>
                              <span className="text-gray-500">↔</span>
                              <span className="font-semibold text-gray-900 dark:text-white">
                                {pair.keyword2}
                              </span>
                              {pair.category && (
                                <Badge className={`text-xs ${getCategoryColor(pair.category)}`}>
                                  {pair.category}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              빈도: {pair.cnt2}회
                            </div>
                            {pair.semantic_score && (
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                관련성: {pair.semantic_score}%
                              </div>
                            )}
                            <Badge variant="outline" className="bg-white dark:bg-gray-800 px-3 py-1 font-bold">
                              공출현 {pair.co_occurrence}회
                            </Badge>
                            {pair.tf_score && (
                              <Badge variant="secondary" className="px-2 py-1 text-xs">
                                TF: {pair.tf_score}
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 단어 빈도 분석 */}
            {analysisResult.word_frequency && analysisResult.word_frequency.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    키워드 빈도 분석 ({analysisResult.word_frequency.length}개 단어)
                  </CardTitle>
                  <CardDescription>
                    네이버 블로그 관련성 상위 3개 글에서 추출한 단어들을 빈도수 순으로 정렬했습니다
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-96">
                    <div className="space-y-2">
                      {analysisResult.word_frequency.map((item, index) => (
                        <div
                          key={item.word}
                          className="flex items-center justify-between p-4 bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border hover:shadow-sm transition-all"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 font-bold text-sm">
                              {index + 1}
                            </div>
                            <span className="text-lg font-semibold text-gray-900 dark:text-white">
                              {item.word}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="w-24 bg-gray-200 dark:bg-gray-600 rounded-full h-2.5">
                              <div
                                className={`h-2.5 rounded-full ${getFrequencyColor(index)}`}
                                style={{
                                  width: `${Math.min(100, (item.count / Math.max(...analysisResult.word_frequency.map(item => item.count))) * 100)}%`
                                }}
                              />
                            </div>
                            <Badge variant="outline" className="bg-white dark:bg-gray-800 px-3 py-1 font-bold min-w-16 justify-center">
                              {item.count}회
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}

            {/* 단어 나열 */}
            {analysisResult?.word_frequency && analysisResult.word_frequency.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" />
                      추출된 키워드 목록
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
                          '빠른', '저렴한', '잘하는',
                          '대부업', '저금리', '금리',
                          '햇살론', '신용', '카드', '재무설계',
                          '수수료', '보상', '카드론', '수익', '코인',
                          '캐피탈', '계좌', '이자', '펀드',
                          '치료', '무절개', '최소절개', '무통증',
                          '임플란트', '질환', '질병', '의료', '예방', '내원',
                          '의사', '의료기기', '수술',
                          '완치', '확실', '가장', '최신의', '최고의',
                          '최상의', '최소한', '부작용없이', '안전한',
                          '확률적으로', '0%', '보장', '정확',
                          '치료경험담', '시술후기', '선정의료기관'
                        ];
                        
                        const validWords = analysisResult.word_frequency
                          .map(item => item.word)
                          .filter(word => !forbiddenWords.some(forbidden => word.includes(forbidden)));
                        
                        const wordList = validWords.join(', ');
                        navigator.clipboard.writeText(wordList);
                        toast({
                          title: "복사 완료",
                          description: `${validWords.length}개 키워드가 클립보드에 복사되었습니다.`,
                        });
                      }}
                    >
                      <Copy className="h-4 w-4 mr-1" />
                      복사
                    </Button>
                  </CardTitle>
                  <CardDescription>
                    금지 키워드는 빨간색으로 표시되며 복사에서 제외됩니다
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-md border">
                    <div className="flex flex-wrap gap-1 text-sm leading-relaxed">
                      {analysisResult.word_frequency.map((item, index) => {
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
                          '빠른', '저렴한', '잘하는',
                          '대부업', '저금리', '금리',
                          '햇살론', '신용', '카드', '재무설계',
                          '수수료', '보상', '카드론', '수익', '코인',
                          '캐피탈', '계좌', '이자', '펀드',
                          '치료', '무절개', '최소절개', '무통증',
                          '임플란트', '질환', '질병', '의료', '예방', '내원',
                          '의사', '의료기기', '수술',
                          '완치', '확실', '가장', '최신의', '최고의',
                          '최상의', '최소한', '부작용없이', '안전한',
                          '확률적으로', '0%', '보장', '정확',
                          '치료경험담', '시술후기', '선정의료기관'
                        ];
                        
                        const isForbidden = forbiddenWords.some(forbidden => item.word?.includes(forbidden));
                        const isLast = index === analysisResult.word_frequency.length - 1;
                        
                        return (
                          <span
                            key={item.word}
                            className={isForbidden ? "text-red-500 font-medium" : "text-gray-700 dark:text-gray-300"}
                          >
                            {item.word}{!isLast && ', '}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 형태소 쌍 분석 결과 */}
            {analysisResult?.morpheme_pairs && analysisResult.morpheme_pairs.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    형태소 쌍 분석 (lablog.co.kr 방식)
                  </CardTitle>
                  <CardDescription>
                    키워드 간 연관성과 공기빈도(co-occurrence)를 분석한 결과입니다
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analysisResult.morpheme_pairs.map((pair, index) => (
                      <div
                        key={`${pair.keyword1}-${pair.keyword2}-${index}`}
                        className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border"
                      >
                        <div className="flex items-center gap-6">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-800 text-blue-600 dark:text-blue-300 font-bold text-sm">
                            {index + 1}
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-center">
                              <div className="font-bold text-gray-900 dark:text-white text-lg">
                                {pair.keyword1}
                              </div>
                              <Badge variant="secondary" className="text-xs mt-1">
                                {pair.cnt1}회
                              </Badge>
                            </div>
                            {pair.keyword2 && (
                              <>
                                <div className="text-gray-400">↔</div>
                                <div className="text-center">
                                  <div className="font-semibold text-gray-800 dark:text-gray-200 text-lg">
                                    {pair.keyword2}
                                  </div>
                                  <Badge variant="outline" className="text-xs mt-1">
                                    {pair.cnt2}회
                                  </Badge>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                        {pair.co_occurrence > 0 && (
                          <div className="text-right">
                            <div className="text-sm text-gray-500">공기빈도</div>
                            <Badge variant="default" className="bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-200">
                              {pair.co_occurrence}회
                            </Badge>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 의미적 클러스터 분석 */}
            {analysisResult?.semantic_clusters && Object.keys(analysisResult.semantic_clusters).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    의미적 클러스터 분석
                  </CardTitle>
                  <CardDescription>
                    키워드들을 의미별로 그룹화하여 콘텐츠의 주제적 특성을 분석한 결과입니다
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(analysisResult.semantic_clusters).map(([clusterName, cluster]) => (
                      <div
                        key={clusterName}
                        className="p-4 border rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-bold text-gray-900 dark:text-white">
                            {clusterName.replace('_', ' · ')}
                          </h4>
                          <Badge variant="default" className="bg-purple-100 text-purple-800 dark:bg-purple-800 dark:text-purple-200">
                            {cluster.dominance_percent}%
                          </Badge>
                        </div>
                        <div className="mb-3">
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            총 언급: <strong>{cluster.total_count}회</strong>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {cluster.top_keywords.slice(0, 5).map((keyword, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 분석된 블로그 글 목록 */}
            {analysisResult && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    분석된 블로그 글 ({analysisResult?.blog_contents?.length || 0}개)
                  </CardTitle>
                  <CardDescription>
                    키워드 분석에 사용된 네이버 블로그 관련성 상위 글들입니다
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {analysisResult.blog_contents && analysisResult.blog_contents.length > 0 ? (
                      analysisResult.blog_contents.map((blog, index) => (
                        <div
                          key={blog.url || index}
                          className="p-6 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                블로그 {index + 1}
                              </Badge>
                              <span className="text-sm text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-full">
                                {blog.length?.toLocaleString() || 0}자
                              </span>
                            </div>
                            <a
                              href={blog.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium transition-colors"
                            >
                              원본 보기 →
                            </a>
                          </div>
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-3 text-base leading-tight">
                            {blog.title || "제목 없음"}
                          </h4>
                          <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-md border-l-4 border-blue-500">
                            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                              {blog.content && blog.content.length > 500 
                                ? blog.content.substring(0, 500) + "..." 
                                : blog.content || "내용 없음"}
                            </p>
                            <div className="mt-3 flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  navigator.clipboard.writeText(blog.content || "");
                                  toast({
                                    title: "복사 완료",
                                    description: "블로그 전체 내용이 클립보드에 복사되었습니다.",
                                  });
                                }}
                              >
                                <Copy className="h-4 w-4 mr-1" />
                                전체 내용 복사
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const preview = blog.content && blog.content.length > 500 
                                    ? blog.content.substring(0, 500) + "..." 
                                    : blog.content || "";
                                  navigator.clipboard.writeText(preview);
                                  toast({
                                    title: "복사 완료",
                                    description: "미리보기 내용이 클립보드에 복사되었습니다.",
                                  });
                                }}
                              >
                                <Copy className="h-4 w-4 mr-1" />
                                미리보기 복사
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        분석을 실행하면 블로그 내용이 여기에 표시됩니다.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 오류 메시지 */}
            {analysisResult.error && (
              <Card className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/10">
                <CardHeader>
                  <CardTitle className="text-red-600 dark:text-red-400">
                    분석 중 오류 발생
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-red-600 dark:text-red-400">
                    {analysisResult.error}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}