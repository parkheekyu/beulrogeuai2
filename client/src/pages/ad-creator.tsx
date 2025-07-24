import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, Copy, Download, Sparkles } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface AdElement {
  id: string;
  type: 'text' | 'image';
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  fontColor?: string;
  fontWeight?: string;
  backgroundColor?: string;
  borderRadius?: number;
}

interface AdTemplate {
  id: number;
  name: string;
  elements: AdElement[];
  backgroundColor: string;
  backgroundImage?: string;
}

export default function AdCreator() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [title, setTitle] = useState("");
  const [elements, setElements] = useState<AdElement[]>([]);
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [backgroundImage, setBackgroundImage] = useState<string>("");
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [aiCommand, setAiCommand] = useState("");

  // Fetch saved ads
  const { data: savedAds = [] } = useQuery({
    queryKey: ["/api/ads"],
  });

  // AI command processing mutation
  const aiCommandMutation = useMutation({
    mutationFn: async (command: string) => {
      return await apiRequest("/api/ads/ai-command", {
        method: "POST",
        body: JSON.stringify({
          command,
          elements,
          backgroundColor,
          backgroundImage
        })
      });
    },
    onSuccess: (result) => {
      setElements(result.elements);
      setBackgroundColor(result.backgroundColor);
      if (result.backgroundImage) setBackgroundImage(result.backgroundImage);
      toast({
        title: "AI 명령어 처리 완료",
        description: "광고 소재가 업데이트되었습니다.",
      });
    },
    onError: (error) => {
      toast({
        title: "AI 명령어 처리 실패",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Save ad mutation
  const saveAdMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/ads/save", {
        method: "POST",
        body: JSON.stringify({
          title,
          elements,
          backgroundColor,
          backgroundImage
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ads"] });
      toast({
        title: "광고 소재 저장 완료",
        description: "광고 소재가 성공적으로 저장되었습니다.",
      });
    },
    onError: (error) => {
      toast({
        title: "저장 실패",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add text element
  const addTextElement = () => {
    const newElement: AdElement = {
      id: Date.now().toString(),
      type: 'text',
      content: '새로운 텍스트',
      x: 50,
      y: 50,
      width: 200,
      height: 50,
      fontSize: 16,
      fontColor: '#000000',
      fontWeight: 'normal'
    };
    setElements([...elements, newElement]);
  };

  // Process AI command
  const handleAiCommand = () => {
    if (!aiCommand.trim()) {
      toast({
        title: "명령어를 입력하세요",
        description: "AI 명령어를 입력해주세요.",
        variant: "destructive",
      });
      return;
    }
    aiCommandMutation.mutate(aiCommand);
    setAiCommand("");
  };

  // Save ad
  const handleSave = () => {
    if (!title.trim()) {
      toast({
        title: "제목을 입력하세요",
        description: "광고 소재의 제목을 입력해주세요.",
        variant: "destructive",
      });
      return;
    }
    saveAdMutation.mutate();
  };

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw background image if exists
    if (backgroundImage) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawElements();
      };
      img.src = backgroundImage;
    } else {
      drawElements();
    }

    function drawElements() {
      elements.forEach((element) => {
        if (element.type === 'text') {
          ctx.font = `${element.fontWeight || 'normal'} ${element.fontSize || 16}px Arial`;
          ctx.fillStyle = element.fontColor || '#000000';
          ctx.fillText(element.content, element.x, element.y + (element.fontSize || 16));
        }
      });
    }
  }, [elements, backgroundColor, backgroundImage]);

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left Panel - Tools */}
      <div className="w-80 border-r bg-white p-6 overflow-y-auto">
        <h2 className="text-2xl font-bold mb-6">광고 소재 제작</h2>

        {/* Title Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">제목</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="광고 소재 제목"
          />
        </div>

        {/* AI Command */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">AI 명령어</label>
          <div className="flex gap-2">
            <Input
              value={aiCommand}
              onChange={(e) => setAiCommand(e.target.value)}
              placeholder="예: 제목을 빨간색으로 바꿔줘"
              onKeyPress={(e) => e.key === 'Enter' && handleAiCommand()}
            />
            <Button 
              onClick={handleAiCommand}
              disabled={aiCommandMutation.isPending}
              size="sm"
            >
              {aiCommandMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Tools */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">도구</label>
          <div className="space-y-2">
            <Button onClick={addTextElement} variant="outline" className="w-full">
              텍스트 추가
            </Button>
            <input
              type="color"
              value={backgroundColor}
              onChange={(e) => setBackgroundColor(e.target.value)}
              className="w-full h-10 rounded border"
              title="배경색 변경"
            />
          </div>
        </div>

        {/* Save */}
        <Button 
          onClick={handleSave}
          disabled={saveAdMutation.isPending}
          className="w-full"
        >
          {saveAdMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          저장
        </Button>

        {/* Saved Ads */}
        <div className="mt-8">
          <h3 className="text-lg font-semibold mb-4">저장된 광고 소재</h3>
          <div className="space-y-2">
            {savedAds.map((ad: any) => (
              <Card key={ad.id} className="cursor-pointer hover:bg-gray-50">
                <CardContent className="p-3">
                  <h4 className="font-medium">{ad.title}</h4>
                  <p className="text-sm text-gray-500">
                    {new Date(ad.createdAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Canvas */}
      <div className="flex-1 p-6 bg-gray-50">
        <div className="h-full flex items-center justify-center">
          <div className="bg-white p-4 rounded-lg shadow-lg">
            <canvas
              ref={canvasRef}
              width={800}
              height={600}
              className="border border-gray-300 cursor-crosshair"
              onClick={(e) => {
                const rect = canvasRef.current?.getBoundingClientRect();
                if (rect) {
                  const x = e.clientX - rect.left;
                  const y = e.clientY - rect.top;
                  // Handle click events
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}