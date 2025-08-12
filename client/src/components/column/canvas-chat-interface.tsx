import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2 } from "lucide-react";

interface CanvasChatInterfaceProps {
  onMessage: (message: string) => Promise<void>;
  isGenerating: boolean;
}

export default function CanvasChatInterface({ onMessage, isGenerating }: CanvasChatInterfaceProps) {
  const [message, setMessage] = useState("");

  const handleSubmit = async () => {
    if (!message.trim() || isGenerating) return;
    
    const messageToSend = message.trim();
    setMessage("");
    await onMessage(messageToSend);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
        <span>AI와 대화하며 칼럼을 수정하세요</span>
      </div>
      
      <div className="flex gap-3">
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="예: 좀 더 구체적인 사례를 추가해주세요, 톤을 더 친근하게 바꿔주세요, 마지막 부분을 더 강력하게 써주세요..."
          disabled={isGenerating}
          rows={3}
          className="flex-1 resize-none"
          onKeyPress={handleKeyPress}
        />
        
        <Button 
          onClick={handleSubmit}
          disabled={isGenerating || !message.trim()}
          className="bg-blue-600 hover:bg-blue-700 self-end"
          size="sm"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              수정 중
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-1" />
              전송
            </>
          )}
        </Button>
      </div>
      
      <p className="text-xs text-slate-500">
        💡 Enter로 전송, Shift+Enter로 줄바꿈
      </p>
    </div>
  );
}