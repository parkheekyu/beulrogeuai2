import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search, TrendingUp, FileText, BarChart3, Copy, Target, Sparkles, ArrowRight } from "lucide-react";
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

interface EnhancedAnalysis {
  intent_classification: string;
  morpheme_analysis: Record<string, number>;
  cooccurrence_network: Record<string, Record<string, number>>;
  tfidf_keywords: Record<string, number>;
  ngram_analysis: {
    bigrams: Record<string, number>;
    trigrams: Record<string, number>;
  };
  semantic_clusters: Record<string, number>;
  trend_indicators: {
    content_freshness: number;
    engagement_signals: number;
    topic_diversity: number;
    authority_indicators: number;
  };
}

interface MorphemePair {
  keyword1: string;
  keyword2?: string;
  cnt1: number;
  cnt2?: number;
  co_occurrence: number;
}

interface SemanticCluster {
  dominance_percent: number;
  total_count: number;
  top_keywords: string[];
}

interface AnalysisResult {
  keyword: string;
  blogs_found: number;
  blogs_extracted: number;
  word_frequency: WordFrequency[];
  search_intent?: string;
  total_words: number;
  blog_contents?: BlogContent[];
  enhanced_analysis?: EnhancedAnalysis;
  morpheme_pairs?: MorphemePair[];
  semantic_clusters?: Record<string, SemanticCluster>;
  error?: string;
}

