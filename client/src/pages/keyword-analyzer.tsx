import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search, TrendingUp, FileText, BarChart3, Copy, Target, Brain, Network, Tags } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

interface MorphemeAnalysis {
  total_morphemes: number;
  unique_words: number;
  word_frequency: Record<string, number>;
}

interface NgramAnalysis {
  bigrams: [string, number][];
  trigrams: [string, number][];
}

interface CooccurrenceAnalysis {
  total_pairs: number;
  top_pairs: { words: string[]; frequency: number }[];
}

interface SemanticClusters {
  [key: string]: { word: string; frequency: number }[];
}

interface AdvancedAnalysis {
  keyword: string;
  morpheme_analysis: MorphemeAnalysis;
  ngram_analysis: NgramAnalysis;
  cooccurrence_analysis: CooccurrenceAnalysis;
  intent_classification: string[];
  tfidf_weights: Record<string, number>;
  key_phrases: { phrase: string; frequency: number; score: number }[];
  semantic_clusters: SemanticClusters;
  analysis_summary: {
    dominant_intent: string;
    content_richness: number;
    cluster_distribution: Record<string, number>;
  };
}

interface DetailedAnalysis {
  compound_words: { word: string; frequency: number }[];
  keyword_variants: { variant: string; frequency: number }[];
  total_unique_words: number;
  total_word_count: number;
  search_intent: string;
  content_themes: { theme: string; score: number; related_words: string[] }[];
  keyword_density: number;
}

interface AnalysisResult {
  keyword: string;
  blogs_found: number;
  blogs_extracted: number;
  word_frequency: { word: string; count: number }[] | Record<string, number>;
  search_intent?: string;
  total_words: number;
  blog_contents?: BlogContent[];
  advanced_analysis?: AdvancedAnalysis;
  detailed_analysis?: DetailedAnalysis;
  error?: string;
}

