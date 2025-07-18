import { Sparkles, RotateCcw, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface QuickActionsProps {
  onGenerate: () => void;
  onReset: () => void;
  onSave: () => void;
  isGenerating: boolean;
}

export default function QuickActions({ onGenerate, onReset, onSave, isGenerating }: QuickActionsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <div className="w-5 h-5 mr-3 text-primary">⚡</div>
          빠른 작업
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button 
          onClick={onGenerate}
          disabled={isGenerating}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              생성 중...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              칼럼 생성하기
            </>
          )}
        </Button>

        <Button 
          onClick={onReset}
          variant="secondary"
          className="w-full"
          disabled={isGenerating}
        >
          <RotateCcw className="w-4 h-4 mr-2" />
          초기화
        </Button>

        <Button 
          onClick={onSave}
          variant="secondary"
          className="w-full"
          disabled={isGenerating}
        >
          <Save className="w-4 h-4 mr-2" />
          진행상황 저장
        </Button>
      </CardContent>
    </Card>
  );
}
