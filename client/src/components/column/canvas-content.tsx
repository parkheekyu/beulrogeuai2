import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Copy, FileText, Loader2, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface CanvasContentProps {
  content: string;
  wordCount: number;
  isGenerating: boolean;
}

export default function CanvasContent({ content, wordCount, isGenerating }: CanvasContentProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast({
        title: "복사 완료",
        description: "칼럼 내용이 클립보드에 복사되었습니다.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: "복사 실패",
        description: "클립보드 복사에 실패했습니다.",
        variant: "destructive",
      });
    }
  };

  if (isGenerating) {
    return (
      <div className="h-full flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-600" />
            <h3 className="text-lg font-medium mb-2">AI가 칼럼을 생성하고 있습니다</h3>
            <p className="text-sm text-slate-500">
              잠시만 기다려주세요. 고품질 콘텐츠를 생성하는 중입니다...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="h-full flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <FileText className="w-12 h-12 mx-auto mb-4 text-slate-400" />
            <h3 className="text-lg font-medium mb-2">칼럼 캔버스</h3>
            <p className="text-sm text-slate-500">
              좌측 폼을 작성하고 AI 채팅을 통해 칼럼을 생성하면 여기에 결과가 표시됩니다.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-slate-50">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-blue-600" />
          <div>
            <h3 className="font-medium text-slate-800">생성된 칼럼</h3>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-xs">
                <BarChart3 className="w-3 h-3 mr-1" />
                {wordCount}자
              </Badge>
              <Badge 
                variant={wordCount <= 2500 ? "default" : "destructive"}
                className="text-xs"
              >
                {wordCount <= 2500 ? "적정" : "초과"}
              </Badge>
            </div>
          </div>
        </div>
        
        <Button
          onClick={handleCopy}
          variant="outline"
          size="sm"
          className={copied ? "text-green-600 border-green-600" : ""}
        >
          <Copy className="w-4 h-4 mr-2" />
          {copied ? "복사됨" : "복사"}
        </Button>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1 p-6">
        <div className="prose prose-slate max-w-none">
          <div className="whitespace-pre-wrap font-medium leading-relaxed text-slate-800">
            {content}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}