export default function KeywordAnalyzer() {
  const [keyword, setKeyword] = useState("");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [analysisMode, setAnalysisMode] = useState<'basic' | 'advanced'>('basic');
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
    mutationFn: async ({ searchKeyword, mode }: { searchKeyword: string; mode: 'basic' | 'advanced' }) => {
      const endpoint = mode === 'advanced' ? '/api/analyze-keyword-advanced' : '/api/analyze-keyword';
      const response = await fetch(endpoint, {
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
      console.log("=== 분석 결과 ===", data);
      
      // word_frequency를 객체에서 배열로 변환
      if (data.word_frequency && !Array.isArray(data.word_frequency)) {
        const wordFreqArray = Object.entries(data.word_frequency).map(([word, count]) => ({
          word,
          count
        })).sort((a, b) => b.count - a.count);
        data.word_frequency = wordFreqArray;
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
        const message = data.advanced_analysis 
          ? `고급 분석 완료: ${data.blogs_extracted}개 블로그에서 ${data.total_words}개 단어 분석`
          : `기본 분석 완료: ${data.blogs_extracted}개 블로그에서 ${data.total_words}개 단어 분석`;
        
        toast({
          title: "키워드 분석 완료",
          description: message,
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
    analyzeKeywordMutation.mutate({ searchKeyword: keyword.trim(), mode: analysisMode });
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
            네이버 방식의 고도화된 키워드 분석으로 형태소, n-gram, 공출현 분석까지 제공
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
            
            <div className="space-y-2">
              <Label>분석 모드</Label>
              <div className="flex gap-2">
                <Button
                  variant={analysisMode === 'basic' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setAnalysisMode('basic')}
                >
                  기본 분석
                </Button>
                <Button
                  variant={analysisMode === 'advanced' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setAnalysisMode('advanced')}
                >
                  <Brain className="mr-1 h-4 w-4" />
                  고급 분석
                </Button>
              </div>
              <p className="text-xs text-gray-500">
                {analysisMode === 'basic' 
                  ? '빠른 키워드 빈도 분석' 
                  : '형태소 분석, n-gram, 공출현, 의도 분류까지 포함한 전문 분석'}
              </p>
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

            {/* 분석 결과 탭 */}
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="basic">기본 분석</TabsTrigger>
                <TabsTrigger value="advanced" disabled={!analysisResult.advanced_analysis}>
                  <Brain className="mr-1 h-4 w-4" />
                  고급 분석
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="basic" className="space-y-6 mt-6">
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

                {/* 단어 빈도 분석 */}
                {analysisResult.word_frequency && Array.isArray(analysisResult.word_frequency) && analysisResult.word_frequency.length > 0 && (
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

                {/* 디테일한 분석 결과 추가 */}
                {analysisResult.detailed_analysis && (
                  <>
                    {/* 키워드 밀도 및 검색 의도 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Target className="h-5 w-5" />
                          키워드 상세 분석
                        </CardTitle>
                        <CardDescription>
                          키워드 밀도, 검색 의도, 복합어 분석 결과입니다
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <div className="text-2xl font-bold text-blue-600">
                              {analysisResult.detailed_analysis.keyword_density}%
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">키워드 밀도</div>
                          </div>
                          <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                            <div className="text-2xl font-bold text-green-600">
                              {analysisResult.detailed_analysis.total_unique_words}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">고유 단어 수</div>
                          </div>
                          <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                            <div className="text-2xl font-bold text-purple-600">
                              {analysisResult.detailed_analysis.total_word_count}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">전체 단어 수</div>
                          </div>
                        </div>
                        
                        {/* 검색 의도 */}
                        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-2">검색 의도 분석</h4>
                          <p className="text-gray-700 dark:text-gray-300">
                            {analysisResult.detailed_analysis.search_intent}
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    {/* 복합어 분석 */}
                    {analysisResult.detailed_analysis.compound_words && analysisResult.detailed_analysis.compound_words.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Network className="h-5 w-5" />
                            복합어 분석
                          </CardTitle>
                          <CardDescription>
                            키워드가 포함된 복합어들을 빈도순으로 분석했습니다
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {analysisResult.detailed_analysis.compound_words.map((compound, index) => (
                              <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border">
                                <span className="font-medium text-gray-900 dark:text-white">
                                  {compound.word}
                                </span>
                                <Badge variant="outline" className="bg-white dark:bg-gray-800">
                                  {compound.frequency}회
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* 키워드 변형 분석 */}
                    {analysisResult.detailed_analysis.keyword_variants && analysisResult.detailed_analysis.keyword_variants.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Tags className="h-5 w-5" />
                            키워드 변형 분석
                          </CardTitle>
                          <CardDescription>
                            키워드의 다양한 변형들을 찾아 분석했습니다
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {analysisResult.detailed_analysis.keyword_variants.map((variant, index) => (
                              <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border">
                                <span className="font-medium text-gray-900 dark:text-white">
                                  {variant.variant}
                                </span>
                                <Badge variant="outline" className="bg-white dark:bg-gray-800">
                                  {variant.frequency}회
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* 콘텐츠 테마 분석 */}
                    {analysisResult.detailed_analysis.content_themes && analysisResult.detailed_analysis.content_themes.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Brain className="h-5 w-5" />
                            콘텐츠 테마 분석
                          </CardTitle>
                          <CardDescription>
                            블로그 콘텐츠에서 발견된 주요 테마들을 분석했습니다
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {analysisResult.detailed_analysis.content_themes.map((theme, index) => (
                              <div key={index} className="border rounded-lg p-4">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="font-semibold text-gray-900 dark:text-white">
                                    {theme.theme}
                                  </h4>
                                  <Badge variant="secondary">
                                    점수: {theme.score}
                                  </Badge>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {theme.related_words.map((word, wordIndex) => (
                                    <Badge key={wordIndex} variant="outline" className="text-xs">
                                      {word}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </>
                )}
              </TabsContent>

              <TabsContent value="advanced" className="space-y-6 mt-6">
                {analysisResult.advanced_analysis && (
                  <>
                    {/* 의도 분류 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Brain className="h-5 w-5" />
                          검색 의도 분류
                        </CardTitle>
                        <CardDescription>
                          AI 기반 검색 의도 분류 결과입니다
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {analysisResult.advanced_analysis.intent_classification.map((intent, index) => (
                            <Badge key={index} variant="secondary" className="text-sm">
                              {intent}
                            </Badge>
                          ))}
                        </div>
                        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            <strong>주요 의도:</strong> {analysisResult.advanced_analysis.analysis_summary.dominant_intent}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                            <strong>콘텐츠 풍부도:</strong> {(analysisResult.advanced_analysis.analysis_summary.content_richness * 100).toFixed(1)}%
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    {/* N-gram 분석 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Network className="h-5 w-5" />
                          N-gram 분석
                        </CardTitle>
                        <CardDescription>
                          연속된 단어 조합 패턴 분석
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Tabs defaultValue="bigrams" className="w-full">
                          <TabsList>
                            <TabsTrigger value="bigrams">2-gram</TabsTrigger>
                            <TabsTrigger value="trigrams">3-gram</TabsTrigger>
                          </TabsList>
                          <TabsContent value="bigrams" className="mt-4">
                            <div className="space-y-2">
                              {analysisResult.advanced_analysis.ngram_analysis.bigrams.slice(0, 10).map(([phrase, count], index) => (
                                <div key={phrase} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                                  <span className="font-medium">{phrase}</span>
                                  <Badge variant="outline">{count}회</Badge>
                                </div>
                              ))}
                            </div>
                          </TabsContent>
                          <TabsContent value="trigrams" className="mt-4">
                            <div className="space-y-2">
                              {analysisResult.advanced_analysis.ngram_analysis.trigrams.slice(0, 10).map(([phrase, count], index) => (
                                <div key={phrase} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                                  <span className="font-medium">{phrase}</span>
                                  <Badge variant="outline">{count}회</Badge>
                                </div>
                              ))}
                            </div>
                          </TabsContent>
                        </Tabs>
                      </CardContent>
                    </Card>

                    {/* 공출현 분석 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Network className="h-5 w-5" />
                          단어 공출현 분석
                        </CardTitle>
                        <CardDescription>
                          함께 자주 나타나는 단어 쌍 분석
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {analysisResult.advanced_analysis.cooccurrence_analysis.top_pairs.map((pair, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-full bg-purple-100 dark:bg-purple-800 text-purple-600 dark:text-purple-300 text-xs font-bold flex items-center justify-center">
                                  {index + 1}
                                </div>
                                <span className="font-medium">{pair.words.join(' ↔ ')}</span>
                              </div>
                              <Badge variant="secondary">{pair.frequency}회</Badge>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* 의미적 클러스터링 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Tags className="h-5 w-5" />
                          의미적 클러스터링
                        </CardTitle>
                        <CardDescription>
                          의미별로 분류된 키워드 그룹
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {Object.entries(analysisResult.advanced_analysis.semantic_clusters).map(([clusterName, words]) => (
                            <div key={clusterName} className="border rounded-lg p-4">
                              <h4 className="font-semibold mb-2 text-sm text-gray-700 dark:text-gray-300">
                                {clusterName} ({words.length}개)
                              </h4>
                              <div className="flex flex-wrap gap-1">
                                {words.slice(0, 10).map((wordObj, index) => (
                                  <Badge key={index} variant="outline" className="text-xs">
                                    {wordObj.word} ({wordObj.frequency})
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* 핵심 구문 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          핵심 구문 추출
                        </CardTitle>
                        <CardDescription>
                          중요도 기반 핵심 구문
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {analysisResult.advanced_analysis.key_phrases.map((phrase, index) => (
                            <div key={index} className="flex justify-between items-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                              <span className="font-medium">{phrase.phrase}</span>
                              <div className="flex gap-2">
                                <Badge variant="outline">{phrase.frequency}회</Badge>
                                <Badge variant="secondary">점수: {phrase.score}</Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </div>
  );
}