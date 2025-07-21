import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { AutoFillResponse, ColumnData } from "@/lib/types";

interface AiAutoFillProps {
  onDataFilled: (data: Partial<ColumnData>) => void;
}

export default function AiAutoFill({ onDataFilled }: AiAutoFillProps) {
  const [keyword, setKeyword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleAutoFill = async () => {
    if (!keyword.trim()) {
      toast({
        title: "키워드를 입력해주세요",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword: keyword.trim()
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '서버 오류가 발생했습니다');
      }
      
      const data: AutoFillResponse = await response.json();
      
      onDataFilled({
        mainKeyword: data.mainKeyword,
        relatedKeywords: data.relatedKeywords,
        topic: data.topic,
        title: data.title,
        subtitles: data.subtitles,
        category: data.category,
        targetAudience: data.targetAudience,
        problem: data.problem,
        solution: data.solution,
        actionInduction: data.actionInduction,
        businessProfile: data.businessProfile,
      });

      toast({
        title: "🎉 AI가 모든 필드를 자동으로 채워넣었습니다!",
      });
    } catch (error) {
      console.error("AI auto-fill error:", error);
      toast({
        title: "자동 추천 중 오류가 발생했습니다",
        description: error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-primary to-primary/80 rounded-xl p-6 mb-6 text-white">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold mb-2">🤖 AI 자동 추천</h2>
          <p className="text-primary-foreground/90">키워드만 입력하면 AI가 모든 정보를 자동으로 생성해드립니다</p>
        </div>
        <div className="flex items-center space-x-3">
          <Input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="예: 발표불안증"
            className="w-64 bg-white text-slate-800 border-0"
            onKeyPress={(e) => e.key === 'Enter' && handleAutoFill()}
            disabled={isLoading}
          />
          <Button
            onClick={handleAutoFill}
            disabled={isLoading || !keyword.trim()}
            className="bg-white text-primary hover:bg-white/90 font-semibold"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                생성 중...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                자동 생성
              </>
            )}
          </Button>
        </div>
      </div>
      
      <div className="text-center mt-4 text-primary-foreground/80 text-sm">
        💡 입력 후 Enter키 또는 '자동 생성' 버튼을 클릭하세요
      </div>
    </div>
  );
}
