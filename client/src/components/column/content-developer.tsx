import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Search, BookOpen, AlertCircle, CheckCircle2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { ColumnData } from "@/lib/types";

interface ContentDeveloperProps {
  columnData: ColumnData;
  onResearchComplete: (data: ResearchResult) => void;
}

interface SubtitleResearch {
  title: string;
  core_concepts: string[];
  scientific_evidence: string[];
  practical_methods: string[];
  real_examples: string[];
  common_mistakes: string[];
  expert_tips: string[];
}

interface ResearchResult {
  topic: string;
  expertise_areas: string[];
  subtitle_research: { [key: string]: SubtitleResearch };
  key_insights: string[];
  professional_knowledge: string[];
  target_solutions: string[];
  industry_trends: string[];
  actionable_tips: string[];
}

export default function ContentDeveloper({ columnData, onResearchComplete }: ContentDeveloperProps) {
  const [isResearching, setIsResearching] = useState(false);
  const [researchResult, setResearchResult] = useState<ResearchResult | null>(null);

  const handleResearch = async () => {
    if (!columnData.topic.trim() || columnData.subtitles.every(s => !s.trim())) {
      return;
    }

    setIsResearching(true);
    try {
      const response = await fetch("/api/research-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: columnData.topic,
          subtitles: columnData.subtitles.filter(s => s.trim()),
          targetAudience: columnData.targetAudience,
          problem: columnData.problem,
          category: columnData.category,
          businessProfile: columnData.businessProfile
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json() as ResearchResult;
      setResearchResult(result);
      onResearchComplete(result);
    } catch (error) {
      console.error('Content research failed:', error);
    } finally {
      setIsResearching(false);
    }
  };

  const canResearch = columnData.topic.trim() && columnData.subtitles.some(s => s.trim());

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-blue-600" />
          콘텐츠 디벨로퍼
        </CardTitle>
        <p className="text-sm text-gray-600">
          입력한 주제와 소제목을 바탕으로 전문화된 지식을 조사하여 정확하고 권위있는 칼럼 작성을 지원합니다
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <Button 
            onClick={handleResearch}
            disabled={!canResearch || isResearching}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isResearching ? (
              <>
                <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                전문 지식 조사 중...
              </>
            ) : (
              <>
                <Search className="w-4 h-4 mr-2" />
                전문 지식 조사 시작
              </>
            )}
          </Button>
          
          {!canResearch && (
            <div className="flex items-center gap-2 text-amber-600 text-sm">
              <AlertCircle className="w-4 h-4" />
              주제와 소제목을 먼저 입력해주세요
            </div>
          )}
        </div>

        {researchResult && (
          <div className="mt-6 space-y-6">
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-medium">전문 지식 조사 완료</span>
            </div>

            {/* 전문 분야 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-2">관련 전문 분야</h4>
              <div className="flex flex-wrap gap-2">
                {researchResult.expertise_areas.map((area, index) => (
                  <Badge key={index} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    {area}
                  </Badge>
                ))}
              </div>
            </div>

            {/* 핵심 인사이트 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">핵심 인사이트</h4>
              <div className="space-y-2">
                {researchResult.key_insights.map((insight, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded-lg text-sm">
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                      <span>{insight}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 전문 지식 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">전문 지식 & 데이터</h4>
              <div className="space-y-2">
                {researchResult.professional_knowledge.map((knowledge, index) => (
                  <div key={index} className="p-3 bg-green-50 rounded-lg text-sm border-l-4 border-green-400">
                    {knowledge}
                  </div>
                ))}
              </div>
            </div>

            {/* 타겟 솔루션 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">타겟 맞춤 솔루션</h4>
              <div className="space-y-2">
                {researchResult.target_solutions.map((solution, index) => (
                  <div key={index} className="p-3 bg-purple-50 rounded-lg text-sm border-l-4 border-purple-400">
                    {solution}
                  </div>
                ))}
              </div>
            </div>

            {/* 소제목별 세부 조사 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">소제목별 세부 조사</h4>
              <div className="space-y-4">
                {Object.entries(researchResult.subtitle_research).map(([key, research]) => (
                  <div key={key} className="border border-gray-200 rounded-lg p-4">
                    <h5 className="font-medium text-gray-800 mb-3">📋 {research.title}</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="font-medium text-blue-600">핵심 개념:</span>
                        <ul className="mt-1 space-y-1">
                          {research.core_concepts?.map((concept: string, idx: number) => (
                            <li key={idx} className="text-gray-700">• {concept}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="font-medium text-green-600">실용적 방법:</span>
                        <ul className="mt-1 space-y-1">
                          {research.practical_methods?.map((method: string, idx: number) => (
                            <li key={idx} className="text-gray-700">• {method}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="font-medium text-purple-600">과학적 근거:</span>
                        <ul className="mt-1 space-y-1">
                          {research.scientific_evidence?.map((evidence: string, idx: number) => (
                            <li key={idx} className="text-gray-700">• {evidence}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="font-medium text-orange-600">전문가 팁:</span>
                        <ul className="mt-1 space-y-1">
                          {research.expert_tips?.map((tip: string, idx: number) => (
                            <li key={idx} className="text-gray-700">• {tip}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 업계 트렌드 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">업계 동향 & 트렌드</h4>
              <div className="grid gap-2">
                {researchResult.industry_trends.map((trend, index) => (
                  <div key={index} className="p-3 bg-orange-50 rounded-lg text-sm">
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                      <span>{trend}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 주의사항 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">피해야 할 실수</h4>
              <div className="space-y-2">
                {Object.values(researchResult.subtitle_research).flatMap(research => 
                  research.common_mistakes || []
                ).map((mistake: string, index: number) => (
                  <div key={index} className="p-3 bg-red-50 rounded-lg text-sm border-l-4 border-red-400">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>{mistake}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 실행 가능한 팁 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">실행 가능한 팁</h4>
              <div className="space-y-2">
                {researchResult.actionable_tips.map((tip, index) => (
                  <div key={index} className="p-3 bg-emerald-50 rounded-lg text-sm border-l-4 border-emerald-400">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span>{tip}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}