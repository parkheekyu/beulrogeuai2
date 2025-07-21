import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Copy, Wand2, RefreshCw, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";

interface CopyResult {
  title: string;
  content: string;
  type: string;
  length: number;
}

export default function CopyGenerator() {
  const [topic, setTopic] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [tone, setTone] = useState("");
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [generatedCopies, setGeneratedCopies] = useState<CopyResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // 진행상황 복원
  useEffect(() => {
    const progressData = localStorage.getItem('copyGeneratorProgress');
    if (progressData) {
      try {
        const parsedData = JSON.parse(progressData);
        setTopic(parsedData.topic || '');
        setTargetAudience(parsedData.targetAudience || '');
        setTone(parsedData.tone || '');
        setAdditionalInfo(parsedData.additionalInfo || '');
        setGeneratedCopies(parsedData.generatedCopies || []);
      } catch (error) {
        console.error('Error loading progress data:', error);
      }
    }
  }, []);

  // 진행상황 자동 저장
  useEffect(() => {
    const saveProgress = setTimeout(() => {
      localStorage.setItem('copyGeneratorProgress', JSON.stringify({
        topic,
        targetAudience,
        tone,
        additionalInfo,
        generatedCopies
      }));
    }, 1000);

    return () => clearTimeout(saveProgress);
  }, [topic, targetAudience, tone, additionalInfo, generatedCopies]);

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast({
        title: "입력 오류",
        description: "주제를 입력해주세요.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    
    // TODO: API 호출 로직 구현 예정
    // 기획 완료 후 실제 API 연결
    
    // 임시 결과
    setTimeout(() => {
      setGeneratedCopies([
        {
          title: "인스타그램 피드용",
          content: "새로운 카피가 여기에 생성됩니다...",
          type: "social",
          length: 120
        },
        {
          title: "블로그 제목용",
          content: "블로그용 카피가 여기에 생성됩니다...",
          type: "blog",
          length: 45
        }
      ]);
      setIsLoading(false);
    }, 2000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "복사 완료",
      description: "클립보드에 복사되었습니다."
    });
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* 입력 폼 영역 */}
      <div className="w-96 bg-white border-r border-slate-200 p-6 overflow-y-auto">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">카피 생성기</h1>
            <p className="text-slate-600 text-sm">
              AI가 다양한 형태의 마케팅 카피를 생성해드립니다.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="topic">주제 *</Label>
              <Input
                id="topic"
                placeholder="예: 온라인 영어 학원, 부동산 투자 강의"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="target">타겟 고객</Label>
              <Input
                id="target"
                placeholder="예: 30대 직장인, 부동산 투자 초보자"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="tone">톤앤매너</Label>
              <Input
                id="tone"
                placeholder="예: 친근한, 전문적인, 유머러스한"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="additional">추가 정보</Label>
              <Textarea
                id="additional"
                placeholder="특별히 강조하고 싶은 내용이나 포함해야 할 키워드를 입력하세요."
                value={additionalInfo}
                onChange={(e) => setAdditionalInfo(e.target.value)}
                rows={3}
                className="mt-1"
              />
            </div>

            <Button 
              onClick={handleGenerate}
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  생성 중...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4 mr-2" />
                  카피 생성하기
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* 결과 영역 */}
      <div className="flex-1 bg-slate-50 p-6 overflow-y-auto">
        {generatedCopies.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <Wand2 className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-600 mb-2">
                카피를 생성해보세요
              </h3>
              <p className="text-slate-500 text-sm">
                좌측 폼을 작성하고 생성 버튼을 클릭하세요.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                생성된 카피
              </h2>
              <Badge variant="secondary">
                {generatedCopies.length}개 생성됨
              </Badge>
            </div>

            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">전체</TabsTrigger>
                <TabsTrigger value="social">소셜미디어</TabsTrigger>
                <TabsTrigger value="blog">블로그</TabsTrigger>
                <TabsTrigger value="ad">광고</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="space-y-4">
                {generatedCopies.map((copy, index) => (
                  <Card key={index}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{copy.title}</CardTitle>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{copy.length}자</Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copyToClipboard(copy.content)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-slate-50 p-4 rounded-lg">
                        <p className="text-slate-700 whitespace-pre-wrap">
                          {copy.content}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="social">
                <p className="text-slate-500 text-center py-8">
                  소셜미디어용 카피가 여기에 표시됩니다.
                </p>
              </TabsContent>

              <TabsContent value="blog">
                <p className="text-slate-500 text-center py-8">
                  블로그용 카피가 여기에 표시됩니다.
                </p>
              </TabsContent>

              <TabsContent value="ad">
                <p className="text-slate-500 text-center py-8">
                  광고용 카피가 여기에 표시됩니다.
                </p>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </div>
  );
}