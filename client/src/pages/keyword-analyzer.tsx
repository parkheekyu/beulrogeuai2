import { useState } from "react";
import { Search, Target, BarChart3, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";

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
  total_words: number;
  search_intent?: string;
  morpheme_pairs?: MorphemePair[];
  word_frequency?: Record<string, number>;
  error?: string;
}

export default function KeywordAnalyzer() {
  const [keyword, setKeyword] = useState("");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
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
    onSuccess: (data: AnalysisResult) => {
      setAnalysisResult(data);
      
      // 결과를 localStorage에 저장 (칼럼 생성기에서 사용하기 위해)
      if (!data.error) {
        // morpheme_pairs에서 word_frequency 형식으로 변환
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

            {/* 형태소 분석 - 컴팩트하게 */}
            {analysisResult.morpheme_pairs && analysisResult.morpheme_pairs.length > 0 && (
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <BarChart3 className="h-4 w-4 text-green-600" />
                  <span className="font-medium text-sm">키워드 연관성 ({analysisResult.morpheme_pairs.length}개)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {analysisResult.morpheme_pairs.slice(0, 10).map((pair, index) => {
                    const getCategoryColor = (category?: string) => {
                      switch (category) {
                        case 'business': return 'bg-emerald-100 text-emerald-700';
                        case 'education': return 'bg-blue-100 text-blue-700';
                        case 'emotion': return 'bg-red-100 text-red-700';
                        case 'action': return 'bg-green-100 text-green-700';
                        case 'result': return 'bg-yellow-100 text-yellow-700';
                        case 'feature': return 'bg-purple-100 text-purple-700';
                        case 'location': return 'bg-orange-100 text-orange-700';
                        case 'finance': return 'bg-pink-100 text-pink-700';
                        default: return 'bg-gray-100 text-gray-700';
                      }
                    };

                    return (
                      <div 
                        key={index} 
                        className="p-3 bg-gray-50 dark:bg-gray-800 rounded border"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">
                            {pair.keyword2}
                          </span>
                          <span className={`px-2 py-0.5 text-xs rounded ${getCategoryColor(pair.category)}`}>
                            {pair.category || 'general'}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 space-x-2">
                          <span>빈도: {pair.cnt2}</span>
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
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="h-4 w-4 text-purple-600" />
                  <span className="font-medium text-sm">단어 빈도 ({Object.keys(analysisResult.word_frequency).length}개)</span>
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
          </div>
        )}
      </div>
    </div>
  );
}