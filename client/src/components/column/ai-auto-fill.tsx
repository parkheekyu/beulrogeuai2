import { useState } from "react";
import { MessageSquare, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { AutoFillResponse, ColumnData } from "@/lib/types";

interface AiAutoFillProps {
  onDataFilled: (data: Partial<ColumnData>) => void;
}

export default function AiAutoFill({ onDataFilled }: AiAutoFillProps) {
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleAutoFill = async () => {
    if (!prompt.trim()) {
      toast({
        title: "프롬프트를 입력해주세요",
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
          keyword: prompt.trim()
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
        title: "AI 자동 생성 완료",
        description: "요청사항을 바탕으로 칼럼 정보를 자동 생성했습니다",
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
    <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 mb-6 text-white">
      <div className="mb-4">
        <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
          <MessageSquare className="w-6 h-6" />
          🤖 AI 프롬프트 입력
        </h2>
        <p className="text-blue-100">
          자세한 요청사항을 입력하면 AI가 맞춤형 칼럼 정보를 자동으로 생성해드립니다
        </p>
      </div>
      
      <div className="space-y-4">
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="예: 발표불안증을 겪는 직장인들을 위한 실용적인 극복 방법에 대한 칼럼을 작성해주세요. 심리학적 근거와 구체적인 실천 방법을 포함해서 2000자 내외로 작성하고, 마지막에는 스피치 학원 상담 신청을 유도하는 내용을 넣어주세요."
          disabled={isLoading}
          rows={4}
          className="bg-white text-slate-800 border-0 resize-none"
        />
        
        <Button
          onClick={handleAutoFill}
          disabled={isLoading || !prompt.trim()}
          className="bg-white text-blue-600 hover:bg-blue-50 font-semibold w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              AI가 분석하고 생성 중...
            </>
          ) : (
            <>
              <MessageSquare className="w-4 h-4 mr-2" />
              AI 자동 생성하기
            </>
          )}
        </Button>
      </div>
      
      <div className="text-center mt-4 text-blue-100 text-sm">
        💡 구체적이고 자세한 요청일수록 더 정확한 결과를 얻을 수 있습니다
      </div>
    </div>
  );
}
