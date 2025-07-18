import { FileText, Copy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface GeneratedContentProps {
  content: string;
  wordCount: number;
}

export default function GeneratedContent({ content, wordCount }: GeneratedContentProps) {
  const { toast } = useToast();

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(content);
      toast({
        title: "복사되었습니다",
        description: "클립보드에 칼럼 내용이 복사되었습니다.",
      });
    } catch (error) {
      toast({
        title: "복사 실패",
        description: "클립보드 복사 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center">
          <FileText className="mr-3 text-primary" size={20} />
          생성된 칼럼
        </CardTitle>
        {content && (
          <Button
            variant="ghost"
            size="sm"
            onClick={copyToClipboard}
            className="text-primary hover:text-primary/80 hover:bg-primary/10"
          >
            <Copy className="w-4 h-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="h-96 overflow-auto border border-slate-200 rounded-lg p-4 bg-slate-50">
          {content ? (
            <div className="text-left space-y-4 whitespace-pre-wrap">
              {content}
            </div>
          ) : (
            <div className="text-slate-500 text-center py-8">
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>생성된 칼럼이 여기에 표시됩니다</p>
              <p className="text-sm mt-2">위의 "칼럼 생성하기" 버튼을 클릭해보세요</p>
            </div>
          )}
        </div>

        {/* Word Count */}
        <div className="mt-4 flex justify-between text-sm text-slate-500">
          <span>글자수: <span className="font-medium">{wordCount}</span>자</span>
          <span>권장: 2,000-3,000자</span>
        </div>
      </CardContent>
    </Card>
  );
}
