import { BarChart3, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { KeywordAnalysis } from "@/lib/types";

interface KeywordAnalysisProps {
  analysis: KeywordAnalysis | null;
  onRefresh: () => void;
}

export default function KeywordAnalysisComponent({ analysis, onRefresh }: KeywordAnalysisProps) {
  const getProgressColor = (count: number, min: number, max: number) => {
    const percentage = ((count - min) / (max - min)) * 100;
    if (percentage >= 80) return "bg-emerald-600";
    if (percentage >= 60) return "bg-yellow-600";
    return "bg-red-600";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <BarChart3 className="mr-3 text-primary" size={20} />
          키워드 분석
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {analysis ? (
          <>
            <div className="p-4 bg-primary/5 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-primary">메인 키워드</span>
                <span className="text-lg font-bold text-primary">{analysis.mainKeyword.count}회</span>
              </div>
              <Progress 
                value={Math.min((analysis.mainKeyword.count / 8) * 100, 100)} 
                className="h-2"
              />
              <p className="text-xs text-primary/80 mt-1">권장: 5-8회</p>
            </div>

            <div className="p-4 bg-emerald-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-emerald-800">연관 키워드</span>
                <span className="text-lg font-bold text-emerald-600">{analysis.totalRelatedCount}회</span>
              </div>
              <Progress 
                value={Math.min((analysis.totalRelatedCount / 15) * 100, 100)} 
                className="h-2"
              />
              <p className="text-xs text-emerald-700 mt-1">권장: 10-15회</p>
            </div>

            <div className="text-center">
              <Button variant="ghost" size="sm" onClick={onRefresh}>
                <RefreshCw className="w-4 h-4 mr-1" />
                분석 새로고침
              </Button>
            </div>
          </>
        ) : (
          <div className="text-center text-slate-500 py-8">
            <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>칼럼을 생성하면 키워드 분석 결과가 표시됩니다</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
