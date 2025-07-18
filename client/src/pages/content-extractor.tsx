import { useState } from "react";
import { Search, Sparkles, Copy, Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";

interface ContentIdea {
  title: string;
  description: string;
  targetAudience: string;
  keywords: string[];
  hook: string;
  outline: string[];
  trend: string;
}

interface ExtractedContent {
  mainTopic: string;
  contentIdeas: ContentIdea[];
  trendAnalysis: string;
  marketInsights: string;
  recommendations: string;
}

export default function ContentExtractorPage() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [extractedContent, setExtractedContent] = useState<ExtractedContent | null>(null);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const extractContent = async () => {
    if (!query.trim()) {
      toast({
        title: "검색 명령을 입력해주세요",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiRequest("POST", "/api/content/extract", {
        query: query.trim()
      });

      if (!response.ok) {
        throw new Error('글감 추출 중 오류가 발생했습니다');
      }

      const data: ExtractedContent = await response.json();
      setExtractedContent(data);
      
      toast({
        title: "글감 추출 완료!",
        description: `${data.contentIdeas.length}개의 글감을 찾았습니다`,
      });
    } catch (error) {
      console.error('Content extraction error:', error);
      toast({
        title: "오류가 발생했습니다",
        description: error instanceof Error ? error.message : "글감 추출 중 문제가 발생했습니다",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "복사됨",
      description: "클립보드에 복사되었습니다",
    });
  };

  const loadToColumnGenerator = (idea: ContentIdea, mainTopic: string) => {
    // Store the selected content idea in localStorage
    const columnData = {
      mainKeyword: idea.keywords[0] || mainTopic,
      relatedKeywords: idea.keywords.slice(1).join(', '),
      topic: mainTopic,
      title: idea.title,
      subtitles: idea.outline.slice(0, 3),
      category: '',
      targetAudience: idea.targetAudience,
      problem: `${idea.targetAudience}가 겪고 있는 문제점과 해결이 필요한 이슈들을 분석해보세요.`,
      solution: idea.hook,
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
        contact: ''
      }
    };
    
    localStorage.setItem('columnData', JSON.stringify(columnData));
    
    toast({
      title: "칼럼 생성기로 이동",
      description: "선택한 글감이 칼럼 생성기에 자동으로 입력됩니다",
    });
    
    // Navigate to column generator
    setLocation('/column-generator');
  };

  const downloadContent = () => {
    if (!extractedContent) return;

    const content = `# ${extractedContent.mainTopic} 글감 추출 결과

## 트렌드 분석
${extractedContent.trendAnalysis}

## 시장 인사이트
${extractedContent.marketInsights}

## 추천 사항
${extractedContent.recommendations}

## 글감 아이디어

${extractedContent.contentIdeas.map((idea, index) => `
### ${index + 1}. ${idea.title}

**설명**: ${idea.description}

**타겟 독자**: ${idea.targetAudience}

**키워드**: ${idea.keywords.join(', ')}

**후킹 포인트**: ${idea.hook}

**개요**:
${idea.outline.map((point, i) => `${i + 1}. ${point}`).join('\n')}

**트렌드**: ${idea.trend}

---
`).join('\n')}

생성 일시: ${new Date().toLocaleString('ko-KR')}
`;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${extractedContent.mainTopic}_글감추출.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">글감 추출기</h1>
          <p className="text-sm text-slate-500">한 줄 명령으로 심도 있는 글감을 추출하세요</p>
        </div>
        <div className="flex items-center space-x-3">
          {extractedContent && (
            <>
              <Button onClick={downloadContent} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                다운로드
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Content Area */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6">
          {/* Search Input */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Search className="mr-3 text-primary" size={20} />
                글감 추출 명령
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label>검색 명령 *</Label>
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="예: 2024년 Z세대 마케팅 트렌드와 효과적인 전략"
                    onKeyPress={(e) => e.key === 'Enter' && extractContent()}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    구체적인 주제나 키워드를 입력하면 관련 글감을 자동으로 추출합니다
                  </p>
                </div>

                <Button 
                  onClick={extractContent} 
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                      글감 추출 중...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      글감 추출하기
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          {extractedContent && (
            <div className="grid grid-cols-1 gap-6">
              {/* Analysis Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">트렌드 분석</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {extractedContent.trendAnalysis}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">시장 인사이트</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {extractedContent.marketInsights}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">추천 사항</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {extractedContent.recommendations}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Content Ideas */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>추출된 글감 ({extractedContent.contentIdeas.length}개)</span>
                    <Button 
                      onClick={() => copyToClipboard(JSON.stringify(extractedContent.contentIdeas, null, 2))}
                      variant="outline"
                      size="sm"
                    >
                      <Copy className="w-3 h-3 mr-2" />
                      전체 복사
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {extractedContent.contentIdeas.map((idea, index) => (
                      <Card key={index} className="border-slate-200">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center justify-between">
                            <span>{idea.title}</span>
                            <div className="flex gap-1">
                              <Button 
                                onClick={() => copyToClipboard(`${idea.title}\n\n${idea.description}\n\n타겟: ${idea.targetAudience}\n키워드: ${idea.keywords.join(', ')}\n\n후킹: ${idea.hook}\n\n개요:\n${idea.outline.map((point, i) => `${i + 1}. ${point}`).join('\n')}`)}
                                variant="ghost"
                                size="sm"
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                              <Button 
                                onClick={() => loadToColumnGenerator(idea, extractedContent.mainTopic)}
                                variant="ghost"
                                size="sm"
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <Eye className="w-3 h-3" />
                              </Button>
                            </div>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div>
                            <p className="text-sm text-slate-600 leading-relaxed">
                              {idea.description}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 gap-2">
                            <div>
                              <span className="text-xs font-medium text-slate-500">타겟 독자:</span>
                              <p className="text-sm">{idea.targetAudience}</p>
                            </div>
                            
                            <div>
                              <span className="text-xs font-medium text-slate-500">키워드:</span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {idea.keywords.map((keyword, i) => (
                                  <span key={i} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                    {keyword}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div>
                              <span className="text-xs font-medium text-slate-500">후킹 포인트:</span>
                              <p className="text-sm text-primary font-medium">{idea.hook}</p>
                            </div>

                            <div>
                              <span className="text-xs font-medium text-slate-500">개요:</span>
                              <ul className="text-sm mt-1 space-y-1">
                                {idea.outline.map((point, i) => (
                                  <li key={i} className="text-slate-600">• {point}</li>
                                ))}
                              </ul>
                            </div>

                            <div>
                              <span className="text-xs font-medium text-slate-500">트렌드:</span>
                              <p className="text-sm text-green-700">{idea.trend}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Empty State */}
          {!extractedContent && !isLoading && (
            <Card className="text-center py-12">
              <CardContent>
                <Search className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-600 mb-2">글감을 추출해보세요</h3>
                <p className="text-slate-500 mb-4">
                  관심 있는 주제나 키워드를 입력하면 AI가 심도 있는 글감을 추출해드립니다
                </p>
                <p className="text-sm text-slate-400">
                  예: "2024년 AI 트렌드", "소상공인 마케팅 전략", "Z세대 소비 패턴"
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}