export default function KeywordAnalyzer() {
  const [keyword, setKeyword] = useState("");
  const [enhancedMode, setEnhancedMode] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const { toast } = useToast();

  const analyzeKeywordMutation = useMutation({
    mutationFn: async ({ keyword, enhanced }: { keyword: string; enhanced: boolean }) => {
      const response = await fetch("/api/analyze-keyword", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ keyword, enhanced }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || '키워드 분석 중 오류가 발생했습니다');
      }
      
      return response.json();
    },
    onSuccess: (data: AnalysisResult) => {
      console.log('Analysis result:', data);
      setAnalysisResult(data);
    },
    onError: (error: Error) => {
      console.error('Analysis error:', error);
      toast({
        title: "분석 실패",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleAnalyze = () => {
    if (!keyword.trim()) {
      toast({
        title: "키워드를 입력해주세요",
        variant: "destructive"
      });
      return;
    }
    
    console.log(`키워드 분석 시작: ${keyword} (${enhancedMode ? '고도화 모드' : '기본 모드'})`);
    analyzeKeywordMutation.mutate({ keyword: keyword.trim(), enhanced: enhancedMode });
  };

  const getFrequencyColor = (index: number) => {
    if (index < 3) return "bg-red-500";
    if (index < 6) return "bg-orange-500";
    if (index < 10) return "bg-yellow-500";
    if (index < 15) return "bg-green-500";
    if (index < 20) return "bg-blue-500";
    return "bg-purple-500";
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* 헤더 */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            키워드 분석기
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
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
            
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="enhanced"
                checked={enhancedMode}
                onChange={(e) => setEnhancedMode(e.target.checked)}
                className="rounded border border-gray-300"
              />
              <Label htmlFor="enhanced" className="text-sm">
                고도화 분석 (의도 분석, 형태소 분석, co-occurrence 네트워크)
              </Label>
            </div>
            
            <Button 
              onClick={handleAnalyze}
              disabled={analyzeKeywordMutation.isPending}
              className="w-full"
            >
              {analyzeKeywordMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {enhancedMode ? "고도화 분석 중..." : "분석 중..."}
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
          <div className="max-w-6xl mx-auto space-y-6 mt-8">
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
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      사용자 검색의도
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // 검색의도와 키워드를 칼럼 생성기로 전달
                        const keywordData = {
                          mainKeyword: analysisResult.keyword,
                          relatedKeywords: analysisResult.word_frequency.slice(0, 10).map(item => item.word).join(', '),
                          searchIntent: analysisResult.search_intent,
                          topic: `${analysisResult.keyword} 관련 콘텐츠`,
                          title: '',
                          subtitles: ['', '', ''],
                          category: '',
                          targetAudience: `${analysisResult.keyword}에 관심 있는 사용자`,
                          problem: '',
                          solution: '',
                          actionInduction: '',
                          businessProfile: {
                            writerName: '',
                            businessName: '',
                            position: '',
                            experience: '',
                            achievements: '',
                            specialties: '',
                            differentiators: '',
                            credentials: '',
                            contact: '',
                            story: ''
                          }
                        };
                        
                        localStorage.setItem('keywordAnalysisData', JSON.stringify(keywordData));
                        
                        // 칼럼 생성기로 이동
                        window.location.href = '/column-generator';
                        
                        toast({
                          title: "칼럼 생성기로 이동",
                          description: "키워드와 검색의도가 칼럼 생성기에 자동 입력됩니다",
                        });
                      }}
                    >
                      <ArrowRight className="h-4 w-4 mr-1" />
                      칼럼생성기로 이동
                    </Button>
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

            {/* 키워드 추천 */}
            {analysisResult.word_frequency && analysisResult.word_frequency.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5" />
                      추천 키워드 모음 ({analysisResult.word_frequency.length}개)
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
                          '빠른', '저렴한', '잘하는', '대부업', '저금리', '금리',
                          '햇살론', '신용', '카드', '재무설계', '수수료', '보상', 
                          '카드론', '수익', '코인', '캐피탈', '계좌', '이자', '펀드',
                          '치료', '무절개', '최소절개', '무통증', '임플란트', '질환', 
                          '질병', '의료', '예방', '내원', '의사', '의료기기', '수술',
                          '완치', '확실', '가장', '최신의', '최고의', '최상의', 
                          '최소한', '부작용없이', '안전한', '확률적으로', '0%', 
                          '보장', '정확', '치료경험담', '시술후기', '선정의료기관'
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
                          '빠른', '저렴한', '잘하는', '대부업', '저금리', '금리',
                          '햇살론', '신용', '카드', '재무설계', '수수료', '보상', 
                          '카드론', '수익', '코인', '캐피탈', '계좌', '이자', '펀드',
                          '치료', '무절개', '최소절개', '무통증', '임플란트', '질환', 
                          '질병', '의료', '예방', '내원', '의사', '의료기기', '수술',
                          '완치', '확실', '가장', '최신의', '최고의', '최상의', 
                          '최소한', '부작용없이', '안전한', '확률적으로', '0%', 
                          '보장', '정확', '치료경험담', '시술후기', '선정의료기관'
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

            {/* 고도화 분석 결과 */}
            {analysisResult.enhanced_analysis && (
              <>
                {/* 검색 의도 분석 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      검색 의도 분석 (네이버 방법론)
                    </CardTitle>
                    <CardDescription>
                      사용자 쿼리의 의도를 4가지 타입으로 분류
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg">
                      <div className="text-xl font-bold text-blue-700 dark:text-blue-300 capitalize mb-2">
                        {analysisResult.enhanced_analysis.intent_classification}
                      </div>
                      <div className="text-gray-600 dark:text-gray-400">
                        {analysisResult.enhanced_analysis.intent_classification === 'informational' && 
                          '정보 탐색형: 사용자가 특정 주제에 대한 정보나 지식을 찾고 있습니다. 가이드, 방법, 노하우 등의 콘텐츠가 효과적입니다.'
                        }
                        {analysisResult.enhanced_analysis.intent_classification === 'transactional' && 
                          '거래형: 사용자가 상품이나 서비스 구매를 고려하고 있습니다. 가격, 비교, 신청 등 전환 유도 콘텐츠가 중요합니다.'
                        }
                        {analysisResult.enhanced_analysis.intent_classification === 'navigational' && 
                          '내비게이션형: 특정 웹사이트나 페이지를 찾고 있습니다. 브랜드명, 공식 사이트 등이 포함됩니다.'
                        }
                        {analysisResult.enhanced_analysis.intent_classification === 'local' && 
                          '지역형: 특정 지역의 정보나 서비스를 찾고 있습니다. 위치, 근처, 지역명 등이 포함됩니다.'
                        }
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* 의미적 클러스터 분석 */}
                {Object.keys(analysisResult.enhanced_analysis.semantic_clusters).length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5" />
                        의미적 클러스터 분포
                      </CardTitle>
                      <CardDescription>
                        콘텐츠의 주제적 특성을 카테고리별로 분석
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {Object.entries(analysisResult.enhanced_analysis.semantic_clusters)
                          .sort(([,a], [,b]) => b - a)
                          .map(([cluster, score]) => (
                          <div key={cluster} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="font-medium text-lg">
                                {cluster.replace('_', ' • ')}
                              </span>
                              <span className="text-sm font-bold text-purple-600">
                                {Math.round(score * 100)}%
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                              <div 
                                className="h-3 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full"
                                style={{ width: `${score * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* TF-IDF 중요 키워드 */}
                {Object.keys(analysisResult.enhanced_analysis.tfidf_keywords).length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        TF-IDF 중요도 분석
                      </CardTitle>
                      <CardDescription>
                        문서별 키워드 중요도를 통계적으로 계산한 결과
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {Object.entries(analysisResult.enhanced_analysis.tfidf_keywords)
                          .slice(0, 15)
                          .map(([word, score]) => (
                          <div 
                            key={word} 
                            className="flex items-center justify-between bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-orange-900/20 dark:to-yellow-900/20 p-3 rounded-lg border"
                          >
                            <span className="font-medium">{word}</span>
                            <Badge variant="outline" className="bg-white">
                              {score.toFixed(3)}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Co-occurrence 네트워크 */}
                {Object.keys(analysisResult.enhanced_analysis.cooccurrence_network).length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        연관 키워드 네트워크
                      </CardTitle>
                      <CardDescription>
                        함께 자주 사용되는 키워드 조합 분석 (윈도우 크기: 5)
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        {Object.entries(analysisResult.enhanced_analysis.cooccurrence_network)
                          .slice(0, 6)
                          .map(([mainWord, relatedWords]) => (
                          <div key={mainWord} className="border-l-4 border-green-500 pl-6">
                            <div className="font-bold text-lg text-green-700 dark:text-green-300 mb-3">
                              {mainWord}
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                              {Object.entries(relatedWords)
                                .sort(([,a], [,b]) => b - a)
                                .map(([word, count]) => (
                                <Badge 
                                  key={word} 
                                  variant="secondary" 
                                  className="justify-between p-2"
                                >
                                  <span>{word}</span>
                                  <span className="ml-2 font-bold text-green-600">
                                    {count}
                                  </span>
                                </Badge>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* N-gram 분석 */}
                {analysisResult.enhanced_analysis.ngram_analysis && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        N-gram 구문 분석
                      </CardTitle>
                      <CardDescription>
                        연속된 단어 조합의 빈도 분석
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-6">
                        {/* Bigrams */}
                        {Object.keys(analysisResult.enhanced_analysis.ngram_analysis.bigrams).length > 0 && (
                          <div>
                            <h4 className="font-semibold text-blue-600 dark:text-blue-400 mb-3">
                              2-gram (단어 쌍)
                            </h4>
                            <div className="space-y-2">
                              {Object.entries(analysisResult.enhanced_analysis.ngram_analysis.bigrams)
                                .slice(0, 8)
                                .map(([phrase, count]) => (
                                <div key={phrase} className="flex justify-between items-center bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                                  <span className="text-sm">{phrase}</span>
                                  <Badge variant="outline">{count}</Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Trigrams */}
                        {Object.keys(analysisResult.enhanced_analysis.ngram_analysis.trigrams).length > 0 && (
                          <div>
                            <h4 className="font-semibold text-indigo-600 dark:text-indigo-400 mb-3">
                              3-gram (구문)
                            </h4>
                            <div className="space-y-2">
                              {Object.entries(analysisResult.enhanced_analysis.ngram_analysis.trigrams)
                                .slice(0, 8)
                                .map(([phrase, count]) => (
                                <div key={phrase} className="flex justify-between items-center bg-indigo-50 dark:bg-indigo-900/20 p-2 rounded">
                                  <span className="text-sm">{phrase}</span>
                                  <Badge variant="outline">{count}</Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}